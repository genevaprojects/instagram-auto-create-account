import type { Chart } from '../engine/chart'
import { readMonths, readYear } from '../engine/year'
import { encodeShare } from '../share'
import { COPY, type Lang } from '../copy'

/** The little the landing page needs to draw a line while someone is still typing. */
export function peek(chart: Chart, lang: Lang) {
  const months = readMonths(chart)
  const scores = months.map((m) => m.score)
  return {
    scores,
    tides: months.map((m) => m.tide),
    best: months.reduce((a, b) => (b.score > a.score ? b : a)).month,
    name: COPY[lang].archetypes[chart.dayMaster.element][readYear(chart).climate].name,
    glyphs: (['year', 'month', 'day', 'hour'] as const).map((p) => {
      const x = chart.pillars[p]
      return x ? x.stem + x.branch : null
    }),
  }
}
export type Peek = ReturnType<typeof peek>

export function shareCode(chart: Chart, lang: Lang): string {
  const months = readMonths(chart)
  return encodeShare({
    lang, stem: chart.dayMaster.stem, climate: readYear(chart).climate,
    scores: months.map((m) => m.score), tides: months.map((m) => m.tide),
  })
}
