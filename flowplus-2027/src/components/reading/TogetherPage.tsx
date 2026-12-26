'use client'

import { useState, type FormEvent } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import type { Climate } from '@/lib/engine/year'
import { BirthFields, draftDate, EMPTY, toBody } from '../BirthFields'
import { MovementLine } from '../movement/MovementLine'
import { useUi } from '../providers'
import { useReading } from './context'
import { Paywall } from './Paywall'

interface Result {
  score: number; climate: Climate; title: string; body: string; roles: string; exchange: string; bond: string
  together: number[]; apart: number[]; you: { stem: string; scores: number[] }; they: { stem: string; scores: number[] }
}

export function TogetherPage() {
  const { lang, t } = useUi()
  const { view, month, setMonth } = useReading()
  const P = t.pair
  const [draft, setDraft] = useState(EMPTY)
  const [error, setError] = useState<'date' | 'server' | null>(null)
  const [busy, setBusy] = useState(false)
  const [r, setR] = useState<Result | null>(null)
  const list = (ms: number[]) => new Intl.ListFormat(lang === 'zh' ? 'zh' : 'en').format(ms.map((x) => t.monthsLong[x - 1]))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!draftDate(draft)) return setError('date')
    setError(null)
    setBusy(true)
    try {
      const res = await fetch('/api/compat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: view.id, ...toBody(draft) }) })
      if (!res.ok) throw new Error('compat')
      setR((await res.json()) as Result)
      scrollTo({ top: 0 })
    } catch {
      setError('server')
    }
    setBusy(false)
  }

  return (
    <main id="main">
      <AnimatePresence mode="wait" initial={false}>
        {r ? (
          <m.div key="result" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="wrap grid gap-6 pt-3 lg:grid-cols-[1.5fr_1fr] lg:items-end lg:pt-10">
              <div>
                <p className="text-[0.9375rem] font-medium text-soft">{P.title}</p>
                <h1 className="display mt-2">{r.title}</h1>
                <p className="mt-4 max-w-[52ch] text-[1.0625rem]">{r.body}</p>
              </div>
              <p className="lg:text-right"><span className="font-serif text-[5rem] leading-none lg:text-[7rem]">{r.score}</span> <span className="text-soft">{P.score}</span></p>
            </div>
            <div className="mt-8">
              <MovementLine scores={r.you.scores} second={r.they.scores} height="h-[260px]" ticks={t.months} selected={month} onSelect={setMonth} label={P.chartLabel}
                valueText={(k) => `${t.monthsLong[k]}, ${P.you} ${r.you.scores[k]}, ${P.they} ${r.they.scores[k]}`} />
            </div>
            <div className="wrap">
              <p className="flex flex-wrap gap-x-6 text-[0.9375rem]">
                <span className="flex items-center gap-2"><i className="h-0.5 w-6 bg-accent" />{P.you} <span lang="zh" className="font-ganzhi">{r.you.stem}</span> {r.you.scores[month]}</span>
                <span className="flex items-center gap-2"><i className="h-0.5 w-6 bg-ink" />{P.they} <span lang="zh" className="font-ganzhi">{r.they.stem}</span> {r.they.scores[month]}</span>
                <span className="text-soft">{t.monthsLong[month]}</span>
              </p>
              <dl className="mt-10 grid lg:grid-cols-2 lg:gap-x-16">
                {([[P.together, list(r.together)], [P.apart, list(r.apart)], [P.roles, r.roles], [P.exchange, r.exchange], [P.bond, r.bond]] as const).map(([k, v]) => (
                  <div key={k} className="border-t border-hair py-5"><dt className="font-semibold">{k}</dt><dd className="mt-1 max-w-[56ch]">{v}</dd></div>
                ))}
              </dl>
              <button type="button" onClick={() => { setR(null); setDraft(EMPTY) }} className="btn btn-tone mt-6">{P.again}</button>
            </div>
          </m.div>
        ) : (
          <m.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="wrap grid gap-8 pt-3 lg:grid-cols-2 lg:gap-20 lg:pt-10">
            <div>
              <h1 className="display">{P.title}</h1>
              <p className="mt-4 max-w-[42ch] text-[1.0625rem] text-soft">{view.access === 'pro' ? P.intro : t.share.togetherBody}</p>
              {view.access !== 'pro' && <p className="mt-2 max-w-[42ch]">{P.lockedBody}</p>}
            </div>
            {view.access === 'pro' ? (
              <form onSubmit={submit} noValidate className="panel p-4 sm:p-6">
                <BirthFields value={draft} onChange={(d) => { setDraft(d); if (error) setError(null) }} error={error === 'date' ? 'date' : null} />
                <button type="submit" disabled={busy} className="btn btn-ink mt-5 w-full">{busy ? P.submitting : P.submit}</button>
                {error === 'server' && <p role="alert" className="mt-3 text-sm font-medium text-accent-text">{t.landing.errors.server}</p>}
              </form>
            ) : <div className="lg:col-span-2"><Paywall pro /></div>}
          </m.div>
        )}
      </AnimatePresence>
    </main>
  )
}
