'use client'

import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import type { TodayView } from '@/lib/reading/view'
import { useUi } from '../providers'
import { useReading } from './context'
import { Paywall } from './Paywall'

interface Data { general: { date: string; stem: string; branch: string; elements: [string, string] }; today: TodayView | null }
type Level = 0 | 1 | 2

const localDate = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const STORE = 'fp-checkins'
const readStore = (): Record<string, Level> => {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? '{}') as Record<string, Level>
  } catch {
    return {}
  }
}

export function TodayPage() {
  const { lang, t } = useUi()
  const { view } = useReading()
  const T = t.today
  const [data, setData] = useState<Data | null>(null)
  const [failed, setFailed] = useState(false)
  const load = useCallback(async () => {
    setFailed(false)
    try {
      const r = await fetch(`/api/today?id=${view.id}&date=${localDate()}`)
      if (!r.ok) throw new Error('today')
      setData((await r.json()) as Data)
    } catch {
      setFailed(true)
    }
  }, [view.id])
  useEffect(() => { void load() }, [load, lang, view.access])
  // Left open overnight, the page moves to the new day when it is looked at again.
  useEffect(() => {
    const look = () => { if (!document.hidden && data && data.general.date !== localDate()) void load() }
    document.addEventListener('visibilitychange', look)
    return () => document.removeEventListener('visibilitychange', look)
  }, [data, load])

  const g = data?.general
  const full = (iso: string) => new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`))
  return (
    <main id="main" className="wrap min-h-[70svh] pt-3 lg:pt-8">
      <header className="flex items-start justify-between gap-6">
        <div>
          <h1 className="font-sans! text-[0.9375rem] font-medium! text-soft">{T.title}</h1>
          <p className="subtitle mt-1 min-h-8">{g ? full(g.date) : ''}</p>
          <p className="min-h-6 text-soft">{g ? T.dayOf(g.stem + g.branch, ...g.elements) : failed ? '' : T.loading}</p>
        </div>
        {g && <p aria-hidden lang="zh" className="stamp grid font-ganzhi text-[2.5rem] leading-[1.1]"><span>{g.stem}</span><span>{g.branch}</span></p>}
      </header>
      {failed && (
        <div role="alert" className="panel mt-8 p-6">
          <p>{T.failed}</p>
          <button type="button" onClick={load} className="btn btn-ink mt-4">{T.retry}</button>
        </div>
      )}
      {data && !data.today && (
        <>
          <section className="mt-12 max-w-[30ch] lg:mt-16">
            <h2 className="title">{T.lockedTitle}</h2>
          </section>
          <p className="mt-3 mb-10 max-w-[52ch] text-[1.0625rem] text-soft">{T.lockedBody}</p>
          <Paywall />
        </>
      )}
      {data?.today && <Pulse key={data.today.date + lang} d={data.today} />}
    </main>
  )
}

const RISE = { push: [0.35, 0.65, 1], hold: [0.6, 0.65, 0.6], reflect: [0.8, 0.5, 0.3] }

function Pulse({ d }: { d: TodayView }) {
  const { lang, t } = useUi()
  const T = t.today
  const [log, setLog] = useState<Record<string, Level>>({})
  useEffect(() => setLog(readStore()), [])
  const level = log[d.date]
  const pick = (v: Level) => {
    const next = Object.fromEntries(Object.entries({ ...log, [d.date]: v }).sort().slice(-30)) as Record<string, Level>
    setLog(next)
    try { localStorage.setItem(STORE, JSON.stringify(next)) } catch { /* Private mode: the reply still shows. */ }
  }
  const past = Object.entries(log).filter(([k]) => k !== d.date).sort().slice(-6)
  const wd = (iso: string) => new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en-GB', { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${iso}T12:00:00Z`))

  return (
    <div className="lg:grid lg:grid-cols-2 lg:gap-20">
      <div>
        <h2 className="mt-8 lg:mt-14">
          <span className="mask"><span className="font-serif text-[clamp(6rem,31vw,11rem)] leading-[0.92] tracking-[-0.03em]">{d.word}</span></span>
        </h2>
        <p className="rise subtitle mt-3 text-accent-text" style={{ '--i': 6 } as React.CSSProperties}>{d.line}</p>

        <fieldset className="mt-9">
          <legend className="font-semibold">{T.ask}</legend>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {T.levels.map((name, i) => (
              <button key={name} type="button" aria-pressed={level === i} onClick={() => pick(i as Level)} className="relative grid min-h-22 place-items-center content-center gap-2 rounded-2xl bg-tone font-medium transition-transform active:scale-[0.97]">
                {level === i && <m.span layoutId="level" aria-hidden className="absolute inset-0 rounded-2xl bg-ink" />}
                <span aria-hidden className={`relative flex h-6 items-end gap-1 ${level === i ? 'text-paper' : 'text-ink'}`}>
                  {[0, 1, 2].map((b) => <i key={b} className={`w-1 rounded-full bg-current ${b > i ? 'opacity-25' : ''}`} style={{ height: 8 + b * 8 }} />)}
                </span>
                <span className={`relative ${level === i ? 'text-paper' : ''}`}>{name}</span>
              </button>
            ))}
          </div>
          <div aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              {level !== undefined && d.mode && (
                <m.p key={level} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0 }} className="overflow-hidden text-[1.0625rem]">
                  <span className="block pt-4">{T.replies[d.mode][level]}</span>
                </m.p>
              )}
            </AnimatePresence>
          </div>
        </fieldset>
      </div>

      <div className="mt-10 lg:mt-20">
        <dl>
          {([[T.doTitle, d.do], [T.avoidTitle, d.avoid], [T.hours, d.hours.map((h) => `${h.from}:00 - ${h.to}:00`).join(lang === 'zh' ? '、' : ', ')]] as const).map(([k, v]) => (
            <div key={k} className="grid grid-cols-[6.5rem_1fr] gap-4 border-t border-hair py-4">
              <dt className="font-semibold">{k}</dt><dd>{v}</dd>
            </div>
          ))}
        </dl>
        {d.chart.length > 0 && <p className="border-t border-hair py-4 text-[0.9375rem] text-soft">{d.chart.join(' ')}</p>}

        <h3 className="mt-6 font-sans! text-base font-semibold!">{T.week}</h3>
        <ol className="mt-3 grid grid-cols-7 gap-1">
          {d.week.map((x, i) => (
            <li key={x.date} className={`grid justify-items-center gap-1.5 rounded-xl py-3 text-tiny ${i === 0 ? 'bg-tone' : ''}`}>
              <span className="text-soft">{wd(x.date)}</span>
              <span aria-hidden className="flex h-8 items-end gap-[3px]">
                {RISE[x.mode].map((h, b) => (
                  <m.i key={b} className={`w-[3px] origin-bottom rounded-full ${x.mode === 'push' ? 'bg-accent' : 'bg-ink'}`} style={{ height: `${h * 100}%`, opacity: x.mode === 'reflect' ? 0.4 : 1 }}
                    initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.3 + i * 0.05 + b * 0.03, type: 'spring', stiffness: 300, damping: 24 }} />
                ))}
              </span>
              <span className="font-medium">{T.modes[x.mode]}</span>
            </li>
          ))}
        </ol>

        {past.length > 0 && (
          <>
            <h3 className="mt-8 font-sans! text-base font-semibold!">{T.checkins}</h3>
            <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[0.9375rem]">
              {past.map(([k, v]) => <li key={k}><span className="text-soft">{wd(k)}</span> {T.levels[v]}</li>)}
            </ul>
            <p className="mt-2 text-sm text-soft">{T.checkinsNote}</p>
          </>
        )}
      </div>
    </div>
  )
}
