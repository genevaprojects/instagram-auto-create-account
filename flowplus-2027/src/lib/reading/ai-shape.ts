import * as z from 'zod'

const short = z.string().min(4)

export const AiPreviewShape = z.object({
  summary: short,
  themes: z.array(z.object({ title: short, body: short })),
  areas: z.object({ career: short, wealth: short, relationships: short, energy: short }),
})
export const AiFullShape = z.object({
  months: z.array(z.object({ month: z.number().int(), title: short, body: short, launch: short, avoid: short })),
})

export type AiPreview = z.infer<typeof AiPreviewShape>
export type AiFull = z.infer<typeof AiFullShape>
export type Scope = 'preview' | 'full'

const LONGEST = { summary: 420, title: 48, body: 300 }

/**
 * Last check before AI text reaches a reader. Anything that promises, frightens or
 * strays into medical, legal or financial certainty sends us back to the written copy.
 */
const BANNED = [
  /\b(guarantee[ds]?|destined|doom(ed)?|curse[ds]?|unlucky|bad luck|death|die|dying|fatal|divorce|cancer|disease|diagnos\w+|lawsuit|bankrupt\w*|get rich|will (definitely|certainly))\b/i,
  /\b(cosmic|the universe|manifest(ing)?|spiritual awakening|journey of self)\b/i,
  /(保证|注定|必定|一定会|死亡|血光|破产|离婚|癌|诅咒|倒霉|克夫|克妻|官非|宇宙能量)/,
  /https?:|<[a-z/]/i,
]

export const tidy = (s: string) => s.replace(/\s*[\u2013\u2014]+\s*/g, ', ').replace(/\s+/g, ' ').trim()

function clean<T>(value: T, max: (key: string) => number, key = ''): T {
  if (typeof value === 'string') {
    const s = tidy(value)
    if (!s || s.length > max(key) || BANNED.some((r) => r.test(s))) throw new Error(`Rejected text in ${key}`)
    return s as T
  }
  if (Array.isArray(value)) return value.map((v) => clean(v, max, key)) as T
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, clean(v, max, k)])) as T
  }
  return value
}

const limit = (key: string) => (key === 'summary' ? LONGEST.summary : key === 'title' ? LONGEST.title : LONGEST.body)

export function checkPreview(raw: unknown): AiPreview | null {
  const p = AiPreviewShape.safeParse(raw)
  if (!p.success || p.data.themes.length !== 3) return null
  try {
    return clean(p.data, limit)
  } catch {
    return null
  }
}

export function checkFull(raw: unknown): AiFull | null {
  const p = AiFullShape.safeParse(raw)
  if (!p.success || p.data.months.length !== 12 || p.data.months.some((m, i) => m.month !== i + 1)) return null
  try {
    return clean(p.data, limit)
  } catch {
    return null
  }
}
