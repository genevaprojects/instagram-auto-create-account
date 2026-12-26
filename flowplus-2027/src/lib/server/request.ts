import 'server-only'
import { cache } from 'react'
import { cookies, headers } from 'next/headers'
import { computeChart } from '../engine/chart'
import type { Lang } from '../copy/types'
import { buildView, type ReadingView } from '../reading/view'
import { cachedReading } from './ai'
import { accessTo, rights } from './access'
import { hasAi, mac } from './env'
import { birthKey, openBirth } from './seal'
import type { AiFull, AiPreview } from '../reading/ai-shape'

export const getLang = cache(async (): Promise<Lang> => {
  const chosen = (await cookies()).get('lang')?.value
  if (chosen === 'en' || chosen === 'zh') return chosen
  return /^\s*zh\b/i.test((await headers()).get('accept-language') ?? '') ? 'zh' : 'en'
})

export const getTheme = async () => ((await cookies()).get('theme')?.value === 'dark' ? 'dark' : 'light')

/** Hashed, so no address is ever stored. */
export async function callerKey(): Promise<string> {
  const h = await headers()
  const ip = h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local'
  return mac('caller', ip).toString('hex').slice(0, 24)
}

export const getRights = cache(rights)

/** Opens a reading link and works out what this visitor may see of it. */
export const openReading = cache(async (id: string) => {
  const birth = openBirth(id)
  if (!birth) return null
  const chart = computeChart(birth)
  const who = await getRights()
  return { id, birth, chart, rights: who, access: accessTo(who, birthKey(birth)) }
})

export const loadReading = cache(async (id: string): Promise<ReadingView | null> => {
  const r = await openReading(id)
  if (!r) return null
  const lang = await getLang()
  const [preview, full] = await Promise.all([
    cachedReading(r.chart, 'preview', lang),
    r.access === 'free' ? null : cachedReading(r.chart, 'full', lang),
  ])
  return buildView({ id, lang, chart: r.chart, access: r.access, ai: { on: hasAi, preview: preview as AiPreview | null, full: full as AiFull | null } })
})

export const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'cache-control': 'private, no-store' } })

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body: unknown = await req.json()
    return body && typeof body === 'object' ? (body as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}
