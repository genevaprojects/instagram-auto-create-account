'use client'

import { useRef, useState } from 'react'
import { AnimatePresence, m, type PanInfo } from 'framer-motion'
import type { MonthView } from '@/lib/reading/view'
import { LockIcon, NextIcon, PrevIcon } from '../icons'
import { MovementLine } from '../movement/MovementLine'
import { useUi } from '../providers'
import { Swap, useReading } from './context'
import { Paywall } from './Paywall'

/** "2027-01-05" as "5 Jan" or "1月5日", without shifting through a time zone. */
export function shortDate(iso: string, lang: 'en' | 'zh', weekday = false) {
  return new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en-GB', {
    day: 'numeric', month: lang === 'zh' ? 'long' : 'short', timeZone: 'UTC', ...(weekday ? { weekday: 'short' } : {}),
  }).format(new Date(`${iso}T12:00:00Z`))
}

export function MonthsPage() {
  const { t } = useUi()
  const { view, month, setMonth } = useReading()
  const M = t.monthsPage
  const [way, setWay] = useState(1)
  const go = (i: number) => {
    const to = Math.min(11, Math.max(0, i))
    if (to === month) return
    setWay(to > month ? 1 : -1)
    setMonth(to)
  }
  const now = view.months[month]
  const swipe = (_: unknown, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 70 || Math.abs(info.velocity.x) > 450) go(month + (info.offset.x < 0 ? 1 : -1))
  }

  return (
    <main id="main">
      <div className="wrap flex items-end justify-between pt-3 lg:pt-8">
        <h1 className="title">{M.title}</h1>
        <div className="-mr-2 flex gap-1">
          <button type="button" onClick={() => go(month - 1)} disabled={month === 0} aria-label={M.prev} className="icon-btn disabled:opacity-30"><PrevIcon /></button>
          <button type="button" onClick={() => go(month + 1)} disabled={month === 11} aria-label={M.next} className="icon-btn disabled:opacity-30"><NextIcon /></button>
        </div>
      </div>
      <div className="mt-2">
        <MovementLine
          scores={view.months.map((x) => x.score)} height="h-[140px] lg:h-[160px]" ticks={t.months} selected={month} onSelect={go} reveal={false} name="movement"
          label={t.reading.chartLabel} valueText={(k) => `${t.monthsLong[k]}, ${view.months[k].score}, ${view.months[k].tideLabel}`}
        />
      </div>

      <div className="wrap mt-4 grid gap-10 lg:mt-8 lg:grid-cols-[17rem_1fr] lg:gap-16">
        <MonthList current={month} go={go} />
        <div className="min-w-0 overflow-x-clip">
          <AnimatePresence mode="wait" initial={false} custom={way}>
            <m.article
              key={month} custom={way} drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.18} dragDirectionLock onDragEnd={swipe}
              variants={{ in: (d: number) => ({ opacity: 0, x: d * 46 }), on: { opacity: 1, x: 0 }, out: (d: number) => ({ opacity: 0, x: d * -46 }) }}
              initial="in" animate="on" exit="out" transition={{ type: 'spring', stiffness: 420, damping: 38, opacity: { duration: 0.16 } }}
              className="touch-pan-y" aria-live="polite"
            >
              <Month now={now} />
            </m.article>
          </AnimatePresence>
        </div>
      </div>

      <KeyDates go={(i) => { go(i); scrollTo({ top: 0, behavior: 'smooth' }) }} />
      {view.access === 'free' && <div className="wrap mt-14"><Paywall /></div>}
    </main>
  )
}

