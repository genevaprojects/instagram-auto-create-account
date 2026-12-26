import { NextResponse } from 'next/server'
import { addPass, PASS_COOKIE, recordPurchase } from '@/lib/server/access'
import { openBirth } from '@/lib/server/seal'
import { readSession, stripe } from '@/lib/server/stripe'

export const runtime = 'nodejs'

/** Where Stripe sends a buyer back. The payment is checked with Stripe, not trusted from the address. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams
  const id = q.get('id') ?? ''
  const session = q.get('session_id') ?? ''
  const to = openBirth(id) ? `/reading/${id}/months` : '/'
  const go = (state: string) => new NextResponse(null, { status: 303, headers: { location: `${to}?checkout=${state}` } })
  if (!stripe() || !/^cs_[A-Za-z0-9_]+$/.test(session)) return go('failed')
  try {
    const bought = await readSession(session)
    // The pass is stored either way: a slow payment unlocks by itself when the webhook arrives.
    const pass = await addPass(session)
    if (bought) await recordPurchase(bought)
    const res = go(bought ? 'done' : 'pending')
    res.cookies.set(PASS_COOKIE, pass.value, {
      httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: pass.maxAge,
    })
    return res
  } catch (e) {
    console.error('confirm', e instanceof Error ? e.message : e)
    return go('pending')
  }
}
