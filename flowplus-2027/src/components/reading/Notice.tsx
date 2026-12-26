'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { CloseIcon } from '../icons'
import { useUi } from '../providers'

/** One line about a checkout that just finished, then the address is cleaned up. */
export function Notice() {
  const { t } = useUi()
  const router = useRouter()
  const path = usePathname()
  const state = useSearchParams().get('checkout')
  const [text, setText] = useState<string | null>(null)
  useEffect(() => {
    if (!state) return
    setText({ done: t.pay.unlocked, pending: t.pay.pending, cancelled: t.pay.cancelled }[state] ?? t.pay.failed)
    router.replace(path, { scroll: false })
  }, [state, path, router, t])
  return (
    <div role="status" className="wrap relative z-30">
      <AnimatePresence>
        {text && (
          <m.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="mb-4 flex items-center justify-between gap-3 rounded-2xl bg-ink py-2 pr-2 pl-5 text-paper">
            <span>{text}</span>
            <button type="button" aria-label="OK" onClick={() => setText(null)} className="icon-btn hover:bg-paper/10!"><CloseIcon /></button>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}
