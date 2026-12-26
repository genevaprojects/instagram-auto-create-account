'use client'

import { useId, useRef, useState, type KeyboardEvent } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { searchCities, type City } from '@/lib/cities'
import { CheckIcon, CloseIcon } from './icons'
import { useUi } from './providers'

export interface BirthDraft {
  day: string; month: string; year: string; time: string; unknown: boolean; gender: '' | 'f' | 'm'; city: City | null
}
export const EMPTY: BirthDraft = { day: '', month: '', year: '', time: '', unknown: false, gender: '', city: null }

/** A complete, real calendar date from 1900 to today, or null. */
export function draftDate(d: Pick<BirthDraft, 'day' | 'month' | 'year'>): string | null {
  const [y, mo, da] = [Number(d.year), Number(d.month), Number(d.day)]
  if (d.year.length !== 4 || !mo || !da) return null
  const t = new Date(Date.UTC(y, mo - 1, da))
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== da || y < 1900 || t.getTime() > Date.now()) return null
  return t.toISOString().slice(0, 10)
}

export const toBody = (d: BirthDraft) => ({
  date: draftDate(d), time: d.unknown ? null : d.time || null, gender: d.gender || null, city: d.city?.slug ?? null,
})

interface Props {
  value: BirthDraft
  onChange: (v: BirthDraft) => void
  error: 'date' | 'time' | null
  autoFocus?: boolean
}

