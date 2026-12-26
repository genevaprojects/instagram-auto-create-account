import { branchElement, stemElement, type Element, type Pillar, type Stem } from '../engine/constants'
import { localIso } from '../engine/clock'
import type { Chart, Palace } from '../engine/chart'
import {
  bestHours, datesBetween, readDay, readMonths, readYear, type Area, type Climate, type Mode, type MonthReading, type Tide, type YearReading,
} from '../engine/year'
import { COPY, type Lang } from '../copy'
import { shareCode } from './peek'
import type { AiFull, AiPreview, Scope } from './ai-shape'
import { monthFact, sayMeets, yearFacts, yearMeetKey } from './words'

export const FREE_MONTHS = 3
export type Access = 'free' | 'blueprint' | 'pro'

export interface PillarView extends Pillar { stemElement: Element; branchElement: Element }

export interface MonthDetail {
  body: string
  launch: string
  avoid: string
  chart: string[]
  fact: string
  goodDays: string[]
  careDays: string[]
}

export interface MonthView {
  month: number
  from: string
  to: string
  score: number
  tide: Tide
  tideLabel: string
  /** Shown to everybody. */
  line: string
  /** Null when this month is not unlocked. */
  title: string | null
  detail: MonthDetail | null
}

export interface KeyDate { kind: 'open' | 'turn' | 'care'; from: string; to: string; month: number }

export interface ReadingView {
  id: string
  lang: Lang
  access: Access
  /** Parts still to be written by AI. Empty when they are cached or no key is set. */
  pending: Scope[]
  shareCode: string
  headline: { name: string; theme: string; summary: string }
  climate: Climate
  dayMaster: { stem: Stem; element: Element; name: string; image: string; nature: string }
  pillars: Record<Palace, PillarView | null>
  elements: { key: Element; name: string; share: number }[]
  strength: string
  helpful: { element: Element; name: string }
  themes: { title: string; body: string; fact: string }[]
  areas: { key: Area; score: number; climate: Climate; body: string }[]
  months: MonthView[]
  keyDates: KeyDate[] | null
  basis: Chart['basis'] & { decade: { pillar: string; from: number; to: number } | null; genderKnown: boolean }
}

const DAY = 86400000

const pillarView = (p: Pillar | null): PillarView | null =>
  p && { ...p, stemElement: stemElement(p.stem), branchElement: branchElement(p.branch) }

/** Builds everything the screen shows. Locked months leave the server without their detail. */
export function buildView(o: {
  id: string; lang: Lang; chart: Chart; access: Access; ai?: { on: boolean; preview?: AiPreview | null; full?: AiFull | null }
}): ReadingView {
  const { id, lang, chart, access, ai } = o
  const c = COPY[lang]
  const year = readYear(chart)
  const months = readMonths(chart)
  const me = chart.dayMaster.element
  const head = c.archetypes[me][year.climate]
  const facts = yearFacts(chart, year.stemGod, year.meets, lang)
  const themes = [c.families[year.stemFamily], c.yearMeets[yearMeetKey(year.meets)], c.helpful[chart.helpful]]
  const paid = access !== 'free'

  return {
    id, lang, access,
    pending: ai?.on ? [...(ai.preview ? [] : ['preview' as const]), ...(paid && !ai.full ? ['full' as const] : [])] : [],
    shareCode: shareCode(chart, lang),
    headline: { name: head.name, theme: head.theme, summary: ai?.preview?.summary ?? head.summary },
    climate: year.climate,
    dayMaster: { stem: chart.dayMaster.stem, element: me, ...c.stems[chart.dayMaster.stem] },
    pillars: {
      year: pillarView(chart.pillars.year), month: pillarView(chart.pillars.month),
      day: pillarView(chart.pillars.day), hour: pillarView(chart.pillars.hour),
    },
    elements: (Object.keys(chart.elements) as Element[]).map((key) => ({ key, name: c.elements[key], share: chart.elements[key] })),
    strength: c.strengths[chart.strength],
    helpful: { element: chart.helpful, name: c.elements[chart.helpful] },
    themes: themes.map((t, i) => ({ ...(ai?.preview?.themes[i] ?? t), fact: facts[i] })),
    areas: (Object.keys(year.areas) as Area[]).map((key) => ({
      key, ...year.areas[key], body: ai?.preview?.areas[key] ?? c.areas[key][year.areas[key].climate],
    })),
    months: months.map((m, i) => monthView(chart, m, lang, paid || i < FREE_MONTHS, paid ? ai?.full?.months[i] : undefined)),
    keyDates: paid ? keyDates(chart, months) : null,
    basis: {
      ...chart.basis,
      genderKnown: chart.decade !== null,
      decade: chart.decade && { pillar: chart.decade.pillar.stem + chart.decade.pillar.branch, from: chart.decade.from, to: chart.decade.to },
    },
  }
}

