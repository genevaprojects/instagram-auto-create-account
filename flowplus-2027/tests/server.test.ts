import { beforeAll, describe, expect, it, vi } from 'vitest'
import type Stripe from 'stripe'

vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined, getAll: () => [] }), headers: async () => new Headers() }))

let seal: typeof import('@/lib/server/seal')
let access: typeof import('@/lib/server/access')
let stripe: typeof import('@/lib/server/stripe')
beforeAll(async () => {
  vi.stubEnv('READING_SECRET', 'a-test-secret-that-is-at-least-32-characters')
  seal = await import('@/lib/server/seal')
  access = await import('@/lib/server/access')
  stripe = await import('@/lib/server/stripe')
})

const raw = { date: '1990-02-04', time: '10:30', gender: 'f', city: 'kuala-lumpur' }

describe('private reading links', () => {
  it('round trip, and the same details give the same link', () => {
    const b = seal.toBirth(raw)!
    expect(seal.openBirth(seal.sealBirth(b))).toEqual(b)
    expect(seal.sealBirth(b)).toBe(seal.sealBirth(seal.toBirth({ ...raw })!))
  })
  it('keep the exact place of details saved in Flow+', () => {
    const b = seal.toBirth({ date: '1988-08-08', zone: 'Asia/Singapore', lon: 103.82 })!
    expect(seal.openBirth(seal.sealBirth(b))!.place).toEqual({ zone: 'Asia/Singapore', lon: 103.82 })
  })
  it('fail closed when any character is changed', () => {
    const id = seal.sealBirth(seal.toBirth(raw)!)
    for (let i = 0; i < id.length - 1; i += 5) {
      expect(seal.openBirth(id.slice(0, i) + (id[i] === 'A' ? 'B' : 'A') + id.slice(i + 1))).toBeNull()
    }
    for (const bad of ['', 'x', 'A'.repeat(60), '../../etc/passwd']) expect(seal.openBirth(bad)).toBeNull()
  })
  it('refuse impossible or hostile input', () => {
    for (const bad of [{ date: '1990-02-30' }, { date: '2999-01-01' }, { date: '1990|02|04' }, { ...raw, time: '25:00' }, { ...raw, city: 'atlantis' }, { date: 5 }, {}]) {
      expect(seal.toBirth(bad), JSON.stringify(bad)).toBeNull()
    }
  })
  it('accept 29 February only in leap years', () => {
    expect(seal.toBirth({ date: '2000-02-29' })).not.toBeNull()
    expect(seal.toBirth({ date: '1900-02-29' })).toBeNull()
  })
  it('a purchase stays with the birth date when the time or city is corrected', () => {
    const k = (o: object) => seal.birthKey(seal.toBirth({ ...raw, ...o })!)
    expect(k({ time: '09:00', city: 'singapore' })).toBe(k({}))
    expect(k({ date: '1990-02-05' })).not.toBe(k({}))
  })
})

describe('guest pass', () => {
  it('survives a round trip and refuses edits', () => {
    const p = seal.signPass(['cs_test_1', 'cs_test_2'])
    expect(seal.readPass(p)).toEqual(['cs_test_1', 'cs_test_2'])
    const [, sig] = p.split('.')
    expect(seal.readPass(`${Buffer.from('cs_test_3').toString('base64url')}.${sig}`)).toEqual([])
    for (const bad of [undefined, '', '.', 'a.b', p + 'x'.repeat(8)]) expect(seal.readPass(bad)).toEqual([])
  })
})

const session = (o: object) => ({
  id: 'cs_1', status: 'complete', payment_status: 'paid', metadata: { app: 'flowplus-2027', kind: 'blueprint', birth_key: 'k' },
  customer: 'cus_1', customer_details: { email: 'A@B.co' }, payment_intent: 'pi_1', subscription: null, ...o,
}) as unknown as Stripe.Checkout.Session

describe('what a payment opens', () => {
  it('reads our own paid sessions only', () => {
    expect(stripe.toEntitlement(session({}))).toMatchObject({ kind: 'blueprint', birth_key: 'k', status: 'active', email: 'a@b.co', stripe_payment_intent: 'pi_1' })
    expect(stripe.toEntitlement(session({ metadata: {} }))).toBeNull()
    expect(stripe.toEntitlement(session({ metadata: null }))).toBeNull()
    expect(stripe.toEntitlement(session({ payment_status: 'unpaid' }))).toBeNull()
    expect(stripe.toEntitlement(session({ status: 'open' }))).toBeNull()
    expect(stripe.toEntitlement(session({ metadata: { app: 'flowplus-2027', kind: 'blueprint' } }))).toBeNull()
    expect(stripe.toEntitlement(session({ metadata: { app: 'flowplus-2027', kind: 'pro' } }))).toBeNull()
  })
  it('keeps a plan until the paid period ends', () => {
    const now = Date.UTC(2027, 5, 1), at = (d: number) => new Date(now + d * 86400000).toISOString()
    const pro = (status: string, d: number | null) => access.isLive({ kind: 'pro', status, current_period_end: d === null ? null : at(d) }, now)
    expect([pro('active', 10), pro('trialing', 1), pro('active', -2), pro('canceled', 5)]).toEqual([true, true, true, true])
    expect([pro('active', -4), pro('canceled', -1), pro('canceled', null), pro('past_due', 5), pro('unpaid', 5)]).toEqual([false, false, false, false, false])
    expect(access.isLive({ kind: 'blueprint', status: 'refunded', current_period_end: null })).toBe(false)
  })
  it('counts active Flow+ members as Pro, and nobody on the free tier', () => {
    const now = Date.UTC(2027, 5, 1), m = (tier: string | null, status: string | null, end: string | null = null) => access.isMember({ tier, status, current_period_end: end }, now)
    expect([m('pro', 'active'), m('pro', 'canceled', '2027-07-01T00:00:00Z')]).toEqual([true, true])
    expect([m('free', 'active'), m(null, 'active'), m('pro', 'canceled', '2027-05-01T00:00:00Z'), m('pro', 'past_due'), m('pro', null)]).toEqual([false, false, false, false, false])
  })
})
