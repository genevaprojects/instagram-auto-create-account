'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import type { PriceTag } from '@/lib/server/stripe'
import type { ReadingView } from '@/lib/reading/view'

interface Value { view: ReadingView; prices: PriceTag[]; signedIn: boolean; month: number; setMonth: (i: number) => void }
const Ctx = createContext<Value | null>(null)

export function ReadingProvider({ view: initial, prices, signedIn, children }: {
  view: ReadingView; prices: PriceTag[]; signedIn: boolean; children: ReactNode
}) {
  const [view, setView] = useState(initial)
  const [month, setMonth] = useState(0)

  // A language switch or an unlock sends new server data down. It wins.
  useEffect(() => setView(initial), [initial])

  // The page is complete without this. When AI writing is on, better-fitted text fades in.
  const todo = initial.pending.join()
  useEffect(() => {
    if (!todo) return
    const stop = new AbortController()
    for (const scope of todo.split(',')) {
      fetch('/api/reading', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: initial.id, scope }), signal: stop.signal,
      })
        .then((r) => r.json())
        .then((r: { written?: boolean; view?: ReadingView }) => {
          if (!r.written || !r.view) return
          const next = r.view
          setView((now) => (now.lang !== next.lang ? now : scope === 'full'
            ? { ...now, months: next.months }
            : { ...now, headline: next.headline, themes: next.themes, areas: next.areas }))
        })
        .catch(() => {})
    }
    return () => stop.abort()
  }, [initial.id, initial.lang, todo])

  return <Ctx.Provider value={{ view, prices, signedIn, month, setMonth }}>{children}</Ctx.Provider>
}

export function useReading() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useReading needs ReadingProvider')
  return v
}

/** Text that may be replaced by a better-fitted version while someone is reading. */
export function Swap({ children }: { children: string }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <m.span key={children} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>{children}</m.span>
    </AnimatePresence>
  )
}
