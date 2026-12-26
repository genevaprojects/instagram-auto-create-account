import { describe, expect, it } from 'vitest'
import { computeChart, type BirthInput } from '@/lib/engine/chart'
import { ELEMENTS, tenGod, type Pillar } from '@/lib/engine/constants'
import { equationOfTime, offsetMinutes, wallToInstant } from '@/lib/engine/clock'
import { isClash, meet, relationsBetween } from '@/lib/engine/interactions'
import { bestHours, dayPillar, MONTHS_2027, readDay, readMonths, readPair, readYear, YEAR_2027 } from '@/lib/engine/year'

const KL = { zone: 'Asia/Kuala_Lumpur', lon: 101.69 }
const BJ = { zone: 'Asia/Shanghai', lon: 116.4 }
const birth = (date: string, time: string | null = null, extra: Partial<BirthInput> = {}): BirthInput => ({
  date, time, gender: null, place: null, ...extra,
})
const s = (p: Pillar | null) => (p ? p.stem + p.branch : null)
const four = (b: BirthInput) => {
  const { year, month, day, hour } = computeChart(b).pillars
  return [s(year), s(month), s(day), s(hour)].join(' ')
}

describe('year boundary at 立春', () => {
  it('keeps January and early February births in the previous year', () => {
    expect(s(computeChart(birth('1990-01-15', '09:00', { place: KL })).pillars.year)).toBe('己巳')
    expect(s(computeChart(birth('1990-02-03', '12:00', { place: KL })).pillars.year)).toBe('己巳')
    expect(s(computeChart(birth('1990-02-05', '12:00', { place: KL })).pillars.year)).toBe('庚午')
  })

  it('turns on the exact minute, not the date (立春 1990 at 10:14 Beijing)', () => {
    expect(four(birth('1990-02-04', '10:00', { place: BJ }))).toMatch(/^己巳 丁丑/)
    expect(four(birth('1990-02-04', '10:30', { place: BJ }))).toMatch(/^庚午 戊寅/)
  })

  it('compares the real instant, so the same wall time differs by city', () => {
    // 10:30 in London is 18:30 in Beijing, after the term. 20:00 on the 3rd in New York is 09:00 on the 4th, before it.
    expect(four(birth('1990-02-04', '03:00', { place: { zone: 'Europe/London', lon: -0.13 } }))).toMatch(/^庚午/)
    expect(four(birth('1990-02-03', '20:00', { place: { zone: 'America/New_York', lon: -74 } }))).toMatch(/^己巳/)
    expect(four(birth('1990-02-03', '22:00', { place: { zone: 'America/New_York', lon: -74 } }))).toMatch(/^庚午/)
  })

  it('is not lunar new year (1990 lunar new year was 27 January)', () => {
    expect(s(computeChart(birth('1990-01-30', '12:00', { place: BJ })).pillars.year)).toBe('己巳')
  })
})

describe('unknown birth time', () => {
  it('leaves the hour pillar out and says so', () => {
    const c = computeChart(birth('1988-08-08'))
    expect(c.pillars.hour).toBeNull()
    expect(c.basis).toMatchObject({ timeKnown: false, solarTime: null, shiftMinutes: null, boundary: null })
    expect(ELEMENTS.reduce((t, e) => t + c.elements[e], 0)).toBe(100)
  })

  it('flags a month change inside the birth date, and stays quiet on ordinary days', () => {
    expect(computeChart(birth('1990-02-04')).basis.boundary).toEqual({ term: '立春', at: '10:14' })
    expect(computeChart(birth('1990-02-10')).basis.boundary).toBeNull()
    expect(computeChart(birth('1990-02-04', '12:00')).basis.boundary).toBeNull()
  })
})

describe('leap years and impossible dates', () => {
  it('reads 29 February as its own day', () => {
    expect(four(birth('2000-02-29', '12:00', { place: BJ }))).toBe('庚辰 戊寅 丁巳 丙午')
    expect(s(dayPillar('2000-02-28'))).toBe('丙辰')
    expect(s(dayPillar('2000-03-01'))).toBe('戊午')
    expect(s(computeChart(birth('1988-02-29')).pillars.year)).toBe('戊辰')
  })

  it('rejects dates that do not exist', () => {
    for (const d of ['2001-02-29', '1900-02-29', '1990-13-01', '1990-04-31', '1899-12-31', 'x'])
      expect(() => computeChart(birth(d))).toThrow()
    expect(() => computeChart(birth('1990-01-01', '24:00'))).toThrow()
  })
})