function monthView(chart: Chart, m: MonthReading, lang: Lang, open: boolean, ai?: AiFull['months'][number]): MonthView {
  const c = COPY[lang]
  const god = c.gods[m.god]
  const zone = chart.basis.zone
  return {
    month: m.month,
    from: localIso(m.start, zone),
    to: localIso(m.end - DAY, zone),
    score: m.score,
    tide: m.tide,
    tideLabel: c.tides[m.tide].label,
    line: c.tides[m.tide].line,
    title: open ? (ai?.title ?? god.title) : null,
    detail: open
      ? {
          body: ai?.body ?? god.body, launch: ai?.launch ?? god.launch, avoid: ai?.avoid ?? god.avoid,
          chart: sayMeets(m.meets, lang), fact: monthFact(chart, m, lang), goodDays: m.goodDays, careDays: m.careDays,
        }
      : null,
  }
}

/** Two best windows, every turning point, and the heaviest stretch, in date order. */
export function keyDates(chart: Chart, months: MonthReading[]): KeyDate[] {
  const zone = chart.basis.zone
  const range = (m: MonthReading) => ({ month: m.month, from: localIso(m.start, zone), to: localIso(m.end - DAY, zone) })
  const calm = months.filter((m) => m.tide !== 'pivot')
  const open = [...calm].sort((a, b) => b.score - a.score).slice(0, 2)
  const turns = months.filter((m) => m.tide === 'pivot')
  const care = [...calm].sort((a, b) => a.score - b.score).filter((m) => !open.includes(m)).slice(0, 2)
  return [
    ...open.map((m) => ({ kind: 'open' as const, ...range(m) })),
    ...turns.map((m) => ({ kind: 'turn' as const, month: m.month, from: localIso(m.start - 2 * DAY, zone), to: localIso(m.start + 3 * DAY, zone) })),
    ...care.map((m) => ({ kind: 'care' as const, ...range(m) })),
  ].sort((a, b) => a.from.localeCompare(b.from))
}

export interface TodayView {
  date: string
  pillar: PillarView
  mode: Mode | null
  word: string
  line: string
  do: string
  avoid: string
  chart: string[]
  hours: { from: number; to: number }[]
  week: { date: string; mode: Mode }[]
}

export function buildToday(chart: Chart, date: string, lang: Lang): TodayView {
  const c = COPY[lang]
  const d = readDay(chart, date)
  const end = new Date(Date.parse(`${date}T12:00:00Z`) + 6 * DAY).toISOString().slice(0, 10)
  return {
    date,
    pillar: pillarView(d.pillar)!,
    mode: d.mode,
    word: c.modes[d.mode].word,
    line: c.modes[d.mode].line,
    do: c.gods[d.god].dayDo,
    avoid: c.gods[d.god].dayAvoid,
    chart: sayMeets(d.meets, lang, 'day'),
    hours: bestHours(chart, date).map(({ from, to }) => ({ from, to })),
    week: datesBetween(date, end).map((x) => ({ date: x, mode: readDay(chart, x).mode })),
  }
}

export type { YearReading }