export function BirthFields({ value: v, onChange, error }: Props) {
  const { lang, t } = useUi()
  const L = t.landing
  const id = useId()
  const refs = { day: useRef<HTMLInputElement>(null), month: useRef<HTMLInputElement>(null), year: useRef<HTMLInputElement>(null) }
  const order = lang === 'zh' ? (['year', 'month', 'day'] as const) : (['day', 'month', 'year'] as const)
  const set = (patch: Partial<BirthDraft>) => onChange({ ...v, ...patch })

  const type = (key: 'day' | 'month' | 'year', raw: string) => {
    const max = key === 'year' ? 4 : 2
    const s = raw.replace(/\D/g, '').slice(0, max)
    set({ [key]: s })
    // Move on once the part cannot get longer: "3" is a finished month, "1" is not.
    const full = s.length === max || (key === 'day' && Number(s) > 3) || (key === 'month' && Number(s) > 1)
    const next = order[order.indexOf(key) + 1]
    if (full && s.length > v[key].length && next) refs[next].current?.focus()
  }
  const back = (key: 'day' | 'month' | 'year', e: KeyboardEvent) => {
    const prev = order[order.indexOf(key) - 1]
    if (e.key === 'Backspace' && !v[key] && prev) refs[prev].current?.focus()
  }

  return (
    <div className="grid gap-4">
      <fieldset aria-describedby={error === 'date' ? `${id}-e` : undefined}>
        <legend className="label">{L.date}</legend>
        <div className={`grid gap-2 ${lang === 'zh' ? 'grid-cols-[1.4fr_1fr_1fr]' : 'grid-cols-[1fr_1fr_1.4fr]'}`}>
          {order.map((key) => (
            <input
              key={key} ref={refs[key]} name={key} value={v[key]} required
              onChange={(e) => type(key, e.target.value)} onKeyDown={(e) => back(key, e)}
              inputMode="numeric" autoComplete={`bday-${key}`} aria-label={L[key]} placeholder={L[key]}
              aria-invalid={error === 'date'} className="field text-center"
            />
          ))}
        </div>
        {error === 'date' && <p id={`${id}-e`} role="alert" className="mt-2 text-sm font-medium text-accent-text">{L.errors.date}</p>}
      </fieldset>

      <div>
        <div className="flex items-end justify-between gap-3">
          <label htmlFor={`${id}-t`} className="label">{L.time} <span className="label-opt">{L.optional}</span></label>
        </div>
        <div className="grid grid-cols-[1fr_1.25fr] items-center gap-2">
          <input
            id={`${id}-t`} name="time" type="time" value={v.unknown ? '' : v.time} disabled={v.unknown}
            onChange={(e) => set({ time: e.target.value })} aria-invalid={error === 'time'} className="field disabled:opacity-45"
          />
          <label className="flex min-h-13 cursor-pointer items-center gap-2.5 rounded-xl px-1.5 text-[0.9375rem] leading-tight">
            <input type="checkbox" name="unknown" checked={v.unknown} onChange={(e) => set({ unknown: e.target.checked })} className="peer sr-only" />
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-paper text-transparent shadow-[inset_0_0_0_1.5px_var(--soft)] transition peer-checked:bg-ink peer-checked:text-paper peer-checked:shadow-none peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"><CheckIcon /></span>
            {L.noTime}
          </label>
        </div>
      </div>

      <div className="grid grid-cols-[1fr_1.25fr] gap-2">
        <fieldset>
          <legend className="label">{L.gender} <span className="label-opt hidden min-[380px]:inline">{L.optional}</span></legend>
          <div className="grid grid-cols-2 gap-1 rounded-[0.875rem] bg-paper p-1 shadow-[inset_0_0_0_1px_var(--hair)]">
            {(['f', 'm'] as const).map((g) => (
              <label key={g} className="relative cursor-pointer">
                <input
                  type="radio" name="gender" value={g} checked={v.gender === g} onChange={() => set({ gender: g })}
                  onClick={() => v.gender === g && set({ gender: '' })} className="peer sr-only"
                />
                <span className="grid min-h-11 place-items-center rounded-[0.625rem] text-[0.9375rem] font-medium transition-colors peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline-2 peer-focus-visible:outline-accent">
                  {g === 'f' ? L.female : L.male}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <CityField value={v.city} onChange={(city) => set({ city })} />
      </div>
    </div>
  )
}

function CityField({ value, onChange }: { value: City | null; onChange: (c: City | null) => void }) {
  const { lang, t } = useUi()
  const L = t.landing
  const id = useId()
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const list = open ? searchCities(text) : []
  const nameOf = (c: City) => (lang === 'zh' ? c.zh : c.en)

  const choose = (c: City) => {
    onChange(c)
    setText('')
    setOpen(false)
  }
  const key = (e: KeyboardEvent) => {
    if (!open || !list.length) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setAt((i) => (i + (e.key === 'ArrowDown' ? 1 : list.length - 1)) % list.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      choose(list[at] ?? list[0])
    } else if (e.key === 'Escape') setOpen(false)
  }

  return (
    <div className="relative">
      <label htmlFor={id} className="label">{L.city} <span className="label-opt hidden min-[380px]:inline">{L.optional}</span></label>
      <input type="hidden" name="city" value={value?.slug ?? ''} />
      <input
        id={id} ref={input} value={value ? nameOf(value) : text} readOnly={Boolean(value)} placeholder={L.cityHint}
        role="combobox" aria-expanded={open && text.length > 0} aria-controls={`${id}-l`} aria-autocomplete="list" autoComplete="off"
        aria-activedescendant={open && list[at] ? `${id}-${list[at].slug}` : undefined}
        onChange={(e) => { setText(e.target.value); setOpen(true); setAt(0) }}
        onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 120)} onKeyDown={key}
        className={`field truncate ${value ? 'pr-12' : ''}`}
      />
      {value && (
        <button type="button" aria-label={L.clearCity} onClick={() => { onChange(null); input.current?.focus() }} className="icon-btn absolute right-1 bottom-1">
          <CloseIcon />
        </button>
      )}
      <AnimatePresence>
        {open && text.trim() && !value && (
          <m.ul
            id={`${id}-l`} role="listbox" aria-label={L.city}
            initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.18 }}
            className="absolute right-0 z-30 mt-2 w-[min(20rem,82vw)] overflow-hidden rounded-2xl bg-paper p-1.5 shadow-[0_18px_50px_-12px_rgb(0_0_0/0.28)]"
          >
            {list.length === 0 && <li className="px-3 py-3 text-[0.9375rem] text-soft">{L.cityNone}</li>}
            {list.map((c, i) => (
              <li key={c.slug} id={`${id}-${c.slug}`} role="option" aria-selected={i === at}
                onPointerDown={(e) => { e.preventDefault(); choose(c) }} onPointerEnter={() => setAt(i)}
                className={`flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl px-3 ${i === at ? 'bg-tone' : ''}`}>
                <span className="font-medium">{nameOf(c)}</span>
                <span className="text-sm text-soft">{lang === 'zh' ? c.landZh : c.land}</span>
              </li>
            ))}
          </m.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
