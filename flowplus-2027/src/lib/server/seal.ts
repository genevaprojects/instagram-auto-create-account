import 'server-only'
import { createCipheriv, createDecipheriv, timingSafeEqual } from 'node:crypto'
import { parseBirth, type BirthInput } from '../engine/chart'
import { findCity } from '../cities'
import { keyFor, mac } from './env'

/** What a person typed. `city` is a slug from the bundled list, `place` is for details saved in Flow+. */
export interface Birth extends BirthInput {
  city: string | null
}

const validZone = (zone: string) => {
  try {
    return Boolean(new Intl.DateTimeFormat('en', { timeZone: zone }))
  } catch {
    return false
  }
}

/** Accepts untrusted input and returns a complete birth, or null when any part is wrong. */
export function toBirth(raw: {
  date?: unknown; time?: unknown; gender?: unknown; city?: unknown; zone?: unknown; lon?: unknown
}): Birth | null {
  const date = typeof raw.date === 'string' ? raw.date : ''
  const time = typeof raw.time === 'string' && raw.time ? raw.time.slice(0, 5) : null
  const wall = parseBirth({ date, time })
  if (!wall || Date.UTC(wall.y, wall.m - 1, wall.d) > Date.now() + 86400000) return null
  const gender = raw.gender === 'f' || raw.gender === 'm' ? raw.gender : null
  const city = typeof raw.city === 'string' && raw.city ? findCity(raw.city) : null
  if (raw.city && !city) return null
  let place = city ? { zone: city.zone, lon: city.lon } : null
  if (!place && typeof raw.zone === 'string' && raw.zone && validZone(raw.zone)) {
    const lon = Number(raw.lon)
    if (raw.lon !== null && raw.lon !== undefined && Number.isFinite(lon) && Math.abs(lon) <= 180) place = { zone: raw.zone, lon }
  }
  return { date, time, gender, place, city: city?.slug ?? null }
}

/**
 * A reading link holds the birth details encrypted, so the server can rebuild the
 * reading from the link alone and nobody can read a birthday out of the address.
 * The nonce comes from the content, so the same details always give the same link.
 */
export function sealBirth(b: Birth): string {
  const place = b.city ?? (b.place ? `@${b.place.zone},${b.place.lon}` : '')
  const text = [b.date, b.time ?? '', b.gender ?? '', place].join('|')
  const iv = mac('reading-iv', text).subarray(0, 12)
  const c = createCipheriv('aes-256-gcm', keyFor('reading'), iv)
  const body = Buffer.concat([c.update(text, 'utf8'), c.final()])
  return Buffer.concat([iv, c.getAuthTag(), body]).toString('base64url')
}

export function openBirth(id: string): Birth | null {
  if (!/^[\w-]{40,200}$/.test(id)) return null
  try {
    const raw = Buffer.from(id, 'base64url')
    const d = createDecipheriv('aes-256-gcm', keyFor('reading'), raw.subarray(0, 12))
    d.setAuthTag(raw.subarray(12, 28))
    const text = Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString('utf8')
    const [date, time, gender, place] = text.split('|')
    const own = place.startsWith('@') ? place.slice(1).split(',') : null
    return toBirth({ date, time, gender, ...(own ? { zone: own[0], lon: own[1] } : { city: place }) })
  } catch {
    return null
  }
}

/**
 * What a one-time purchase is tied to. Only the birth date, so correcting the time
 * or city later keeps the unlock. Keyed, so the date cannot be read from the table.
 */
export const birthKey = (b: Birth) => mac('birth-key', b.date).toString('hex').slice(0, 40)

// A signed list of Stripe checkout session ids: how a guest keeps their purchase.
export function signPass(sessions: string[]): string {
  const body = Buffer.from(sessions.slice(-8).join(',')).toString('base64url')
  return `${body}.${mac('pass', body).toString('base64url')}`
}

export function readPass(value: string | undefined): string[] {
  const [body, sig] = (value ?? '').split('.')
  if (!body || !sig) return []
  const want = mac('pass', body)
  const got = Buffer.from(sig, 'base64url')
  if (got.length !== want.length || !timingSafeEqual(got, want)) return []
  return Buffer.from(body, 'base64url').toString('utf8').split(',').filter((s) => /^cs_[A-Za-z0-9_]+$/.test(s))
}
