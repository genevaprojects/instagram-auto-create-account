'use client'

import Link from 'next/link'
import { useState, type PointerEvent } from 'react'
import { m, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { useUi } from '../providers'
import { useReading } from './context'

export function SharePage() {
  const { t } = useUi()
  const { view } = useReading()
  const S = t.share
  const src = `/api/card?c=${view.shareCode}`
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle')
  const [copied, setCopied] = useState(false)
  const link = () => `${location.origin}/c/${view.shareCode}`

  // The card turns a few degrees toward the pointer, then settles flat.
  const px = useMotionValue(0)
  const py = useMotionValue(0)
  const spring = { stiffness: 160, damping: 18 }
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-9, 9]), spring)
  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [7, -7]), spring)
  const tilt = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return
    const r = e.currentTarget.getBoundingClientRect()
    px.set((e.clientX - r.left) / r.width - 0.5)
    py.set((e.clientY - r.top) / r.height - 0.5)
  }
  const flat = () => { px.set(0); py.set(0) }

  const file = async () => {
    const r = await fetch(src)
    if (!r.ok) throw new Error('card')
    return new File([await r.blob()], 'my-2027-movement.png', { type: 'image/png' })
  }
  const save = (f: File) => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(f)
    a.download = f.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 4000)
  }
  const run = async (share: boolean) => {
    setState('busy')
    try {
      const f = await file()
      const pack = { files: [f], text: `${S.text} ${link()}` }
      if (share && navigator.canShare?.(pack)) await navigator.share(pack)
      else save(f)
      setState('idle')
    } catch (e) {
      // Closing the share sheet is not a failure.
      setState(e instanceof Error && e.name === 'AbortError' ? 'idle' : 'failed')
    }
  }
  const copy = async () => {
    await navigator.clipboard.writeText(link())
    setCopied(true)
    setTimeout(() => setCopied(false), 2200)
  }

  return (
    <main id="main" className="wrap pt-3 lg:pt-8">
      <div className="grid gap-8 lg:grid-cols-2 lg:items-center lg:gap-20">
        <div onPointerMove={tilt} onPointerLeave={flat} className="order-2 mx-auto w-full max-w-[13.5rem] [perspective:1100px] sm:max-w-[20rem] lg:order-1 lg:max-w-[23rem]">
          <m.div initial={{ y: 46, rotate: -3, opacity: 0 }} animate={{ y: 0, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 130, damping: 18 }}
            style={{ rotateX, rotateY }} className="overflow-hidden rounded-[1.75rem] bg-tone shadow-[0_40px_80px_-40px_rgb(0_0_0/0.45)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} width={1080} height={1920} alt={S.alt(view.headline.name)} className="aspect-[9/16] h-auto w-full" />
          </m.div>
        </div>
        <div className="contents lg:order-2 lg:block">
          <div className="order-1">
            <h1 className="title">{S.title}</h1>
            <p className="mt-2 max-w-[46ch] text-soft lg:mt-4 lg:text-lg">{S.body}</p>
          </div>
          <div className="order-3 grid gap-2 sm:mx-auto sm:w-80 lg:mx-0 lg:mt-8">
            <button type="button" disabled={state === 'busy'} onClick={() => run(true)} className="btn btn-ink">{state === 'busy' ? S.preparing : S.sharing}</button>
            <button type="button" disabled={state === 'busy'} onClick={() => run(false)} className="btn btn-tone">{S.download}</button>
            <button type="button" onClick={copy} className="btn btn-tone"><span aria-live="polite">{copied ? S.copied : S.copy}</span></button>
            {state === 'failed' && <p role="alert" className="text-sm font-medium text-accent-text">{S.failed}</p>}
          </div>
        </div>
      </div>
      <section className="mt-16 border-t border-hair pt-6 lg:mt-24">
        <h2 className="subtitle">{S.together}</h2>
        <p className="mt-1 text-soft">{S.togetherBody}</p>
        <Link href={`/reading/${view.id}/together`} className="link mt-2">{S.togetherCta}</Link>
      </section>
    </main>
  )
}
