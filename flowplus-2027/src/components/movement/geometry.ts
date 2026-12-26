/** Smooth line through the monthly scores that never overshoots a real value (monotone cubic). */
export function sampler(values: readonly number[]): (x: number) => number {
  const n = values.length
  const d = values.slice(1).map((v, i) => v - values[i])
  const m = values.map((_, i) => {
    if (i === 0) return d[0]
    if (i === n - 1) return d[n - 2]
    return d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])
  })
  return (x) => {
    // Past either end the line eases out flat, so it can run to the edge of the screen.
    if (x <= 0) return values[0] - m[0] * 0.5 * (1 - Math.exp(x * 2))
    if (x >= n - 1) return values[n - 1] + m[n - 1] * 0.5 * (1 - Math.exp((n - 1 - x) * 2))
    const i = Math.floor(x)
    const t = x - i
    const t2 = t * t
    const t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * values[i] + (t3 - 2 * t2 + t) * m[i] + (-2 * t3 + 3 * t2) * values[i + 1] + (t3 - t2) * m[i + 1]
  }
}

export interface Box { w: number; h: number; pad: number; top: number; bottom: number }

/** Scores 0 to 100 on the drawing's height. */
export const yOf = (score: number, b: Box) => b.bottom - (score / 100) * (b.bottom - b.top)
export const xOf = (month: number, b: Box) => b.pad + (month * (b.w - 2 * b.pad)) / 11

/** The strands below the line: exact at the top, level at the bottom, folded like cloth between. */
export function strandY(line: number, floor: number, depth: number, x: number, k: number): number {
  const fold = 4 * depth * (1 - depth)
  return line + (floor - line) * Math.pow(depth, 0.82) + fold * (Math.sin(x * 1.15 + k * 0.42) * 4.2 + Math.sin(x * 2.3 - k * 0.27) * 2.4)
}

export function svgPaths(values: readonly number[], b: Box, strands: number, step = 8): string[] {
  const at = sampler(values)
  return [...Array(strands)].map((_, k) => {
    let path = ''
    for (let px = 0; px <= b.w; px += step) {
      const x = ((px - b.pad) / (b.w - 2 * b.pad)) * 11
      path += `${path ? 'L' : 'M'}${px} ${strandY(yOf(at(x), b), b.h, k / strands, x, k).toFixed(1)}`
    }
    return path
  })
}
