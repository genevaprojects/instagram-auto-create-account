import {
  branchElement, controlledBy, controls, ELEMENTS, familyOf, generatedBy, generates, HIDDEN, parsePillar, stemElement,
  stemPolarity, type Branch, type Element, type Pillar, type Polarity, type Stem,
} from './constants'
import {
  clock, DEFAULT_ZONE, equationOfTime, instantToWall, isoDate, jieInstants, offsetMinutes, solarFrom, toBeijing,
  wallToInstant, type Jie, type Wall,
} from './clock'

export interface BirthInput {
  /** YYYY-MM-DD on the wall calendar at the birth place. */
  date: string
  /** HH:MM on the wall clock, or null when not known. */
  time: string | null
  gender: 'f' | 'm' | null
  place: { zone: string; lon: number } | null
}

export type Strength = 'gentle' | 'balanced' | 'strong'
export type Palace = 'year' | 'month' | 'day' | 'hour'

export interface Chart {
  pillars: Record<'year' | 'month' | 'day', Pillar> & { hour: Pillar | null }
  dayMaster: { stem: Stem; element: Element; polarity: Polarity }
  /** Share of the chart per element, whole percent, sums to 100. */
  elements: Record<Element, number>
  strength: Strength
  strengthScore: number
  /** Favourability of each element for this chart, -1 to 1. */
  favour: Record<Element, number>
  helpful: Element
  draining: Element
  /** Season decided the helpful element rather than strength alone. */
  climateLed: boolean
  decade: { pillar: Pillar; from: number; to: number } | null
  basis: {
    zone: string
    placeKnown: boolean
    timeKnown: boolean
    solarTime: string | null
    shiftMinutes: number | null
    /** A month or year boundary falls inside the birth date and the time is unknown. */
    boundary: { term: Jie; at: string } | null
  }
}

const MIN_YEAR = 1900

export function parseBirth(input: Pick<BirthInput, 'date' | 'time'>): Wall | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.date)
  if (!d) return null
  const [y, m, day] = d.slice(1).map(Number)
  const check = new Date(Date.UTC(y, m - 1, day))
  if (y < MIN_YEAR || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== day) return null
  if (input.time === null) return { y, m, d: day, h: 12, mi: 0 }
  const t = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(input.time)
  return t ? { y, m, d: day, h: Number(t[1]), mi: Number(t[2]) } : null
}

export function computeChart(input: BirthInput): Chart {
  const wall = parseBirth(input)
  if (!wall) throw new Error('Invalid birth date or time')
  const zone = input.place?.zone ?? DEFAULT_ZONE
  const timeKnown = input.time !== null
  const instant = wallToInstant(wall, zone)
  const offset = offsetMinutes(instant, zone)

  // Year and month turn on the exact solar term instant, wherever the birth was.
  const beijing = solarFrom(toBeijing(instant)).getLunar()
  const year = parsePillar(beijing.getYearInGanZhiExact())
  const month = parsePillar(beijing.getMonthInGanZhiExact())

  // Day and hour follow the sun over the birth place. The day turns at midnight (晚子时, sect 2).
  let day: Pillar
  let hour: Pillar | null = null
  let shiftMinutes: number | null = null
  let solarTime: string | null = null
  if (timeKnown) {
    const longitude = input.place?.lon ?? offset / 4
    const shift = longitude * 4 - offset + equationOfTime(instant)
    const effective = instantToWall(instant + shift * 60000, offset)
    const eight = solarFrom(effective).getLunar().getEightChar()
    eight.setSect(2)
    day = parsePillar(eight.getDay())
    hour = parsePillar(eight.getTime())
    shiftMinutes = Math.round(shift)
    solarTime = clock(effective)
  } else {
    day = parsePillar(solarFrom(wall).getLunar().getDayInGanZhi())
  }

  const pillars = { year, month, day, hour }
  const element = stemElement(day.stem)
  const elements = elementShare(pillars)
  const { score, strength } = strengthOf(pillars)

  return {
    pillars,
    dayMaster: { stem: day.stem, element, polarity: stemPolarity(day.stem) },
    elements,
    strength,
    strengthScore: score,
    ...favourFor(element, month.branch, strength),
    decade: input.gender ? decadeFor2027(beijing, input.gender) : null,
    basis: {
      zone,
      placeKnown: input.place !== null,
      timeKnown,
      solarTime,
      shiftMinutes,
      boundary: timeKnown ? null : boundaryOn(input.date, zone),
    },
  }
}

