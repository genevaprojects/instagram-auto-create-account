import { computeChart } from '@/lib/engine/chart'
import { readMonths, readPair } from '@/lib/engine/year'
import { COPY } from '@/lib/copy'
import { withinLimit } from '@/lib/server/db'
import { callerKey, getLang, json, openReading, readJson } from '@/lib/server/request'
import { toBirth } from '@/lib/server/seal'

export const runtime = 'nodejs'

export async function POST(req: Request) {
  if (!(await withinLimit(`pair:${await callerKey()}`, 60, 3600))) return json({ error: 'busy' }, 429)
  const body = await readJson(req)
  const r = typeof body.id === 'string' ? await openReading(body.id) : null
  if (!r) return json({ error: 'not-found' }, 404)
  if (r.access !== 'pro') return json({ error: 'locked' }, 402)
  const birth = toBirth(body)
  if (!birth) return json({ error: 'date' }, 400)

  const other = computeChart(birth)
  const c = COPY[await getLang()].pair
  const p = readPair(r.chart, other)
  const give = p.theyBringYou ? (p.youBringThem ? 'both' : 'they') : p.youBringThem ? 'you' : 'neither'
  return json({
    score: p.score, climate: p.climate, title: c.climates[p.climate].title, body: c.climates[p.climate].body,
    roles: c.family[p.family], exchange: c.give[give], bond: c.day[p.dayMeets[0] ?? 'none'],
    together: p.together, apart: p.apart,
    you: { stem: r.chart.dayMaster.stem, scores: readMonths(r.chart).map((m) => m.score) },
    they: { stem: other.dayMaster.stem, scores: readMonths(other).map((m) => m.score) },
  })
}
