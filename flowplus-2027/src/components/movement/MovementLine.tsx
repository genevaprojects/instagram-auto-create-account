'use client'

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { sampler, strandY, svgPaths, xOf, yOf, type Box } from './geometry'

interface Props {
  scores: readonly number[]
  /** A second person's scores. The strands then run between the two lines. */
  second?: readonly number[]
  /** Quiet ink only, before there is a real chart behind the line. */
  idle?: boolean
  /** Tailwind height classes, so the size can follow the screen. */
  height: string
  /** Hide the month letters on phones. */
  bare?: boolean
  selected?: number
  onSelect?: (index: number) => void
  label: string
  valueText?: (index: number) => string
  ticks: readonly string[]
  /** Draw from January to December on first sight. */
  reveal?: boolean
  delay?: number
  name?: string
}

const ease = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 4)
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * The app's signature: a landscape of fine strands under one line, drawn from the
 * twelve scores. It animates when the data, the selection or the pointer changes,
 * then stops. The top line is always exact; only the folds beneath it bend.
 */
export function MovementLine(p: Props) {
  const { scores, second, idle = false, height, selected, onSelect, label, valueText, ticks, reveal = true, delay = 0, name, bare = false } = p
  const host = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [painted, setPainted] = useState(false)
  const want = useRef({ scores, second, idle, selected })
  const kick = useRef<() => void>(() => {})
  want.current = { scores, second, idle, selected }

  useEffect(() => {
    const el = canvas.current
    const box = host.current
    const g = el?.getContext('2d')
    if (!el || !box || !g) return
    const still = reduced()
    const carried = (window as { fpCarry?: boolean }).fpCarry === true

    let from = [...scores]
    let now = [...scores]
    let to = [...scores]
    let two = second ? [...second] : null
    let morphAt = -1e9
    let revealAt = reveal && !still && !carried ? -1 : -1e9
    let accent = idle ? 0 : 1
    let sel = selected ?? -1
    let selOn = selected === undefined ? 0 : 1
    let bend = 0
    let bendWant = 0
    let px = 0
    let raf = 0
    let last = 0
    let seen = false
    let ink = ''
    let hot = ''
    let b: Box = { w: 0, h: 0, pad: 0, top: 0, bottom: 0 }

    const colours = () => {
      const s = getComputedStyle(document.documentElement)
      ink = s.getPropertyValue('--ink').trim()
      hot = s.getPropertyValue('--accent').trim()
    }
    const size = () => {
      const w = box.clientWidth
      const h = box.clientHeight
      const dpr = Math.min(devicePixelRatio || 1, 2)
      el.width = Math.round(w * dpr)
      el.height = Math.round(h * dpr)
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      b = { w, h, pad: Math.max(20, w * 0.055), top: 10, bottom: h * 0.8 }
    }

    const frame = (t: number) => {
      raf = 0
      const dt = Math.min(48, t - (last || t))
      last = t
      const k = still ? 1 : 1 - Math.exp(-dt / 110)
      let busy = false

      const w = want.current
      if (w.scores.some((v, i) => v !== to[i])) {
        from = [...now]
        to = [...w.scores]
        morphAt = still ? -1e9 : t
      }
      now = to.map((v, i) => from[i] + (v - from[i]) * ease((t - morphAt - i * 42) / 950))
      if (t - morphAt < 1500) busy = true
      two = w.second ? [...w.second] : null

      const slide = (v: number, target: number) => {
        const next = v + (target - v) * k
        if (Math.abs(target - next) < 0.002) return target
        busy = true
        return next
      }
      accent = slide(accent, w.idle ? 0 : 1)
      if (w.selected !== undefined) sel = sel < 0 ? w.selected : slide(sel, w.selected)
      selOn = slide(selOn, w.selected === undefined ? 0 : 1)
      bend = slide(bend, bendWant)

      if (revealAt === -1 && seen) revealAt = t + delay
      const shown = revealAt === -1 ? 0 : still ? 1 : ease((t - revealAt) / 1900)
      if (shown < 1 && seen) busy = true

      paint(shown)
      if (busy) raf = requestAnimationFrame(frame)
      else last = 0
    }

    const paint = (shown: number) => {
      g.clearRect(0, 0, b.w, b.h)
      if (shown <= 0) return
      g.save()
      if (shown < 1) {
        g.beginPath()
        g.rect(0, 0, b.w * shown, b.h)
        g.clip()
      }
      const a = sampler(now)
      const z = two && sampler(two)
      const strands = b.w < 560 ? 26 : 38
      const step = b.w < 560 ? 5 : 7
      const n = Math.ceil(b.w / step)
      const xs = new Float64Array(n + 1)
      const top = new Float64Array(n + 1)
      const low = new Float64Array(n + 1)
      const push = new Float64Array(n + 1)
      for (let i = 0; i <= n; i++) {
        const x = ((i * step - b.pad) / (b.w - 2 * b.pad)) * 11
        xs[i] = x
        top[i] = yOf(a(x), b)
        low[i] = z ? yOf(z(x), b) : b.h
        push[i] = bend * 15 * Math.exp(-Math.pow((i * step - px) / 64, 2))
      }

      // One colour ramp for every strand: ink, warming to the accent around the chosen month.
      const warm = g.createLinearGradient(0, 0, b.w, 0)
      const at = xOf(Math.max(0, sel), b) / b.w
      const spread = Math.max(0.1, 90 / b.w)
      warm.addColorStop(0, ink)
      if (selOn > 0.01) {
        warm.addColorStop(Math.max(0, at - spread), ink)
        warm.addColorStop(Math.min(1, Math.max(0, at)), selOn > 0.5 ? hot : ink)
        warm.addColorStop(Math.min(1, at + spread), ink)
      }
      warm.addColorStop(1, ink)

      g.lineJoin = 'round'
      g.strokeStyle = warm
      g.lineWidth = 0.75
      for (let k = strands - 1; k > 0; k--) {
        const d = k / strands
        g.globalAlpha = z ? 0.2 : 0.07 + 0.36 * Math.pow(1 - d, 1.5)
        g.beginPath()
        for (let i = 0; i <= n; i++) {
          const y = z
            ? top[i] + (low[i] - top[i]) * d + push[i] * 0.6 * 4 * d * (1 - d)
            : strandY(top[i], low[i], d, xs[i], k) + push[i] * 4 * d * (1 - d)
          if (i) g.lineTo(i * step, y)
          else g.moveTo(0, y)
        }
        g.stroke()
      }

      const trace = (ys: Float64Array) => {
        g.beginPath()
        for (let i = 0; i <= n; i++) if (i) g.lineTo(i * step, ys[i])
        else g.moveTo(0, ys[i])
        g.stroke()
      }
      g.lineWidth = 2
      if (z) {
        g.strokeStyle = ink
        g.globalAlpha = 1
        trace(low)
      }
      g.strokeStyle = ink
      g.globalAlpha = 0.65 * (1 - accent)
      if (accent < 1) trace(top)
      g.strokeStyle = hot
      g.globalAlpha = accent
      trace(top)

      if (selOn > 0.01 && sel >= 0) {
        const x = xOf(sel, b)
        const y = yOf(a(sel), b)
        g.globalAlpha = 0.5 * selOn
        g.lineWidth = 1
        g.beginPath()
        g.moveTo(x, y + 8)
        g.lineTo(x, b.h)
        g.stroke()
        g.globalAlpha = selOn
        g.fillStyle = hot
        g.beginPath()
        g.arc(x, y, 6.5, 0, 7)
        g.fill()
        g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--paper')
        g.beginPath()
        g.arc(x, y, 2.5, 0, 7)
        g.fill()
        if (z) {
          g.fillStyle = ink
          g.beginPath()
          g.arc(x, yOf(z(sel), b), 5, 0, 7)
          g.fill()
        }
      }
      g.restore()
      g.globalAlpha = 1
    }

    const run = () => {
      if (!raf) raf = requestAnimationFrame(frame)
    }
    kick.current = run

    const move = (e: globalThis.PointerEvent) => {
      if (e.pointerType === 'touch' && !onSelect) return
      px = e.clientX - box.getBoundingClientRect().left
      bendWant = 1
      run()
    }
    const leave = () => {
      bendWant = 0
      run()
    }

    colours()
    size()
    setPainted(true)
    const watch = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !seen) {
        seen = true
        run()
      }
    }, { threshold: 0.2 })
    watch.observe(box)
    const resize = new ResizeObserver(() => {
      if (box.clientWidth !== b.w || box.clientHeight !== b.h) {
        size()
        run()
      }
    })
    resize.observe(box)
    const theme = new MutationObserver(() => {
      colours()
      run()
    })
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    if (!still) {
      box.addEventListener('pointermove', move)
      box.addEventListener('pointerleave', leave)
      box.addEventListener('pointerup', leave)
      box.addEventListener('pointercancel', leave)
    }
    run()
    return () => {
      cancelAnimationFrame(raf)
      watch.disconnect()
      resize.disconnect()
      theme.disconnect()
      box.removeEventListener('pointermove', move)
      box.removeEventListener('pointerleave', leave)
      box.removeEventListener('pointerup', leave)
      box.removeEventListener('pointercancel', leave)
    }
    // The loop reads later changes through `want`; it is set up once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => kick.current(), [scores, second, idle, selected])

  const pick = useCallback((clientX: number) => {
    const r = host.current!.getBoundingClientRect()
    const pad = Math.max(20, r.width * 0.055)
    onSelect?.(Math.min(11, Math.max(0, Math.round(((clientX - r.left - pad) / (r.width - 2 * pad)) * 11))))
  }, [onSelect])

  const onPointer = (e: PointerEvent) => {
    if (e.type === 'pointerdown' || e.buttons === 1) pick(e.clientX)
  }
  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, Home: -12, End: 12 }[e.key]
    if (!step || selected === undefined) return
    e.preventDefault()
    onSelect?.(Math.min(11, Math.max(0, selected + step)))
  }
  const slider = onSelect && selected !== undefined
    ? {
        role: 'slider', tabIndex: 0, 'aria-valuemin': 1, 'aria-valuemax': 12, 'aria-valuenow': selected + 1,
        'aria-valuetext': valueText?.(selected), onKeyDown: onKey, onPointerDown: onPointer, onPointerMove: onPointer,
      }
    : { role: 'img' }

  const flat: Box = { w: 1200, h: 260, pad: 66, top: 12, bottom: 208 }
  return (
    <div>
      <div
        ref={host} {...slider} aria-label={label}
        className={`relative w-full select-none ${height} ${onSelect ? 'cursor-ew-resize touch-pan-y' : ''}`}
        style={{ viewTransitionName: name }}
      >
        {!painted && (
          <svg aria-hidden viewBox="0 0 1200 260" preserveAspectRatio="none" className="absolute inset-0 h-full w-full text-ink">
            {svgPaths(scores, flat, 14, 20).map((d, i) => (
              <path key={i} d={d} fill="none" stroke={i || idle ? 'currentColor' : 'var(--accent)'} strokeOpacity={i ? 0.24 - i * 0.012 : 1} strokeWidth={i ? 0.75 : 2} vectorEffect="non-scaling-stroke" />
            ))}
          </svg>
        )}
        <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />
      </div>
      <div aria-hidden className={`relative h-8 text-tiny text-soft ${bare ? 'max-lg:hidden' : ''}`}>
        {ticks.map((t, i) => (
          <span
            key={i}
            className={`absolute top-1.5 -translate-x-1/2 transition-colors duration-300 ${selected === i ? 'font-semibold text-accent-text' : ''}`}
            style={{ left: `calc(max(20px, 5.5%) + (100% - 2 * max(20px, 5.5%)) * ${i / 11})` }}
          >
            <span className="sm:hidden">{/^\d/.test(t) ? parseInt(t) : t[0]}</span>
            <span className="hidden sm:inline">{t}</span>
          </span>
        ))}
      </div>
    </div>
  )
}
