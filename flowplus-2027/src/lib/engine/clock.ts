import { Solar } from 'lunar-javascript'

/** Used when no birth city is given. The reading says so on screen. */
export const DEFAULT_ZONE = 'Asia/Kuala_Lumpur'

export interface Wall {
  y: number
  m: number
  d: number
  h: number
  mi: number
}

const formatters = new Map<string, Intl.DateTimeFormat>()
function formatter(zone: string) {
  let f = formatters.get(zone)
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', second: 'numeric',
    })
    formatters.set(zone, f)
  }
  return f
}

/** Offset from UTC in minutes at an instant, daylight saving and historic changes included. */
export function offsetMinutes(instant: number, zone: string): number {
  const p = Object.fromEntries(formatter(zone).formatToParts(new Date(instant)).map((x) => [x.type, Number(x.value)]))
  const local = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
  return Math.round((local - Math.floor(instant / 1000) * 1000) / 60000)
}

export function wallToInstant(w: Wall, zone: string): number {
  const naive = Date.UTC(w.y, w.m - 1, w.d, w.h, w.mi)
  const first = naive - offsetMinutes(naive, zone) * 60000
  return naive - offsetMinutes(first, zone) * 60000
}

export function instantToWall(instant: number, offset: number): Wall {
  const d = new Date(instant + offset * 60000)
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes() }
}

/** Equation of time in minutes (sundial minus clock), good to about half a minute. */
export function equationOfTime(instant: number): number {
  const days = (instant - Date.UTC(2000, 0, 1, 12)) / 86400000
  const rad = Math.PI / 180
  const g = rad * (357.529 + 0.98560028 * days)
  const q = 280.459 + 0.98564736 * days
  const lon = rad * (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g))
  const e = rad * (23.439 - 0.00000036 * days)
  const ra = Math.atan2(Math.cos(e) * Math.sin(lon), Math.cos(lon)) / rad
  const diff = ((((q - ra) % 360) + 540) % 360) - 180
  return diff * 4
}

/** lunar-javascript states solar terms on the Beijing clock (UTC+8, no daylight saving). */
export const toBeijing = (instant: number) => instantToWall(instant, 480)

export function solarFrom(w: Wall) {
  return Solar.fromYmdHms(w.y, w.m, w.d, w.h, w.mi, 0)
}

/** The twelve 节 that open solar months, 小寒 first, in one Gregorian year. */
export const JIE = ['小寒', '立春', '惊蛰', '清明', '立夏', '芒种', '小暑', '立秋', '白露', '寒露', '立冬', '大雪'] as const
export type Jie = (typeof JIE)[number]

export function jieInstants(year: number): { term: Jie; at: number }[] {
  const table = solarFrom({ y: year, m: 6, d: 1, h: 0, mi: 0 }).getLunar().getJieQiTable()
  return JIE.map((term) => {
    const [y, m, d, h, mi, s] = table[term].toYmdHms().split(/[- :]/).map(Number)
    return { term, at: Date.UTC(y, m - 1, d, h, mi, s) - 480 * 60000 }
  })
}

const pad = (n: number) => String(n).padStart(2, '0')
export const isoDate = (w: { y: number; m: number; d: number }) => `${w.y}-${pad(w.m)}-${pad(w.d)}`
export const clock = (w: { h: number; mi: number }) => `${pad(w.h)}:${pad(w.mi)}`
export const localIso = (instant: number, zone: string) => isoDate(instantToWall(instant, offsetMinutes(instant, zone)))
