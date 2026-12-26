import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { COPY } from '@/lib/copy'
import { METHOD, PRIVACY } from '@/lib/copy/pages'
import { UI_TEXT } from '@/lib/copy/ui'

type Leaf = [path: string, text: string]
function leaves(v: unknown, path = ''): Leaf[] {
  if (typeof v === 'string') return [[path, v]]
  if (typeof v === 'function') return [[path, String((v as (...a: string[]) => unknown)('X', 'Y', 'Z'))]]
  if (v && typeof v === 'object') return Object.entries(v).flatMap(([k, x]) => leaves(x, `${path}.${k}`))
  return []
}
const sets = { reading: COPY, ui: UI_TEXT, method: METHOD, privacy: PRIVACY }

describe('copy', () => {
  for (const [name, set] of Object.entries(sets)) {
    const en = leaves(set.en), zh = leaves(set.zh)

    it(`${name}: both languages fill the same slots`, () => {
      expect(zh.map(([p]) => p)).toEqual(en.map(([p]) => p))
      expect([...en, ...zh].filter(([, t]) => !t.trim()).map(([p]) => p)).toEqual([])
    })
    it(`${name}: no long dashes, filler or placeholder text`, () => {
      const bad = /[\u2013\u2014]|lorem ipsum|\bTODO\b|undefined|cosmic|the universe|destined|unlock your potential/i
      expect([...en, ...zh].filter(([, t]) => bad.test(t))).toEqual([])
    })
    it(`${name}: the Chinese is Chinese`, () => {
      const latinOnly = zh.filter(([, t]) => /[a-z]{4,} [a-z]{2,}/i.test(t))
      expect(latinOnly).toEqual([])
    })
  }

  it('the card font holds every Chinese character a card can show', () => {
    const font = readFileSync('src/assets/fonts/NotoSerifSC-subset.ttf')
    const have = codepoints(font)
    const { archetypes, stems, elements, tides } = COPY.zh
    const shown = leaves({ archetypes, stems, elements, tides, t: UI_TEXT.zh.landing.title, m: UI_TEXT.zh.monthsLong, s: UI_TEXT.zh.share }).map(([, t]) => t).join('')
    const missing = [...new Set(shown)].filter((c) => c > ' ' && !have.has(c.codePointAt(0)!))
    expect(missing).toEqual([])
  })
})

/** Reads the characters a TrueType font covers from its cmap table (formats 4 and 12). */
function codepoints(b: Buffer): Set<number> {
  const out = new Set<number>()
  let cmap = 0
  for (let i = 0; i < b.readUInt16BE(4); i++) if (b.toString('latin1', 12 + i * 16, 16 + i * 16) === 'cmap') cmap = b.readUInt32BE(20 + i * 16)
  for (let i = 0; i < b.readUInt16BE(cmap + 2); i++) {
    const t = cmap + b.readUInt32BE(cmap + 8 + i * 8)
    const format = b.readUInt16BE(t)
    if (format === 12) {
      for (let g = 0; g < b.readUInt32BE(t + 12); g++) for (let c = b.readUInt32BE(t + 16 + g * 12); c <= b.readUInt32BE(t + 20 + g * 12); c++) out.add(c)
    } else if (format === 4) {
      const n = b.readUInt16BE(t + 6)
      for (let s = 0; s < n; s += 2) for (let c = b.readUInt16BE(t + 16 + n + s); c <= b.readUInt16BE(t + 14 + s) && c < 0xffff; c++) out.add(c)
    }
  }
  return out
}
