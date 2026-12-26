import {
  branchElement, familyOf, generatedBy, controls, controlledBy, generates, HIDDEN, parsePillar, stemElement, tenGod, BRANCHES, STEMS,
  type Element, type Family, type Pillar, type TenGod,
} from './constants'
import { isoDate, jieInstants, localIso, solarFrom, toBeijing, type Jie } from './clock'
import type { Chart, Palace } from './chart'
import { meet, stemTie, type Interaction, type Relation } from './interactions'

export const YEAR_2027: Pillar = { stem: '丁', branch: '未' }
/** Bump when the maths changes, so cached readings are not reused. */
export const ENGINE_VERSION = 1

// ------------------------------------------------------------------ calendar

export interface SolarMonth {
  /** 1 to 12: the Gregorian month this solar month mostly covers. */
  month: number
  term: Jie
  start: number
  end: number
  pillar: Pillar
  /** January 2027 still belongs to 丙午. The Goat year opens at 立春 on 4 February. */
  yearPillar: Pillar
}

export const MONTHS_2027: readonly SolarMonth[] = (() => {
  const starts = [...jieInstants(2027), jieInstants(2028)[0]]
  return starts.slice(0, 12).map(({ term, at }, i) => {
    const mid = solarFrom(toBeijing((at + starts[i + 1].at) / 2)).getLunar()
    return {
      month: i + 1, term, start: at, end: starts[i + 1].at,
      pillar: parsePillar(mid.getMonthInGanZhiExact()),
      yearPillar: parsePillar(mid.getYearInGanZhiExact()),
    }
  })
})()

// --------------------------------------------------------------------- score

const RELATION: Record<Relation, number> = {
  clash: -14, punish: -6, harm: -5, echo: -3, half: 6, combine: 9, trine: 11,
}
const PALACE: Record<Palace, number> = { day: 1, month: 0.8, year: 0.5, hour: 0.5 }

/** Raw push or drag of an arriving pillar on a chart. A product index, not a classical quantity. */
function force(chart: Chart, p: Pillar): number {
  const tie = stemTie(p.stem, chart.dayMaster.stem)
  return (
    chart.favour[stemElement(p.stem)] * 11 +
    HIDDEN[p.branch].reduce((s, [h, w]) => s + chart.favour[stemElement(h)] * w, 0) * 14 +
    meet(chart.pillars, p.branch).reduce((s, i) => s + RELATION[i.relation] * PALACE[i.palace], 0) +
    (tie === 'combine' ? 5 : tie === 'clash' ? -5 : 0)
  )
}

const clamp = (n: number) => Math.round(Math.min(94, Math.max(8, n)))

// -------------------------------------------------------------------- months

export type Tide = 'peak' | 'build' | 'steady' | 'pivot' | 'rest'

export interface MonthReading extends SolarMonth {
  score: number
  tide: Tide
  god: TenGod
  meets: Interaction[]
  tie: 'combine' | 'clash' | null
  goodDays: string[]
  careDays: string[]
}

function tideFor(score: number, meets: Interaction[]): Tide {
  if (meets.some((m) => m.relation === 'clash' && (m.palace === 'day' || m.palace === 'month'))) return 'pivot'
  return score >= 66 ? 'peak' : score >= 55 ? 'build' : score >= 41 ? 'steady' : 'rest'
}

export function readMonths(chart: Chart): MonthReading[] {
  return MONTHS_2027.map((m) => {
    const meets = meet(chart.pillars, m.pillar.branch)
    const score = clamp(50 + force(chart, m.pillar) + force(chart, m.yearPillar) * 0.3)
    const days = datesBetween(localIso(m.start, chart.basis.zone), localIso(m.end - 86400000, chart.basis.zone))
      .map((date) => readDay(chart, date))
    return {
      ...m, score, meets,
      tide: tideFor(score, meets),
      god: tenGod(chart.dayMaster.stem, m.pillar.stem),
      tie: stemTie(m.pillar.stem, chart.dayMaster.stem),
      goodDays: days.filter((d) => d.mode === 'push').sort((a, b) => b.score - a.score).slice(0, 4).map((d) => d.date).sort(),
      careDays: days.filter((d) => d.clashesSelf).slice(0, 3).map((d) => d.date),
    }
  })
}

// ---------------------------------------------------------------------- days

export type Mode = 'push' | 'hold' | 'reflect'

export interface DayReading {
  date: string
  pillar: Pillar
  score: number
  mode: Mode
  god: TenGod
  meets: Interaction[]
  tie: 'combine' | 'clash' | null
  clashesSelf: boolean
}

export function dayPillar(date: string): Pillar {
  const [y, m, d] = date.split('-').map(Number)
  return parsePillar(solarFrom({ y, m, d, h: 12, mi: 0 }).getLunar().getDayInGanZhi())
}

export function readDay(chart: Chart, date: string): DayReading {
  const pillar = dayPillar(date)
  const meets = meet(chart.pillars, pillar.branch)
  const score = clamp(50 + force(chart, pillar))
  const clashesSelf = meets.some((m) => m.relation === 'clash' && m.palace === 'day')
  return {
    date, pillar, score, meets, clashesSelf,
    mode: score >= 60 && !clashesSelf ? 'push' : score >= 41 ? 'hold' : 'reflect',
    god: tenGod(chart.dayMaster.stem, pillar.stem),
    tie: stemTie(pillar.stem, chart.dayMaster.stem),
  }
}

