import { STEMS, type Stem } from './engine/constants'
import type { Climate, Tide } from './engine/year'
import type { Lang } from './copy/types'

/** The only thing a shared card carries: no birth date, time, place or name. */
export interface ShareData { lang: Lang; stem: Stem; climate: Climate; scores: number[]; tides: Tide[] }

const CLIMATES: Climate[] = ['open', 'mixed', 'heavy']
const TIDES: Tide[] = ['peak', 'build', 'steady', 'pivot', 'rest']
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

/** 1 version + 2 for the headline + 2 per month = 27 characters. */
export function encodeShare(s: ShareData): string {
  const head = (s.lang === 'zh' ? 1 : 0) + CLIMATES.indexOf(s.climate) * 2 + STEMS.indexOf(s.stem) * 6
  const months = s.scores.map((n, i) => Math.round(n) * 5 + TIDES.indexOf(s.tides[i]))
  const two = (n: number) => ABC[n >> 6] + ABC[n & 63]
  return 'A' + two(head) + months.map(two).join('')
}

export function decodeShare(code: string): ShareData | null {
  if (!/^A[\w-]{26}$/.test(code)) return null
  const nums = [...Array(13)].map((_, i) => ABC.indexOf(code[1 + i * 2]) * 64 + ABC.indexOf(code[2 + i * 2]))
  const [head, ...months] = nums
  const stem = STEMS[Math.floor(head / 6)]
  const climate = CLIMATES[Math.floor((head % 6) / 2)]
  if (!stem || months.some((m) => m >= 505)) return null
  return {
    lang: head % 2 ? 'zh' : 'en', stem, climate,
    scores: months.map((m) => Math.floor(m / 5)),
    tides: months.map((m) => TIDES[m % 5]),
  }
}
