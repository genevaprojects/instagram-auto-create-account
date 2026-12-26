'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import type { Peek } from '@/lib/reading/peek'
import { BirthFields, draftDate, EMPTY, toBody, type BirthDraft } from './BirthFields'
import { MovementLine } from './movement/MovementLine'
import { useUi } from './providers'
import { travel } from './travel'

/** Shape of the resting line before anybody has typed. Not a reading. */
const IDLE = [47, 50, 55, 58, 54, 48, 44, 48, 56, 61, 57, 52]

type Live = Peek & { id: string; key: string }

export function Landing({ badDate, savedId }: { badDate: boolean; savedId: string | null }) {
  const { lang, t } = useUi()
  const L = t.landing
  const router = useRouter()
  const [draft, setDraft] = useState<BirthDraft>(EMPTY)
  const [live, setLive] = useState<Live | null>(null)
  const [error, setError] = useState<'date' | 'time' | 'server' | null>(badDate ? 'date' : null)
  const [busy, setBusy] = useState(false)
  const body = toBody(draft)
  const key = body.date ? JSON.stringify({ ...body, lang }) : ''
  const latest = useRef(key)
  latest.current = key

  const ask = async (k: string): Promise<Live | null> => {
    const res = await fetch('/api/chart', { method: 'POST', headers: { 'content-type': 'application/json' }, body: k })
    return res.ok ? { ...((await res.json()) as Omit<Live, 'key'>), key: k } : null
  }

  // Draw the line as soon as the date is complete, before the button is pressed.
  useEffect(() => {
    if (!key) return setLive(null)
    const wait = setTimeout(async () => {
      const got = await ask(key).catch(() => null)
      if (got && latest.current === key) {
        setLive(got)
        router.prefetch(`/reading/${got.id}`)
      }
    }, 220)
    return () => clearTimeout(wait)
  }, [key, router])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!draftDate(draft)) return setError('date')
    setError(null)
    setBusy(true)
    const got = live?.key === key ? live : await ask(key).catch(() => null)
    if (!got) {
      setBusy(false)
      return setError('server')
    }
    travel(() => router.push(`/reading/${got.id}`))
  }

  const change = (d: BirthDraft) => {
    setDraft(d)
    if (error && (error !== 'date' || draftDate(d))) setError(null)
    // A finished but impossible date is worth saying straight away.
    if (d.year.length === 4 && d.month && d.day && !draftDate(d)) setError('date')
  }

  return (
    <div className="wrap grid lg:grid-cols-[1.25fr_1fr] lg:items-start lg:gap-x-16 lg:pt-6">
      <div>
        <h1 className="display whitespace-pre-line rise text-[clamp(2.125rem,9.4vw,3.25rem)] lg:text-[clamp(3.5rem,5.1vw,5.25rem)]">{L.title}</h1>
        <p className="rise mt-6 max-w-[36ch] text-xl text-soft max-lg:hidden" style={{ '--i': 1 } as React.CSSProperties}>{L.sub}</p>
      </div>

      <div className="mx-[calc(50%-50vw)] mt-1 lg:order-3 lg:col-span-2 lg:mt-0">
        <div className="flex flex-col-reverse lg:flex-col">
          <div className="wrap flex h-11 items-center justify-between gap-6 lg:h-16 lg:items-end">
            <AnimatePresence mode="wait" initial={false}>
              <m.p key={live?.name ?? 'idle'} aria-live="polite" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}
                className={live ? 'subtitle text-[1.375rem] lg:text-3xl' : 'text-sm leading-snug text-soft lg:text-[0.9375rem]'}>
                {live ? live.name : L.lineIdle}
              </m.p>
            </AnimatePresence>
            <div aria-hidden className="flex shrink-0 gap-2 font-ganzhi text-[1.0625rem] leading-[1.1] lg:gap-3 lg:text-2xl">
              <AnimatePresence>
                {live?.glyphs.map((g, i) => g && (
                  <m.span key={i + g} initial={{ opacity: 0, scale: 1.35 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ delay: i * 0.08, type: 'spring', stiffness: 260, damping: 24 }} className="grid text-center">
                    <span>{g[0]}</span><span>{g[1]}</span>
                  </m.span>
                ))}
              </AnimatePresence>
            </div>
          </div>
          <MovementLine
            scores={live?.scores ?? IDLE} idle={!live} height="h-[124px] lg:h-[210px]" bare ticks={t.months} delay={350} name="movement"
            label={live ? L.lineLive(t.monthsLong[live.best - 1]) : L.lineIdle}
          />
        </div>
      </div>

      <form id="start" action="/api/chart" method="post" noValidate onSubmit={submit} className="panel rise relative z-10 mt-1 scroll-mt-6 p-4 sm:p-6 lg:mt-0" style={{ '--i': 2 } as React.CSSProperties}>
        <BirthFields value={draft} onChange={change} error={error === 'server' ? null : error} />
        <button type="submit" aria-busy={busy} className="btn btn-ink mt-5 w-full">{busy ? L.submitting : L.submit}</button>
        {error === 'server' && <p role="alert" className="mt-3 text-sm font-medium text-accent-text">{L.errors.server}</p>}
        {savedId && <a href={`/reading/${savedId}`} className="btn mt-2 w-full bg-tone-2">{L.savedTitle}</a>}
        <p className="mt-3 text-sm leading-snug text-soft">{L.privacy}</p>
      </form>
    </div>
  )
}
