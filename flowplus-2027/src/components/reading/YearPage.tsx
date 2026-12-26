'use client'

import Link from 'next/link'
import { useLayoutEffect, useState, type CSSProperties } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import type { Element } from '@/lib/engine/constants'
import { MovementLine } from '../movement/MovementLine'
import { NextIcon } from '../icons'
import { useUi } from '../providers'
import { Swap, useReading } from './context'
import { Paywall } from './Paywall'

const i = (n: number) => ({ '--i': n }) as CSSProperties
export const tone = (e: Element) => `var(--${e})`

export function YearPage() {
  const { t } = useUi()
  const { view, month, setMonth } = useReading()
  const R = t.reading
  const [table, setTable] = useState(false)
  const now = view.months[month]
  useLayoutEffect(() => { dispatchEvent(new Event('fp:arrived')) }, [])

  return (
    <main id="main">
      <section className="wrap grid gap-7 pt-3 lg:grid-cols-[1.5fr_1fr] lg:items-end lg:gap-16 lg:pt-10">
        <div className="lg:order-1">
          <h1>
            <span className="rise block text-[0.9375rem] font-medium text-soft font-sans">{R.eyebrow}</span>
            <span className="mask display mt-2" style={i(0)}><span>{view.headline.name}</span></span>
          </h1>
          <p className="rise subtitle mt-4 max-w-[26ch] text-accent-text" style={i(7)}>{view.headline.theme}</p>
          <p className="rise mt-4 max-w-[54ch] text-[1.0625rem]" style={i(8)}><Swap>{view.headline.summary}</Swap></p>
        </div>
        <Pillars />
      </section>

      <section aria-label={R.movement} className="mt-10 lg:mt-14">
        <div className="wrap flex items-end justify-between gap-6">
          <div aria-hidden className="min-w-0">
            <AnimatePresence mode="popLayout" initial={false}>
              <m.div key={month} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.22 }}>
                <p className="subtitle">{t.monthsLong[month]}</p>
                <p className="text-soft"><span className="font-semibold text-accent-text">{now.tideLabel}{t.stop}</span> {now.line}</p>
              </m.div>
            </AnimatePresence>
          </div>
          <div aria-hidden className="shrink-0 text-right">
            <p className="font-serif text-[2.75rem] leading-none tabular-nums">{now.score}</p>
            <p className="text-tiny text-soft">{R.momentum}</p>
          </div>
        </div>
        <div className="mt-3">
          <MovementLine
            scores={view.months.map((x) => x.score)} height="h-[250px] lg:h-[260px]" ticks={t.months} selected={month} onSelect={setMonth} delay={900} name="movement"
            label={R.chartLabel} valueText={(k) => `${t.monthsLong[k]}, ${view.months[k].score}, ${view.months[k].tideLabel}`}
          />
        </div>
        <div className="wrap mt-1 flex flex-wrap items-center justify-between gap-x-6">
          <p className="text-sm text-soft">{R.movementHint}</p>
          <button type="button" aria-expanded={table} onClick={() => setTable(!table)} className="link text-sm">{table ? R.hideTable : R.asTable}</button>
        </div>
        {table && (
          <div className="wrap">
            <table className="mt-3 w-full max-w-2xl text-left text-[0.9375rem]">
              <caption className="sr-only">{R.chartLabel}</caption>
              <tbody>
                {view.months.map((x) => (
                  <tr key={x.month} className="border-b border-hair">
                    <th scope="row" className="py-2.5 font-medium">{t.monthsLong[x.month - 1]}</th>
                    <td className="py-2.5 tabular-nums">{x.score}</td>
                    <td className="py-2.5 text-right text-soft">{x.tideLabel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="wrap mt-5 grid gap-2 sm:flex">
          <Link href={`/reading/${view.id}/months`} className="btn btn-ink">{R.toMonths}</Link>
          <Link href={`/reading/${view.id}/share`} className="btn btn-tone">{R.toShare}</Link>
        </div>
      </section>

      <section className="wrap mt-20 lg:mt-28">
        <h2 className="title scroll-rise">{R.themes}</h2>
        <div className="mt-6 grid lg:mt-10 lg:grid-cols-3 lg:gap-12">
          {view.themes.map((x) => (
            <article key={x.fact} className="scroll-rise border-t border-hair py-6">
              <h3 className="subtitle"><Swap>{x.title}</Swap></h3>
              <p className="mt-2 max-w-[56ch]"><Swap>{x.body}</Swap></p>
              <p className="mt-3 text-sm text-soft">{x.fact}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="wrap mt-16 lg:mt-24">
        <h2 className="title scroll-rise">{R.areas}</h2>
        <div className="mt-6 grid gap-x-16 lg:mt-10 lg:grid-cols-2">
          {view.areas.map((a) => <Gauge key={a.key} name={R.areaNames[a.key]} word={R.climates[a.climate]} score={a.score} body={a.body} />)}
        </div>
      </section>

      <Balance />

      <div className="wrap mt-20 lg:mt-28">{view.access === 'free' ? <Paywall /> : null}</div>
      <Basis />
    </main>
  )
}

function Pillars() {
  const { t } = useUi()
  const { view } = useReading()
  const order = ['year', 'month', 'day', 'hour'] as const
  return (
    <div className="order-first lg:order-2">
      <dl className="grid max-w-md grid-cols-4 gap-2 lg:ml-auto">
        {order.map((k, n) => {
          const p = view.pillars[k]
          const day = k === 'day'
          return (
            <div key={k} className="flex flex-col">
              <dt className={`order-2 mt-2 text-center text-tiny ${day ? 'font-semibold text-ink' : 'text-soft'}`}>{day ? t.reading.dayMaster : t.reading.pillars[k]}</dt>
              <dd className={`stamp grid place-items-center rounded-2xl py-3 font-ganzhi text-[2.375rem] leading-[1.18] lg:py-5 lg:text-[3.25rem] ${day ? 'bg-ink text-paper' : 'bg-tone'}`} style={i(n)}>
                {p ? (
                  <>
                    <span lang="zh">{p.stem}</span>
                    <span lang="zh">{p.branch}</span>
                    <span aria-hidden className="mt-2 flex gap-1">
                      <i className="h-1 w-4 rounded-full" style={{ background: tone(p.stemElement) }} />
                      <i className="h-1 w-4 rounded-full" style={{ background: tone(p.branchElement) }} />
                    </span>
                  </>
                ) : <span className="grid h-full place-items-center px-1 text-center font-sans text-tiny leading-tight text-soft">{t.reading.unknownHour}</span>}
              </dd>
            </div>
          )
        })}
      </dl>
    </div>
  )
}

/** A ruler of forty strokes. The inked ones are the score. */
function Gauge({ name, word, score, body }: { name: string; word: string; score: number; body: string }) {
  const on = Math.round((score / 100) * 40)
  return (
    <article className="scroll-rise border-t border-hair py-6">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="subtitle">{name}</h3>
        <p className="shrink-0"><span className="font-semibold text-accent-text">{word}</span> <span className="ml-1 text-soft tabular-nums">{score}</span></p>
      </div>
      <div aria-hidden className="mt-4 flex h-8 items-end justify-between">
        {[...Array(40)].map((_, n) => (
          <m.span
            key={n} className={`w-[2px] origin-bottom rounded-full ${n === on - 1 ? 'bg-accent' : n < on ? 'bg-ink' : 'bg-ink/20'}`}
            style={{ height: n === on - 1 ? '100%' : n % 10 === 9 ? '62%' : '42%' }}
            initial={{ scaleY: 0.12 }} whileInView={{ scaleY: 1 }} viewport={{ once: true, amount: 0.8 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22, delay: n * 0.012 }}
          />
        ))}
      </div>
      <p className="mt-4 max-w-[56ch]"><Swap>{body}</Swap></p>
    </article>
  )
}

/** Element shares as layers of ground, the largest at the bottom. */
function Balance() {
  const { t } = useUi()
  const { view } = useReading()
  const d = view.dayMaster
  return (
    <section className="wrap mt-16 grid gap-12 lg:mt-24 lg:grid-cols-2 lg:gap-16">
      <div className="scroll-rise">
        <h2 className="title">{t.reading.dayMaster}</h2>
        <div className="mt-6 flex items-start gap-6">
          <span lang="zh" className="font-ganzhi text-[6.5rem] leading-[0.95] lg:text-[9rem]" style={{ color: tone(d.element) }}>{d.stem}</span>
          <div className="pt-1">
            <p className="subtitle">{d.image}</p>
            <p className="text-soft">{d.name}</p>
          </div>
        </div>
        <p className="mt-5 max-w-[50ch]">{d.nature} {view.strength}</p>
      </div>
      <div>
        <h2 className="title scroll-rise">{t.reading.balance}</h2>
        <ul className="strata mt-6 overflow-hidden rounded-3xl">
          {[...view.elements].sort((a, b) => a.share - b.share).map((e) => (
            <li key={e.key} className="flex items-end justify-between px-5 py-2" style={{ height: `${2.75 + e.share * 0.12}rem`, background: `color-mix(in oklab, ${tone(e.key)} 42%, var(--paper))` }}>
              <span className="font-medium">{e.name}</span>
              <span className="tabular-nums">{e.share}%</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-soft">{t.reading.balanceNote(view.helpful.name)}</p>
      </div>
    </section>
  )
}

function Basis() {
  const { t } = useUi()
  const { view, signedIn } = useReading()
  const R = t.reading
  const b = view.basis
  const [saved, setSaved] = useState<'idle' | 'busy' | 'done'>('idle')
  const [copied, setCopied] = useState(false)
  const save = async () => {
    setSaved('busy')
    const r = await fetch('/api/charts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: view.id }) }).catch(() => null)
    setSaved(r?.ok ? 'done' : 'idle')
  }
  const copy = async () => {
    await navigator.clipboard.writeText(`${location.origin}/reading/${view.id}`)
    setCopied(true)
    setTimeout(() => setCopied(false), 2200)
  }
  return (
    <section className="wrap mt-14">
      {!b.placeKnown && b.timeKnown && <p className="mb-5 max-w-[60ch]">{R.basisNoPlace} <Link href="/#start" className="link">{R.edit}</Link></p>}
      {b.boundary && <p className="mb-5 max-w-[60ch]">{R.basisBoundary(b.boundary.at)} <Link href="/#start" className="link">{R.edit}</Link></p>}
      <div className="grid gap-2 sm:flex sm:flex-wrap">
        {signedIn
          ? <button type="button" onClick={save} disabled={saved !== 'idle'} className="btn btn-tone">{saved === 'done' ? R.saved : R.save}</button>
          : <Link href={`/account?next=/reading/${view.id}`} className="btn btn-tone">{R.saveSignIn}</Link>}
        <button type="button" onClick={copy} className="btn btn-tone"><span aria-live="polite">{copied ? R.copied : R.copyLink}</span></button>
        <Link href="/#start" className="btn btn-tone">{R.edit}</Link>
      </div>
      <p className="mt-3 text-sm text-soft">{R.linkNote}</p>
      <details className="group mt-6 border-t border-hair">
        <summary className="flex min-h-14 list-none items-center justify-between font-medium [&::-webkit-details-marker]:hidden">
          {R.basis}<span className="transition-transform duration-300 group-open:rotate-90"><NextIcon /></span>
        </summary>
        <ul className="grid max-w-[62ch] gap-2 pb-5 text-soft">
          <li>{R.basisZone(b.zone)}</li>
          {b.solarTime && b.shiftMinutes !== null && <li>{R.basisSolar(b.solarTime, b.shiftMinutes)}</li>}
          {!b.timeKnown && <li>{R.basisNoTime}</li>}
          {!b.placeKnown && <li>{R.basisNoPlace}</li>}
          {b.decade && <li>{R.basisDecade(b.decade.pillar, b.decade.from, b.decade.to)}</li>}
          <li><Link href="/method" className="link">{t.footer.method}</Link></li>
        </ul>
      </details>
    </section>
  )
}
