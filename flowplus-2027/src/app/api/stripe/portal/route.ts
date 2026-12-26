import { env } from '@/lib/server/env'
import { getRights, json } from '@/lib/server/request'
import { stripe } from '@/lib/server/stripe'

export const runtime = 'nodejs'

/** Opens Stripe's own page for changing or cancelling a Pro plan. */
export async function POST() {
  const api = stripe()
  const customer = (await getRights()).owned.find((e) => e.kind === 'pro' && e.stripe_customer)?.stripe_customer
  if (!api || !customer) return json({ error: 'not-found' }, 404)
  try {
    const s = await api.billingPortal.sessions.create({ customer, return_url: `${env.siteUrl}/account` })
    return json({ url: s.url })
  } catch (e) {
    console.error('portal', e instanceof Error ? e.message : e)
    return json({ error: 'server' }, 502)
  }
}
