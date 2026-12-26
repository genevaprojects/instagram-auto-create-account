import { buildView } from '@/lib/reading/view'
import type { AiFull, AiPreview } from '@/lib/reading/ai-shape'
import { aiReading, cachedReading } from '@/lib/server/ai'
import { hasAi } from '@/lib/server/env'
import { withinLimit } from '@/lib/server/db'
import { callerKey, getLang, json, openReading, readJson } from '@/lib/server/request'

export const runtime = 'nodejs'
export const maxDuration = 300

/**
 * Writes the reading with AI when a key is set and returns the whole view.
 * `written: false` means the prepared copy already on screen is the final text.
 */
export async function POST(req: Request) {
  const body = await readJson(req)
  const r = typeof body.id === 'string' ? await openReading(body.id) : null
  if (!r) return json({ error: 'not-found' }, 404)
  const scope = body.scope === 'full' ? 'full' : 'preview'
  if (scope === 'full' && r.access === 'free') return json({ error: 'locked' }, 402)
  if (!hasAi) return json({ written: false })

  const lang = await getLang()
  if (!(await cachedReading(r.chart, scope, lang))) {
    // Only new writing costs money, so only new writing is limited.
    if (!(await withinLimit(`ai:${await callerKey()}`, 24, 3600))) return json({ written: false })
  }
  const mine = await aiReading(r.chart, scope, lang)
  if (!mine) return json({ written: false })
  const other = await cachedReading(r.chart, scope === 'full' ? 'preview' : 'full', lang)
  const preview = (scope === 'preview' ? mine : other) as AiPreview | null
  const full = (scope === 'full' ? mine : other) as AiFull | null
  return json({
    written: true,
    view: buildView({ id: r.id, lang, chart: r.chart, access: r.access, ai: { on: true, preview, full } }),
  })
}