describe('birth clock', () => {
  it('uses historic offsets and daylight saving', () => {
    const at = (y: number, m: number, zone: string) => offsetMinutes(wallToInstant({ y, m, d: 15, h: 12, mi: 0 }, zone), zone)
    expect(at(1975, 6, 'Asia/Kuala_Lumpur')).toBe(450)
    expect(at(1990, 6, 'Asia/Kuala_Lumpur')).toBe(480)
    expect(at(1988, 7, 'Asia/Shanghai')).toBe(540)
    expect(at(1988, 1, 'Asia/Shanghai')).toBe(480)
  })

  it('matches the published equation of time', () => {
    expect(equationOfTime(Date.UTC(2024, 10, 3, 12))).toBeCloseTo(16.4, 0)
    expect(equationOfTime(Date.UTC(2024, 1, 11, 12))).toBeCloseTo(-14.2, 0)
  })

  it('moves the hour pillar to true solar time', () => {
    // Kuala Lumpur sits 73 minutes west of its clock, so 13:30 is still 午.
    const c = computeChart(birth('1990-06-15', '13:30', { place: KL }))
    expect(c.basis.solarTime).toBe('12:16')
    expect(c.pillars.hour?.branch).toBe('午')
  })

  it('changes the day at midnight, with the late 子 hour stem from the next day', () => {
    const late = computeChart(birth('2000-02-29', '23:45', { place: BJ })).pillars
    const early = computeChart(birth('2000-03-01', '00:45', { place: BJ })).pillars
    expect([s(late.day), s(late.hour)]).toEqual(['丁巳', '壬子'])
    expect([s(early.day), s(early.hour)]).toEqual(['戊午', '壬子'])
  })
})

describe('2027 丁未', () => {
  it('opens on 4 February, with January still in 丙午', () => {
    expect(s(YEAR_2027)).toBe('丁未')
    expect(MONTHS_2027.map((m) => s(m.pillar)).join(' ')).toBe('辛丑 壬寅 癸卯 甲辰 乙巳 丙午 丁未 戊申 己酉 庚戌 辛亥 壬子')
    expect(s(MONTHS_2027[0].yearPillar)).toBe('丙午')
    expect(MONTHS_2027.slice(1).every((m) => s(m.yearPillar) === '丁未')).toBe(true)
    expect(new Date(MONTHS_2027[1].start).toISOString().slice(0, 16)).toBe('2027-02-04T01:46')
  })

  it('names the year stem by its true ten god for every Day Master', () => {
    const gods = [...'甲乙丙丁戊己庚辛壬癸'].map((d) => tenGod(d as '甲', '丁'))
    expect(gods).toEqual(['voice', 'talent', 'rival', 'friend', 'support', 'insight', 'position', 'pressure', 'income', 'windfall'])
  })

  it('finds the clash, combination, trine and harm of the Goat', () => {
    expect(isClash('未', '丑')).toBe(true)
    expect(relationsBetween('未', '午')).toEqual(['combine'])
    expect(relationsBetween('未', '子')).toEqual(['harm'])
    expect(relationsBetween('未', '卯')).toEqual(['half'])
    expect(relationsBetween('未', '亥')).toEqual([])
    expect(relationsBetween('未', '戌')).toEqual(['punish'])
    const p = (x: string) => ({ stem: '甲', branch: x }) as Pillar
    expect(meet({ year: p('亥'), month: p('卯'), day: p('申'), hour: null }, '未').map((m) => m.relation)).toEqual(['trine', 'trine'])
  })

  it('always calls a clash with the day or month branch a pivot, never a peak', () => {
    let seen = 0
    for (let d = 1; d <= 28; d++) {
      for (const m of readMonths(computeChart(birth(`1991-07-${String(d).padStart(2, '0')}`)))) {
        const hit = m.meets.some((x) => x.relation === 'clash' && x.palace !== 'year' && x.palace !== 'hour')
        expect(m.tide === 'pivot').toBe(hit)
        seen += hit ? 1 : 0
        expect(m.goodDays.every((x) => !m.careDays.includes(x))).toBe(true)
      }
    }
    expect(seen).toBeGreaterThan(28)
  })

  it('is deterministic and stays in range', () => {
    const b = birth('1987-11-23', '06:20', { place: KL, gender: 'f' })
    expect(readMonths(computeChart(b))).toEqual(readMonths(computeChart(b)))
    const y = readYear(computeChart(b))
    for (const v of [y.score, ...Object.values(y.areas).map((a) => a.score)]) {
      expect(v).toBeGreaterThanOrEqual(8)
      expect(v).toBeLessThanOrEqual(94)
    }
    expect(computeChart(b).decade).toMatchObject({ from: expect.any(Number) })
  })
})

describe('days and pairs', () => {
  it('never says push on a day that clashes your own day branch', () => {
    const c = computeChart(birth('1990-02-05', '12:00', { place: KL }))
    for (const m of readMonths(c)) for (const d of m.careDays) expect(readDay(c, d).mode).not.toBe('push')
  })

  it('offers two waking-hour windows', () => {
    const h = bestHours(computeChart(birth('1990-02-05')), '2027-03-01')
    expect(h).toHaveLength(2)
    expect(h.every((x) => x.from >= 7 && x.to <= 21)).toBe(true)
  })

  it('reads a pair the same way round for bond, months and score', () => {
    const a = computeChart(birth('1990-02-05'))
    const b = computeChart(birth('1992-09-17'))
    const [x, y] = [readPair(a, b), readPair(b, a)]
    expect(x.score).toBe(y.score)
    expect(x.together).toEqual(y.together)
    expect(x.theyBringYou).toBe(y.youBringThem)
  })
})
