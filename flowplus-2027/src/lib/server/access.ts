import 'server-only'
import { cookies } from 'next/headers'
import type Stripe from 'stripe'
import { adminDb, currentUser, type Person } from './db'
import { env } from './env'
import { readPass, signPass } from './seal'
import { APP_TAG, readSession, stripe, type Entitlement } from './stripe'
import type { Access } from '../reading/view'

export const PASS_COOKIE = 'fp_pass'

export type { Entitlement }

/** A cancelled plan keeps working until the period that was paid for ends. */
export function isLive(e: Pick<Entitlement, 'kind' | 'status' | 'current_period_end'>, now = Date.now()): boolean {
  if (e.kind === 'blueprint') return e.status === 'active'
  const end = e.current_period_end ? Date.parse(e.current_period_end) : null
  if (e.status === 'active' || e.status === 'trialing') return end === null || end + 3 * 86400000 > now
  return e.status === 'canceled' && end !== null && end > now
}

/** Same rule Flow+ itself uses for a paid membership. */
export function isMember(s: { tier: string | null; status: string | null; current_period_end: string | null }, now = Date.now()): boolean {
  if (!s.tier || s.tier === 'free') return false
  if (s.status === 'active' || s.status === 'trialing') return true
  return (s.status === 'canceled' || s.status === 'cancelled') && Boolean(s.current_period_end) && Date.parse(s.current_period_end!) > now
}

export interface Rights { user: Person | null; member: boolean; pro: boolean; blueprints: string[]; owned: Entitlement[] }

export async function rights(): Promise<Rights> {
  const jar = await cookies()
  const passes = readPass(jar.get(PASS_COOKIE)?.value)
  const user = await currentUser()
  const db = adminDb()
  const owned: Entitlement[] = []
  let member = false

  if (db) {
    const cols = 'kind,birth_key,status,current_period_end,stripe_checkout_session,stripe_customer,stripe_subscription'
    const table = () => db.from('y27_entitlements').select(cols)
    const [byPass, byUser, byEmail, sub] = await Promise.all([
      passes.length ? table().in('stripe_checkout_session', passes) : null,
      user ? table().eq('user_id', user.id) : null,
      user?.email ? table().eq('email', user.email.toLowerCase()) : null,
      user ? db.from('subscriptions').select('tier,status,current_period_end').eq('user_id', user.id).maybeSingle() : null,
    ])
    for (const r of [byPass, byUser, byEmail]) {
      if (r?.error) console.error('entitlements', r.error.message)
      owned.push(...((r?.data ?? []) as Entitlement[]))
    }
    member = Boolean(sub?.data && isMember(sub.data))
  } else if (stripe() && passes.length) {
    // No database: ask Stripe about the purchases this browser holds.
    owned.push(...(await Promise.all(passes.map((id) => readSession(id).catch(() => null)))).filter((e): e is Entitlement => e !== null))
  }

  const live = owned.filter((e) => isLive(e))
  return {
    user, member, owned,
    pro: env.devUnlock || member || live.some((e) => e.kind === 'pro'),
    blueprints: live.flatMap((e) => (e.kind === 'blueprint' && e.birth_key ? [e.birth_key] : [])),
  }
}

export const accessTo = (r: Rights, birthKey: string): Access =>
  r.pro ? 'pro' : r.blueprints.includes(birthKey) ? 'blueprint' : 'free'

/** Writes a purchase once, however many times Stripe or the browser tells us about it. */
export async function recordPurchase(e: Entitlement): Promise<void> {
  const db = adminDb()
  if (!db) return
  const { error } = await db.from('y27_entitlements')
    .upsert({ ...e, updated_at: new Date().toISOString() }, { onConflict: 'stripe_checkout_session' })
  if (error) throw new Error(`Could not record purchase: ${error.message}`)
}

export async function updateSubscription(sub: Stripe.Subscription): Promise<void> {
  if (sub.metadata.app !== APP_TAG) return
  const end = sub.items.data[0]?.current_period_end
  const { error } = (await adminDb()?.from('y27_entitlements').update({
    status: sub.status, current_period_end: end ? new Date(end * 1000).toISOString() : null, updated_at: new Date().toISOString(),
  }).eq('stripe_subscription', sub.id)) ?? { error: null }
  if (error) throw new Error(`Could not update subscription: ${error.message}`)
}

export async function refundPayment(paymentIntent: string): Promise<void> {
  const { error } = (await adminDb()?.from('y27_entitlements')
    .update({ status: 'refunded', updated_at: new Date().toISOString() })
    .eq('stripe_payment_intent', paymentIntent).eq('kind', 'blueprint')) ?? { error: null }
  if (error) throw new Error(`Could not record refund: ${error.message}`)
}

export async function addPass(sessionId: string): Promise<{ value: string; maxAge: number }> {
  const held = readPass((await cookies()).get(PASS_COOKIE)?.value)
  return { value: signPass([...held.filter((s) => s !== sessionId), sessionId]), maxAge: 400 * 86400 }
}
