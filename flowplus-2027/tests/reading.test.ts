import { describe, expect, it } from 'vitest'
import { COPY } from '@/lib/copy'
import { CITIES, findCity, searchCities } from '@/lib/cities'
import { computeChart } from '@/lib/engine/chart'
import { checkFull, checkPreview, tidy } from '@/lib/reading/ai-shape'
import { buildToday, buildView, FREE_MONTHS, type Access } from '@/lib/reading/view'
import { decodeShare, encodeShare } from '@/lib/share'

const chart = computeChart({ date: '1990-02-04', time: '10:30', gender: 'f', place: { zone: 'Asia/Kuala_Lumpur', lon: 101.69 } })
const view = (access: Access, lang: 'en' | 'zh' = 'en') => buildView({ id: 'x', lang, chart, access })

describe('what a free reader receives', () => {
  it('has three themes, four pillars and all twelve scores', () => {
    const v = view('free')
    expect(v.themes).toHaveLength(3)
    expect(v.areas.map((a) => a.key).sort()).toEqual(['career', 'energy', 'relationships', 'wealth'])
    expect(v.months).toHaveLength(12)
    expect(v.months.every((m) => m.score >= 0 && m.score <= 100 && m.tideLabel)).toBe(true)
  })
  it('never contains the locked months or key dates', () => {
    const v = view('free')
    expect(v.months.slice(0, FREE_MONTHS).every((m) => m.detail && m.title)).toBe(true)
    expect(v.months.slice(FREE_MONTHS).every((m) => m.detail === null && m.title === null)).toBe(true)
    expect(v.keyDates).toBeNull()
  })
  it('does not leak locked months even when paid AI text is cached', () => {
    const full = { months: v12() }
    const text = JSON.stringify(buildView({ id: 'x', lang: 'en', chart, access: 'free', ai: { on: true, full } }))
    expect(text).not.toContain('Title 12')
  })
  it('opens everything once paid, in both languages', () => {
    for (const lang of ['en', 'zh'] as const) {
      const v = view('blueprint', lang)
      expect(v.months.every((m) => m.detail?.launch && m.detail.avoid && m.detail.goodDays.length > 0)).toBe(true)
      expect(v.keyDates!.length).toBeGreaterThanOrEqual(4)
    }
  })
  it('carries no birth date', () => {
    expect(JSON.stringify(view('pro'))).not.toContain('1990-02-04')
  })
  it('gives a complete pulse for every day of 2027', () => {
    for (let t = Date.UTC(2027, 0, 1); t <= Date.UTC(2027, 11, 31); t += 86400000) {
      const d = buildToday(chart, new Date(t).toISOString().slice(0, 10), 'en')
      if (!d.mode || !d.do || !d.avoid || !d.hours.length || d.week.length !== 7) throw new Error(d.date)
    }
  })
})

describe('share code', () => {
  it('round trips and holds nothing personal', () => {
    const s = decodeShare(view('free').shareCode)!
    expect(s.stem).toBe('庚')
    expect(s.scores).toEqual(view('free').months.map((m) => m.score))
    expect(decodeShare(encodeShare(s))).toEqual(s)
    expect(Object.keys(s).sort()).toEqual(['climate', 'lang', 'scores', 'stem', 'tides'])
  })
  it('refuses broken codes', () => {
    for (const c of ['', 'A', 'B' + 'A'.repeat(26), 'A' + '_'.repeat(26), '<script>']) expect(decodeShare(c)).toBeNull()
  })
})

const v12 = () => [...Array(12)].map((_, i) => ({ month: i + 1, title: `Title ${i + 1}`, body: 'Plain body text.', launch: 'Send the offer.', avoid: 'Rushing the terms.' }))
const preview = () => ({
  summary: 'A steady year with one clear peak.',
  themes: [1, 2, 3].map((n) => ({ title: `Theme ${n}`, body: 'One sentence of use.' })),
  areas: { career: 'Hold the line.', wealth: 'Keep a budget.', relationships: 'Listen first.', energy: 'Sleep early.' },
})

describe('guard on AI text', () => {
  it('accepts good text and removes long dashes', () => {
    expect(checkPreview(preview())).not.toBeNull()
    expect(checkFull({ months: v12() })!.months).toHaveLength(12)
    expect(tidy('Move now \u2014 then rest')).toBe('Move now, then rest')
  })
  it('refuses fear, promises, links, wrong counts and overlong text', () => {
    for (const summary of ['Success is guaranteed this year.', 'A divorce is likely.', '你注定成功，放心去做。', 'See https://example.com now', 'x '.repeat(400)]) {
      expect(checkPreview({ ...preview(), summary })).toBeNull()
    }
    expect(checkPreview({ ...preview(), themes: preview().themes.slice(1) })).toBeNull()
    expect(checkFull({ months: v12().slice(1) })).toBeNull()
    expect(checkFull({ months: v12().reverse() })).toBeNull()
    expect(checkFull('nonsense')).toBeNull()
  })
  it('would pass our own written copy', () => {
    for (const lang of ['en', 'zh'] as const) {
      for (const byClimate of Object.values(COPY[lang].archetypes)) for (const a of Object.values(byClimate)) {
        expect(checkPreview({ ...preview(), summary: a.summary }), a.summary).not.toBeNull()
      }
    }
  })
})

describe('cities', () => {
  it('have unique slugs, real time zones and sane longitudes', () => {
    expect(new Set(CITIES.map((c) => c.slug)).size).toBe(CITIES.length)
    for (const c of CITIES) {
      expect(() => new Intl.DateTimeFormat('en', { timeZone: c.zone })).not.toThrow()
      expect(Math.abs(c.lon), c.slug).toBeLessThanOrEqual(180)
      expect(c.zh && c.land && c.landZh, c.slug).toBeTruthy()
    }
  })
  it('are found by English, Chinese and country', () => {
    expect(searchCities('kual')[0].slug).toBe('kuala-lumpur')
    expect(searchCities('吉隆')[0].slug).toBe('kuala-lumpur')
    expect(searchCities('malaysia').length).toBeGreaterThan(3)
    expect(searchCities('  ')).toEqual([])
    expect(findCity('nowhere')).toBeNull()
  })
})
