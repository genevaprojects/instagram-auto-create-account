import type Stripe from 'stripe'
import { recordPurchase, refundPayment, updateSubscription } from '@/lib/server/access'
import { env } from '@/lib/server/env'
import { APP_TAG, readSession, stripe } from '@/lib/server/stripe'

export const runtime = 'nodejs'

export async function POST(req: Request) {
  const api = stripe()
  if (!api || !env.stripeWebhook) return new Response('Not configured', { status: 503 })
  let event: Stripe.Event
  try {
    event = await api.webhooks.constructEventAsync(await req.text(), req.headers.get('stripe-signature') ?? '', env.stripeWebhook)
  } catch {
    return new Response('Bad signature', { status: 400 })
  }
  try {
    await handle(event)
  } catch (e) {
    // A 500 makes Stripe send it again later.
    console.error('webhook', event.type, e instanceof Error ? e.message : e)
    return new Response('Retry', { status: 500 })
  }
  return Response.json({ received: true })
}

async function handle(event: Stripe.Event) {
  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded': {
      if (event.data.object.metadata?.app !== APP_TAG) return
      const bought = await readSession(event.data.object.id)
      if (bought) await recordPurchase(bought)
      return
    }
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted':
      return updateSubscription(event.data.object)
    case 'charge.refunded': {
      const c = event.data.object
      const intent = typeof c.payment_intent === 'string' ? c.payment_intent : c.payment_intent?.id
      // Only matches rows this app wrote, so refunds in the main app pass through untouched.
      if (c.refunded && intent) await refundPayment(intent)
    }
  }
}