function MonthList({ current, go }: { current: number; go: (i: number) => void }) {
  const { t } = useUi()
  const { view } = useReading()
  const strip = useRef<HTMLUListElement>(null)
  return (
    <ul ref={strip} className="hidden lg:grid lg:self-start">
      {view.months.map((x, i) => (
        <li key={x.month} className="border-b border-hair">
          <button type="button" onClick={() => go(i)} aria-current={i === current || undefined}
            className={`relative flex min-h-12 w-full items-center justify-between px-3 text-left transition-colors ${i === current ? 'text-ink' : 'text-soft hover:text-ink'}`}>
            {i === current && <m.span layoutId="month" aria-hidden className="absolute inset-0 -z-10 rounded-xl bg-tone" />}
            <span className={i === current ? 'font-semibold' : ''}>{t.monthsLong[i]}</span>
            <span className="flex items-center gap-2 text-sm">{x.tideLabel}{!x.detail && <LockIcon />}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function Month({ now }: { now: MonthView }) {
  const { lang, t } = useUi()
  const M = t.monthsPage
  const d = now.detail
  const day = (x: string) => shortDate(x, lang)
  return (
    <>
      <header className="flex items-start justify-between gap-6">
        <div>
          <p className="text-soft">{t.monthsLong[now.month - 1]}{t.comma}{day(now.from)} - {day(now.to)}</p>
          <h2 className="title mt-1">{now.title ? <Swap>{now.title}</Swap> : now.tideLabel}</h2>
        </div>
        <p className="shrink-0 text-right">
          <span className="block font-serif text-[2.75rem] leading-none">{now.score}</span>
          <span className="text-tiny text-soft">{t.reading.momentum}</span>
        </p>
      </header>
      <p className="mt-4 max-w-[58ch] text-[1.0625rem]">
        <span className="font-semibold text-accent-text">{now.tideLabel}{t.stop}</span> {now.line} {d && <Swap>{d.body}</Swap>}
      </p>
      {d ? (
        <>
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            <section className="panel p-5 sm:p-6">
              <h3 className="font-sans! text-[0.9375rem] font-semibold!">{M.launch}</h3>
              <p className="mt-1.5"><Swap>{d.launch}</Swap></p>
            </section>
            <section className="panel p-5 sm:p-6">
              <h3 className="font-sans! text-[0.9375rem] font-semibold!">{M.avoid}</h3>
              <p className="mt-1.5"><Swap>{d.avoid}</Swap></p>
            </section>
          </div>
          <dl className="mt-6 grid gap-5 md:grid-cols-2">
            {([[M.good, d.goodDays], [M.care, d.careDays]] as const).map(([name, days], i) => days.length > 0 && (
              <div key={name}>
                <dt className="text-[0.9375rem] font-semibold">{name}</dt>
                <dd className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                  {days.map((x) => <span key={x} className={`border-b-2 pb-0.5 whitespace-nowrap ${i ? 'border-hair text-soft' : 'border-accent'}`}>{shortDate(x, lang, true)}</span>)}
                </dd>
              </div>
            ))}
          </dl>
          <section className="mt-6 border-t border-hair pt-4 text-[0.9375rem] text-soft">
            <h3 className="sr-only">{M.chart}</h3>
            {d.chart.map((x) => <p key={x} className="mb-1.5 max-w-[62ch] text-ink">{x}</p>)}
            <p>{d.fact}</p>
          </section>
        </>
      ) : (
        <a href="#blueprint" className="panel mt-6 flex min-h-24 items-center gap-4 p-5 transition-colors hover:bg-tone-2 sm:p-6">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-paper text-accent-text"><LockIcon /></span>
          <span><span className="block font-semibold">{M.locked}</span><span className="text-[0.9375rem] text-soft">{M.lockedBody}</span></span>
        </a>
      )}
    </>
  )
}

function KeyDates({ go }: { go: (i: number) => void }) {
  const { lang, t } = useUi()
  const { view } = useReading()
  const M = t.monthsPage
  if (!view.keyDates) return null
  return (
    <section className="wrap mt-16 lg:mt-24">
      <h2 className="title">{M.dates}</h2>
      <p className="mt-2 text-soft">{M.datesIntro}</p>
      <ol className="mt-6">
        {view.keyDates.map((k) => (
          <li key={k.kind + k.from} className="border-t border-hair">
            <button type="button" onClick={() => go(k.month - 1)} className="grid min-h-16 w-full gap-x-8 gap-y-1 rounded-lg py-4 text-left transition-colors hover:bg-tone md:grid-cols-[13rem_10rem_1fr] md:items-baseline md:px-3">
              <span className="font-serif text-[1.375rem] leading-tight">{shortDate(k.from, lang)} - {shortDate(k.to, lang)}</span>
              <span className={`font-semibold ${k.kind === 'open' ? 'text-accent-text' : ''}`}>{M.kinds[k.kind]}</span>
              <span className="text-soft">{M.kindLines[k.kind]}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}
