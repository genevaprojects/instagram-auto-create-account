import { en } from './en'
import { zh } from './zh'
import type { Lang, ReadingCopy } from './types'

export const COPY: Record<Lang, ReadingCopy> = { en, zh }
export * from './types'
