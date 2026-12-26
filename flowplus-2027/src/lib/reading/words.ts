import { YEAR_2027, type MonthReading, type Tide } from '../engine/year'
import { stemElement } from '../engine/constants'
import type { Interaction } from '../engine/interactions'
import type { Chart } from '../engine/chart'
import type { Lang } from '../copy/types'
import { COPY } from '../copy'

/** Turning points matter first, then ties, then friction. At most two are shown. */
const WEIGHT = { clash: 0, trine: 1, combine: 2, harm: 3, punish: 4, half: 5, echo: 6 } as const

export function sayMeets(meets: Interaction[], lang: Lang, unit: 'month' | 'day' = 'month'): string[] {
  const c = COPY[lang]
  const seen = new Set<string>()
  return [...meets]
    .sort((a, b) => WEIGHT[a.relation] - WEIGHT[b.relation])
    .filter((m) => !seen.has(m.relation) && seen.add(m.relation))
    .slice(0, 2)
    .map((m, i) => c.relations[m.relation](i ? c.subjects.again : c.subjects[unit], c.palaces[m.palace]))
}

export function yearMeetKey(meets: Interaction[]): keyof (typeof COPY)['en']['yearMeets'] {
  const has = (r: Interaction['relation']) => meets.some((m) => m.relation === r)
  if (has('clash')) return 'clash'
  if (has('combine')) return 'combine'
  if (has('trine') || has('half')) return 'trine'
  if (has('harm')) return 'harm'
  return has('punish') ? 'punish' : 'none'
}

/** The chart fact behind a month, for people who read BaZi. */
export function monthFact(chart: Chart, m: MonthReading, lang: Lang): string {
  const c = COPY[lang]
  const p = m.pillar.stem + m.pillar.branch
  return lang === 'zh'
    ? `${p}月，${m.pillar.stem}${c.elements[stemElement(m.pillar.stem)]}对${chart.dayMaster.stem}日主为${c.gods[m.god].name}`
    : `${p} month. ${c.elements[stemElement(m.pillar.stem)]} stem ${m.pillar.stem} is ${c.gods[m.god].name} to your ${chart.dayMaster.stem} Day Master`
}

export function yearFacts(chart: Chart, god: keyof (typeof COPY)['en']['gods'], meets: Interaction[], lang: Lang): string[] {
  const c = COPY[lang]
  const dm = chart.dayMaster.stem
  const natal = [...new Set(meets.filter((m) => m.relation !== 'echo').map((m) => m.natal))].join(lang === 'zh' ? '、' : ', ')
  const helpful = c.elements[chart.helpful]
  return lang === 'zh'
    ? [
        `流年天干${YEAR_2027.stem}，对${dm}日主为${c.gods[god].name}`,
        natal ? `流年地支${YEAR_2027.branch}，遇命盘${natal}` : `流年地支${YEAR_2027.branch}，与命盘无明显刑冲合害`,
        chart.climateLed ? `生于${chart.pillars.month.branch}月，调候取${helpful}` : `日主强弱取用，以${helpful}为助`,
      ]
    : [
        `Year stem ${YEAR_2027.stem} is ${c.gods[god].name} to your ${dm} Day Master`,
        natal ? `Year branch ${YEAR_2027.branch} meets ${natal} in your chart` : `Year branch ${YEAR_2027.branch} has no strong tie to your chart`,
        chart.climateLed ? `Born in a ${chart.pillars.month.branch} month, so season decides: ${helpful}` : `From the strength of your Day Master: ${helpful}`,
      ]
}

export const TIDE_ORDER: Tide[] = ['peak', 'build', 'steady', 'pivot', 'rest']
