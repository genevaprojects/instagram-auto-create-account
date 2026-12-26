import type Stripe from 'stripe'
import { env } from '@/lib/server/env'
import { withinLimit } from '@/lib/server/db'
import { callerKey, getLang, json, openReading, readJson } from '@/lib/server/request'
import { birthKey } from '@/lib/server/seal'
import { APP_TAG, PLANS, stripe, type Plan } from '@/lib/server/stripe'

export const runtime = 'nodejs'

export async function POST(req: Request) {
  const api = stripe()
  const body = await readJson(req)
  const plan = PLANS.find((p) => p === body.plan) as Plan | undefined
  const price = plan && env.prices[plan]
  if (!api || !price) return json({ error: 'unavailable' }, 503)
  if (!(await withinLimit(`pay:${await callerKey()}`, 30, 3600))) return json({ error: 'busy' }, 429)
  const r = typeof body.id === 'string' ? await openReading(body.id) : null
  if (!r) return json({ error: 'not-found' }, 404)

  const user = r.rights.user
  const metadata: Record<string, string> = {
    app: APP_TAG, kind: plan === 'blueprint' ? 'blueprint' : 'pro', birth_key: birthKey(r.birth), user_id: user?.id ?? '',
  }
  const back = `${env.siteUrl}/reading/${r.id}`
  const params: Stripe.Checkout.SessionCreateParams = {
    mode: plan === 'blueprint' ? 'payment' : 'subscription',
    line_items: [{ price, quantity: 1 }],
    success_url: `${env.siteUrl}/api/stripe/confirm?session_id={CHECKOUT_SESSION_ID}&id=${r.id}`,
    cancel_url: `${back}/months?checkout=cancelled`,
    locale: (await getLang()) === 'zh' ? 'zh' : 'auto',
    allow_promotion_codes: true,
    metadata,
    // Always a fresh customer by email. The main Flow+ app's own customers are left alone.
    ...(user?.email ? { customer_email: user.email } : {}),
    ...(plan === 'blueprint' ? { payment_intent_data: { metadata } } : { subscription_data: { metadata } }),
  }
  try {
    const session = await api.checkout.sessions.create(params)
    return json({ url: session.url })
  } catch (e) {
    console.error('checkout', e instanceof Error ? e.message : e)
    return json({ error: 'server' }, 502)
  }
}
