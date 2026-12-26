import { branchElement, stemElement } from '@/lib/engine/constants'
import { dayPillar } from '@/lib/engine/year'
import { COPY } from '@/lib/copy'
import { buildToday } from '@/lib/reading/view'
import { getLang, json, openReading } from '@/lib/server/request'

export const runtime = 'nodejs'

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams
  const r = await openReading(q.get('id') ?? '')
  if (!r) return json({ error: 'not-found' }, 404)
  const date = q.get('date') ?? ''
  const at = /^\d{4}-\d{2}-\d{2}$/.test(date) ? Date.parse(`${date}T12:00:00Z`) : NaN
  // The browser sends its own calendar date. Two days covers every time zone.
  if (!(Math.abs(at - Date.now()) < 2 * 86400000)) return json({ error: 'date' }, 400)

  const lang = await getLang()
  const p = dayPillar(date)
  const c = COPY[lang].elements
  const general = { date, stem: p.stem, branch: p.branch, elements: [c[stemElement(p.stem)], c[branchElement(p.branch)]] }
  return json({ general, today: r.access === 'free' ? null : buildToday(r.chart, date, lang) })
}
