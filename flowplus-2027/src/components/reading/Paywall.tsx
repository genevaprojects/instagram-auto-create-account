'use client'

import Link from 'next/link'
import { useState } from 'react'
import { m } from 'framer-motion'
import type { Plan } from '@/lib/server/stripe'
import { CheckIcon } from '../icons'
import { useUi } from '../providers'
import { useReading } from './context'

export function Paywall({ pro = false }: { pro?: boolean }) {
  const { lang, t } = useUi()
  const { view, prices, signedIn } = useReading()
  const P = t.pay
  const shown = pro ? prices.filter((p) => p.plan !== 'blueprint') : prices
  const [plan, setPlan] = useState<Plan>(shown[0]?.plan ?? 'blueprint')
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle')
  const money = (amount: number, currency: string) => {
    const f = new Intl.NumberFormat(lang === 'zh' ? 'zh-CN' : 'en', { style: 'currency', currency, trailingZeroDisplay: 'stripIfInteger' } as Intl.NumberFormatOptions)
    return f.format(amount / 10 ** (f.resolvedOptions().maximumFractionDigits ?? 2))
  }
  const name = { blueprint: P.once, monthly: P.monthly, annual: P.annual }
  const per = { blueprint: P.oneTime, monthly: P.perMonth, annual: P.perYear }

  const buy = async () => {
    setState('busy')
    try {
      const r = await fetch('/api/stripe/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: view.id, plan }) })
      const { url } = (await r.json()) as { url?: string }
      if (!url) throw new Error('no url')
      location.assign(url)
    } catch {
      setState('failed')
    }
  }

  const items = plan === 'blueprint' && !pro ? P.items : pro ? P.proItems : [...P.items, ...P.proItems.slice(1)]
  return (
    <section id="blueprint" aria-labelledby="pay-title" className="panel on-tone scroll-mt-6 overflow-hidden">
      <div className="grid gap-8 p-6 sm:p-9 lg:grid-cols-2 lg:gap-14 lg:p-12">
        <div>
          <h2 id="pay-title" className="title">{pro ? P.proTitle : P.title}</h2>
          <ul className="mt-5 grid gap-3">
            {items.map((x) => (
              <m.li key={x} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} className="flex gap-3">
                <span className="mt-1 shrink-0 text-accent"><CheckIcon /></span>{x}
              </m.li>
            ))}
          </ul>
        </div>
        {shown.length === 0 ? (
          <p className="self-center text-lg">{P.soon}</p>
        ) : (
          <div>
            <fieldset>
              <legend className="sr-only">{P.choose}</legend>
              <div className="grid gap-2">
                {shown.map((p) => (
                  <label key={p.plan} className="relative flex min-h-16 cursor-pointer items-center justify-between gap-4 rounded-2xl px-5 py-3">
                    <input type="radio" name="plan" checked={plan === p.plan} onChange={() => setPlan(p.plan)} className="peer sr-only" />
                    {plan === p.plan && <m.span layoutId="plan" aria-hidden className="absolute inset-0 rounded-2xl bg-paper shadow-[0_8px_30px_-14px_rgb(0_0_0/0.35)]" />}
                    <span className="absolute inset-0 rounded-2xl peer-focus-visible:outline-2 peer-focus-visible:outline-accent" />
                    <span className="relative flex items-center gap-3 font-medium">
                      <span className={`grid h-5 w-5 place-items-center rounded-full transition ${plan === p.plan ? 'bg-accent' : 'shadow-[inset_0_0_0_1.5px_var(--soft)]'}`}><span className="h-1.5 w-1.5 rounded-full bg-paper" /></span>
                      {name[p.plan]}
                    </span>
                    <span className="relative text-right leading-tight">
                      <span className="font-serif text-2xl">{money(p.amount, p.currency)}</span>
                      <span className="block text-tiny text-soft">{per[p.plan]}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <button type="button" onClick={buy} disabled={state === 'busy'} className="btn btn-ink mt-5 w-full">
              {state === 'busy' ? P.opening : plan === 'blueprint' ? P.cta : P.ctaPro}
            </button>
            {state === 'failed' && <p role="alert" className="mt-3 text-sm font-medium text-accent-text">{P.failed}</p>}
            <p className="mt-3 text-sm text-soft">{P.note}</p>
          </div>
        )}
      </div>
      {!signedIn && (
        <p className="flex flex-wrap items-center gap-x-2 border-t border-hair px-6 py-2 text-[0.9375rem] sm:px-9 lg:px-12">
          {P.member} <Link href="/account" className="link">{P.memberCta}</Link>
        </p>
      )}
    </section>
  )
}
