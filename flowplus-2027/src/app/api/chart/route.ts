import { NextResponse } from 'next/server'
import { computeChart } from '@/lib/engine/chart'
import { peek } from '@/lib/reading/peek'
import { callerKey, getLang, json, readJson } from '@/lib/server/request'
import { sealBirth, toBirth } from '@/lib/server/seal'
import { withinLimit } from '@/lib/server/db'

export const runtime = 'nodejs'

/** JSON from the app returns a link and the line. A plain form post (no JavaScript) is redirected. */
export async function POST(req: Request) {
  if (!(await withinLimit(`chart:${await callerKey()}`, 240, 3600))) return json({ error: 'busy' }, 429)
  const isForm = !req.headers.get('content-type')?.includes('json')
  const raw = isForm ? fromForm(await req.formData()) : await readJson(req)
  const birth = toBirth(raw)
  if (isForm) {
    const to = birth ? `/reading/${sealBirth(birth)}` : '/?error=date#start'
    return new NextResponse(null, { status: 303, headers: { location: to } })
  }
  if (!birth) return json({ error: 'date' }, 400)
  return json({ id: sealBirth(birth), ...peek(computeChart(birth), await getLang()) })
}

function fromForm(f: FormData) {
  const get = (k: string) => String(f.get(k) ?? '').trim()
  return {
    date: `${get('year')}-${get('month').padStart(2, '0')}-${get('day').padStart(2, '0')}`,
    time: get('unknown') ? null : get('time'),
    gender: get('gender'),
    city: get('city') || null,
  }
}
