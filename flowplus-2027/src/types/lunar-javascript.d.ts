declare module 'lunar-javascript' {
  export interface Solar {
    toYmdHms(): string
    getLunar(): Lunar
  }
  export interface EightChar {
    setSect(sect: 1 | 2): void
    getDay(): string
    getTime(): string
    getYun(gender: 0 | 1): { getDaYun(): { getStartYear(): number; getEndYear(): number; getGanZhi(): string }[] }
  }
  export interface Lunar {
    getYearInGanZhiExact(): string
    getMonthInGanZhiExact(): string
    getDayInGanZhi(): string
    getEightChar(): EightChar
    getJieQiTable(): Record<string, Solar>
  }
  export const Solar: {
    fromYmdHms(y: number, m: number, d: number, h: number, mi: number, s: number): Solar
  }
}
