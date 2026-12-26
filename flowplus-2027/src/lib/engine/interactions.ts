import { BRANCHES, type Branch, type Stem } from './constants'
import type { Chart, Palace } from './chart'

export type Relation = 'clash' | 'combine' | 'trine' | 'half' | 'harm' | 'punish' | 'echo'

export interface Interaction {
  relation: Relation
  palace: Palace
  natal: Branch
}

const pairs = (list: string) => list.split(' ').flatMap((p) => [p, p[1] + p[0]])
const COMBINE = new Set(pairs('子丑 寅亥 卯戌 辰酉 巳申 午未'))
const HARM = new Set(pairs('子未 丑午 寅巳 卯辰 申亥 酉戌'))
const PUNISH = new Set(pairs('寅巳 巳申 寅申 丑戌 戌未 丑未 子卯'))
/** Trines (三合), cardinal branch in the middle. */
const TRINES = ['申子辰', '亥卯未', '寅午戌', '巳酉丑']
const SELF = '辰午酉亥'

export const isClash = (a: Branch, b: Branch) => (BRANCHES.indexOf(a) + 6) % 12 === BRANCHES.indexOf(b)

/** Relations between two single branches. A full trine needs the whole chart, see `meet`. */
export function relationsBetween(a: Branch, b: Branch): Relation[] {
  if (a === b) return SELF.includes(a) ? ['echo'] : []
  const out: Relation[] = []
  if (isClash(a, b)) out.push('clash')
  if (COMBINE.has(a + b)) out.push('combine')
  // Half a trine only holds with its cardinal branch present.
  if (TRINES.some((t) => t.includes(a) && t.includes(b) && (t[1] === a || t[1] === b))) out.push('half')
  if (HARM.has(a + b)) out.push('harm')
  if (PUNISH.has(a + b) && !isClash(a, b)) out.push('punish')
  return out
}

export function meet(pillars: Chart['pillars'], arriving: Branch): Interaction[] {
  const palaces = (['day', 'month', 'year', 'hour'] as const).flatMap((palace) => {
    const p = pillars[palace]
    return p ? [{ palace, natal: p.branch }] : []
  })
  const others = [...TRINES.find((t) => t.includes(arriving))!].filter((b) => b !== arriving)
  const full = others.every((b) => palaces.some((p) => p.natal === b))
  return palaces.flatMap(({ palace, natal }) => {
    const found = relationsBetween(arriving, natal).filter((r) => !(full && r === 'half'))
    if (full && others.includes(natal)) found.push('trine')
    return found.map((relation) => ({ relation, palace, natal }))
  })
}

const STEM_COMBINE = new Set(pairs('甲己 乙庚 丙辛 丁壬 戊癸'))
const STEM_CLASH = new Set(pairs('甲庚 乙辛 丙壬 丁癸'))
export const stemTie = (a: Stem, b: Stem): 'combine' | 'clash' | null =>
  STEM_COMBINE.has(a + b) ? 'combine' : STEM_CLASH.has(a + b) ? 'clash' : null
