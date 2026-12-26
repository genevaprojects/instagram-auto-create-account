export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const
export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const
export const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'] as const

export type Stem = (typeof STEMS)[number]
export type Branch = (typeof BRANCHES)[number]
export type Element = (typeof ELEMENTS)[number]
export type Polarity = 'yang' | 'yin'

export interface Pillar {
  stem: Stem
  branch: Branch
}

export const stemElement = (s: Stem): Element => ELEMENTS[Math.floor(STEMS.indexOf(s) / 2)]
export const stemPolarity = (s: Stem): Polarity => (STEMS.indexOf(s) % 2 === 0 ? 'yang' : 'yin')

/** Hidden stems (藏干): main, middle and residual qi, weighted to sum to 1. */
export const HIDDEN: Record<Branch, readonly (readonly [Stem, number])[]> = {
  子: [['癸', 1]],
  丑: [['己', 0.6], ['癸', 0.3], ['辛', 0.1]],
  寅: [['甲', 0.6], ['丙', 0.3], ['戊', 0.1]],
  卯: [['乙', 1]],
  辰: [['戊', 0.6], ['乙', 0.3], ['癸', 0.1]],
  巳: [['丙', 0.6], ['庚', 0.3], ['戊', 0.1]],
  午: [['丁', 0.7], ['己', 0.3]],
  未: [['己', 0.6], ['丁', 0.3], ['乙', 0.1]],
  申: [['庚', 0.6], ['壬', 0.3], ['戊', 0.1]],
  酉: [['辛', 1]],
  戌: [['戊', 0.6], ['辛', 0.3], ['丁', 0.1]],
  亥: [['壬', 0.7], ['甲', 0.3]],
}

export const branchElement = (b: Branch): Element => stemElement(HIDDEN[b][0][0])

// The generating cycle runs in ELEMENTS order; the controlling cycle skips one.
const shift = (e: Element, n: number): Element => ELEMENTS[(ELEMENTS.indexOf(e) + n) % 5]
export const generates = (e: Element) => shift(e, 1)
export const controls = (e: Element) => shift(e, 2)
export const controlledBy = (e: Element) => shift(e, 3)
export const generatedBy = (e: Element) => shift(e, 4)

/** Ten Gods (十神) and the five families they pair into. */
export const TEN_GODS = [
  'friend', 'rival', 'talent', 'voice', 'windfall', 'income', 'pressure', 'position', 'insight', 'support',
] as const
export type TenGod = (typeof TEN_GODS)[number]
export type Family = 'peer' | 'output' | 'wealth' | 'officer' | 'resource'

export const TEN_GOD_ZH: Record<TenGod, string> = {
  friend: '比肩', rival: '劫财', talent: '食神', voice: '伤官', windfall: '偏财',
  income: '正财', pressure: '七杀', position: '正官', insight: '偏印', support: '正印',
}

export function familyOf(dayMaster: Stem, element: Element): Family {
  const me = stemElement(dayMaster)
  if (element === me) return 'peer'
  if (element === generates(me)) return 'output'
  if (element === controls(me)) return 'wealth'
  if (element === controlledBy(me)) return 'officer'
  return 'resource'
}

export function tenGod(dayMaster: Stem, other: Stem): TenGod {
  const same = stemPolarity(dayMaster) === stemPolarity(other)
  switch (familyOf(dayMaster, stemElement(other))) {
    case 'peer': return same ? 'friend' : 'rival'
    case 'output': return same ? 'talent' : 'voice'
    case 'wealth': return same ? 'windfall' : 'income'
    case 'officer': return same ? 'pressure' : 'position'
    case 'resource': return same ? 'insight' : 'support'
  }
}

export function parsePillar(ganZhi: string): Pillar {
  const [stem, branch] = [...ganZhi] as [Stem, Branch]
  if (!STEMS.includes(stem) || !BRANCHES.includes(branch)) throw new Error(`Not a pillar: ${ganZhi}`)
  return { stem, branch }
}
