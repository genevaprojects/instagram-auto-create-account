import 'server-only'
import Stripe from 'stripe'
import { env } from './env'

/** Flow+ shares this Stripe account. We only ever act on objects that carry this tag. */
export const APP_TAG = 'flowplus-2027'

let client: Stripe | null = null
export function stripe(): Stripe | null {
  if (!env.stripeKey) return null
  client ??= new Stripe(env.stripeKey, { appInfo: { name: APP_TAG } })
  return client
}

export interface Entitlement {
  user_id?: string | null
  email?: string | null
  kind: 'blueprint' | 'pro'
  birth_key: string | null
  status: string
  current_period_end: string | null
  stripe_checkout_session: string
  stripe_customer: string | null
  stripe_subscription: string | null
  stripe_payment_intent?: string | null
}

const idOf = (x: string | { id: string } | null | undefined) => (typeof x === 'string' ? x : (x?.id ?? null))

/** Turns a checkout session into an entitlement, or null when it is not ours or not paid. */
export function toEntitlement(s: Stripe.Checkout.Session): Entitlement | null {
  if (s.metadata?.app !== APP_TAG || s.status !== 'complete' || s.payment_status === 'unpaid') return null
  const kind = s.metadata.kind === 'pro' ? 'pro' : 'blueprint'
  if (kind === 'blueprint' && !s.metadata.birth_key) return null
  const sub = typeof s.subscription === 'object' ? s.subscription : null
  if (kind === 'pro' && !sub) return null
  const end = sub?.items.data[0]?.current_period_end
  return {
    kind,
    user_id: s.metadata.user_id || null,
    email: s.customer_details?.email?.toLowerCase() ?? null,
    birth_key: kind === 'blueprint' ? s.metadata.birth_key : null,
    status: sub ? sub.status : 'active',
    current_period_end: end ? new Date(end * 1000).toISOString() : null,
    stripe_checkout_session: s.id,
    stripe_customer: idOf(s.customer),
    stripe_subscription: sub?.id ?? null,
    stripe_payment_intent: idOf(s.payment_intent),
  }
}

export async function readSession(id: string): Promise<Entitlement | null> {
  const s = await stripe()!.checkout.sessions.retrieve(id, { expand: ['subscription', 'payment_intent.latest_charge'] })
  const intent = typeof s.payment_intent === 'object' ? s.payment_intent : null
  const charge = intent && typeof intent.latest_charge === 'object' ? intent.latest_charge : null
  const e = toEntitlement(s)
  return e && charge?.refunded ? { ...e, status: 'refunded' } : e
}

// ------------------------------------------------------------------- prices

export type Plan = 'blueprint' | 'monthly' | 'annual'
export const PLANS: readonly Plan[] = ['blueprint', 'monthly', 'annual']
export interface PriceTag { plan: Plan; amount: number; currency: string }

let tags: { at: number; list: PriceTag[] } | null = null

/** Real prices from Stripe, so the page can never show a different number from the checkout. */
export async function priceTags(): Promise<PriceTag[]> {
  const api = stripe()
  if (!api) return []
  if (tags && Date.now() - tags.at < 10 * 60000) return tags.list
  const list = await Promise.all(PLANS.map(async (plan): Promise<PriceTag | null> => {
    const id = env.prices[plan]
    if (!id) return null
    try {
      const p = await api.prices.retrieve(id)
      const rightKind = plan === 'blueprint' ? !p.recurring : p.recurring?.interval === (plan === 'monthly' ? 'month' : 'year')
      if (!p.active || p.unit_amount === null || !rightKind) {
        console.error(`Stripe price for ${plan} is inactive or the wrong type`)
        return null
      }
      return { plan, amount: p.unit_amount, currency: p.currency }
    } catch (e) {
      console.error(`Stripe price for ${plan} could not be read`, e instanceof Error ? e.message : e)
      return null
    }
  }))
  tags = { at: Date.now(), list: list.filter((t): t is PriceTag => t !== null) }
  return tags.list
}