/** The best two-hour blocks between 07:00 and 21:00, from the real hour pillars of the day. */
export function bestHours(chart: Chart, date: string): { from: number; to: number; pillar: Pillar }[] {
  const first = (STEMS.indexOf(dayPillar(date).stem) % 5) * 2
  return [4, 5, 6, 7, 8, 9, 10]
    .map((i) => {
      const pillar: Pillar = { stem: STEMS[(first + i) % 10], branch: BRANCHES[i] }
      return { from: i * 2 - 1, to: i * 2 + 1, pillar, f: force(chart, pillar) }
    })
    .sort((a, b) => b.f - a.f || a.from - b.from)
    .slice(0, 2)
    .sort((a, b) => a.from - b.from)
    .map(({ from, to, pillar }) => ({ from, to, pillar }))
}

export function datesBetween(from: string, to: string): string[] {
  const out: string[] = []
  for (let t = Date.parse(`${from}T12:00:00Z`); ; t += 86400000) {
    const d = new Date(t)
    const iso = isoDate({ y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() })
    if (iso > to) return out
    out.push(iso)
  }
}

// ---------------------------------------------------------------------- year

export type Area = 'career' | 'wealth' | 'relationships' | 'energy'
export type Climate = 'open' | 'mixed' | 'heavy'

export interface YearReading {
  score: number
  climate: Climate
  /** Which part of life Fire (the year stem) and Earth (the year branch) speak to. */
  stemGod: TenGod
  stemFamily: Family
  branchFamily: Family
  meets: Interaction[]
  tie: 'combine' | 'clash' | null
  areas: Record<Area, { score: number; climate: Climate }>
}

const climateFor = (score: number): Climate => (score >= 57 ? 'open' : score >= 43 ? 'mixed' : 'heavy')

export function readYear(chart: Chart): YearReading {
  const { stem, branch } = YEAR_2027
  const me = chart.dayMaster.element
  const meets = meet(chart.pillars, branch)
  const tie = stemTie(stem, chart.dayMaster.stem)

  // How loudly 2027 speaks an element: half from the stem, half from the branch's hidden stems.
  const voice = (e: Element) =>
    ((stemElement(stem) === e ? 1 : 0) + HIDDEN[branch].reduce((s, [h, w]) => s + (stemElement(h) === e ? w : 0), 0)) / 2
  const flow = (e: Element) => voice(e) * chart.favour[e]
  const touch = (w: Partial<Record<Palace, number>>) =>
    meets.reduce((s, m) => s + RELATION[m.relation] * (w[m.palace] ?? 0), 0)
  const all = flow(me) + flow(generates(me)) + flow(controls(me)) + flow(controlledBy(me)) + flow(generatedBy(me))
  const bond = tie === 'combine' ? 8 : tie === 'clash' ? -8 : 0

  const raw: Record<Area, number> = {
    career: 50 + 36 * flow(controlledBy(me)) + 30 * flow(generates(me)) + 16 * flow(generatedBy(me)) + touch({ month: 1.1, year: 0.3 }),
    wealth: 50 + 40 * flow(controls(me)) + 20 * flow(generates(me)) + 18 * flow(me) + touch({ year: 0.8, hour: 0.6 }),
    relationships: 50 + 16 * all + touch({ day: 1.4, year: 0.3 }) + bond,
    energy: 50 + 30 * all + touch({ day: 0.6, month: 0.6 }) + bond / 2,
  }
  const score = clamp(50 + force(chart, YEAR_2027))
  return {
    score, meets, tie,
    climate: climateFor(score),
    stemGod: tenGod(chart.dayMaster.stem, stem),
    stemFamily: familyOf(chart.dayMaster.stem, stemElement(stem)),
    branchFamily: familyOf(chart.dayMaster.stem, branchElement(branch)),
    areas: Object.fromEntries(
      Object.entries(raw).map(([k, v]) => [k, { score: clamp(v), climate: climateFor(clamp(v)) }]),
    ) as YearReading['areas'],
  }
}

// ------------------------------------------------------------- compatibility

export interface PairReading {
  score: number
  climate: Climate
  /** How the two Day Masters relate, read from the first person's side. */
  family: Family
  tie: 'combine' | 'clash' | null
  dayMeets: Relation[]
  /** Does each chart carry at least a fifth of the element the other needs most. */
  theyBringYou: boolean
  youBringThem: boolean
  together: number[]
  apart: number[]
}

export function readPair(a: Chart, b: Chart): PairReading {
  const tie = stemTie(a.dayMaster.stem, b.dayMaster.stem)
  const dayMeets = relationsBetweenDays(a, b)
  const theyBringYou = b.elements[a.helpful] >= 20
  const youBringThem = a.elements[b.helpful] >= 20
  const A = readMonths(a)
  const B = readMonths(b)
  const gap = A.map((m, i) => ({ month: m.month, low: Math.min(m.score, B[i].score), diff: Math.abs(m.score - B[i].score) }))
  const inStep = gap.reduce((s, g) => s + g.diff, 0) / 12
  const score = clamp(
    56 + dayMeets.reduce((s, r) => s + RELATION[r], 0) + (tie === 'combine' ? 9 : tie === 'clash' ? -7 : 0) +
      (theyBringYou ? 7 : -2) + (youBringThem ? 7 : -2) + (16 - inStep) * 0.6,
  )
  return {
    score, climate: climateFor(score), tie, dayMeets, theyBringYou, youBringThem,
    family: familyOf(a.dayMaster.stem, b.dayMaster.element),
    together: [...gap].sort((x, y) => y.low - x.low).slice(0, 3).map((g) => g.month).sort((x, y) => x - y),
    apart: [...gap].sort((x, y) => y.diff - x.diff).slice(0, 2).map((g) => g.month).sort((x, y) => x - y),
  }
}

function relationsBetweenDays(a: Chart, b: Chart): Relation[] {
  const only = { ...a.pillars, year: a.pillars.day, month: a.pillars.day, hour: null }
  return meet(only, b.pillars.day.branch).filter((m) => m.palace === 'day').map((m) => m.relation)
}