function boundaryOn(date: string, zone: string) {
  for (const { term, at } of jieInstants(Number(date.slice(0, 4)))) {
    const local = instantToWall(at, offsetMinutes(at, zone))
    if (isoDate(local) === date) return { term, at: clock(local) }
  }
  return null
}

type Pillars = Chart['pillars']
const present = (p: Pillars) => [p.year, p.month, p.day, p.hour].filter((x): x is Pillar => x !== null)

/** Plain census: each visible stem counts 1, each branch counts 1 split over its hidden stems. */
function elementShare(pillars: Pillars): Record<Element, number> {
  const raw = Object.fromEntries(ELEMENTS.map((e) => [e, 0])) as Record<Element, number>
  const list = present(pillars)
  for (const { stem, branch } of list) {
    raw[stemElement(stem)] += 1
    for (const [s, w] of HIDDEN[branch]) raw[stemElement(s)] += w
  }
  const total = list.length * 2
  // Largest remainder, so the shares always add to 100.
  const exact = ELEMENTS.map((e) => ({ e, v: (raw[e] / total) * 100 }))
  const out = Object.fromEntries(exact.map(({ e, v }) => [e, Math.floor(v)])) as Record<Element, number>
  let left = 100 - ELEMENTS.reduce((s, e) => s + out[e], 0)
  for (const { e } of [...exact].sort((a, b) => (b.v % 1) - (a.v % 1))) if (left-- > 0) out[e] += 1
  return out
}

/** Support for the Day Master: season 50, roots 25, visible stems 25. */
function strengthOf(pillars: Pillars): { score: number; strength: Strength } {
  const dm = pillars.day.stem
  const seasonal = { peer: 1, resource: 0.8, output: 0.5, wealth: 0.3, officer: 0.1 } as const
  const season = seasonal[familyOf(dm, branchElement(pillars.month.branch))] * 50

  let roots = 0
  let weight = 0
  for (const p of present(pillars)) {
    const w = p === pillars.month ? 2 : 1
    weight += w
    for (const [s, share] of HIDDEN[p.branch]) {
      const f = familyOf(dm, stemElement(s))
      roots += w * share * (f === 'peer' ? 1 : f === 'resource' ? 0.5 : 0)
    }
  }

  const others = [pillars.year, pillars.month, pillars.hour].filter((x): x is Pillar => x !== null)
  const helped = others.filter((p) => ['peer', 'resource'].includes(familyOf(dm, stemElement(p.stem)))).length

  const score = Math.round(season + (roots / weight) * 25 + (helped / others.length) * 25)
  return { score, strength: score < 45 ? 'gentle' : score < 55 ? 'balanced' : 'strong' }
}

/** Seasonal balance (调候) leads in the hottest and coldest months; strength (扶抑) leads otherwise. */
function favourFor(me: Element, month: Branch, strength: Strength) {
  const cold = month === '子' || month === '丑'
  const hot = month === '午' || month === '未'
  let order: [use: Element, like: Element, dislike: Element, drain: Element]
  if (cold || hot) {
    const use: Element = cold ? 'fire' : 'water'
    const drain = controlledBy(use)
    order = [use, generatedBy(use), generatedBy(drain), drain]
  } else if (strength === 'strong') {
    order = [generates(me), controls(me), me, generatedBy(me)]
  } else if (strength === 'gentle') {
    order = [generatedBy(me), me, controls(me), controlledBy(me)]
  } else {
    order = [me, generatedBy(me), controls(me), controlledBy(me)]
  }
  const favour = Object.fromEntries(ELEMENTS.map((e) => [e, 0])) as Record<Element, number>
  favour[order[0]] = 1
  favour[order[1]] = 0.6
  favour[order[2]] = -0.6
  favour[order[3]] = -1
  return { favour, helpful: order[0], draining: order[3], climateLed: cold || hot }
}

function decadeFor2027(lunar: ReturnType<ReturnType<typeof solarFrom>['getLunar']>, gender: 'f' | 'm') {
  const hit = lunar.getEightChar().getYun(gender === 'm' ? 1 : 0).getDaYun()
    .find((d) => d.getStartYear() <= 2027 && d.getEndYear() >= 2027 && d.getGanZhi())
  return hit ? { pillar: parsePillar(hit.getGanZhi()), from: hit.getStartYear(), to: hit.getEndYear() } : null
}
