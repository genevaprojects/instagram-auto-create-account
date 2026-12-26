import type { Element, Family, Stem, TenGod } from '../engine/constants'
import type { Area, Climate, Mode, Tide } from '../engine/year'
import type { Relation } from '../engine/interactions'
import type { Palace } from '../engine/chart'

export const LANGS = ['en', 'zh'] as const
export type Lang = (typeof LANGS)[number]

export interface Archetype { name: string; theme: string; summary: string }
export interface MonthCopy { title: string; body: string; launch: string; avoid: string }

export interface ReadingCopy {
  archetypes: Record<Element, Record<Climate, Archetype>>
  stems: Record<Stem, { name: string; image: string; nature: string }>
  elements: Record<Element, string>
  gods: Record<TenGod, MonthCopy & { name: string; dayDo: string; dayAvoid: string }>
  families: Record<Family, { title: string; body: string }>
  /** `who` is the subject: this month’s branch, today’s branch, or "it also" for a second line. */
  relations: Record<Relation, (who: string, where: string) => string>
  subjects: { month: string; day: string; again: string }
  palaces: Record<Palace, string>
  yearMeets: Record<'clash' | 'combine' | 'trine' | 'harm' | 'punish' | 'none', { title: string; body: string }>
  helpful: Record<Element, { title: string; body: string }>
  areas: Record<Area, Record<Climate, string>>
  tides: Record<Tide, { label: string; line: string }>
  modes: Record<Mode, { word: string; line: string }>
  strengths: Record<'gentle' | 'balanced' | 'strong', string>
  pair: {
    climates: Record<Climate, { title: string; body: string }>
    family: Record<Family, string>
    give: { both: string; they: string; you: string; neither: string }
    day: Record<Relation | 'none', string>
  }
}
