'use client'

import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { LazyMotion, MotionConfig } from 'framer-motion'
import type { Lang } from '@/lib/copy/types'
import { UI_TEXT, type UI } from '@/lib/copy/ui'

const Ctx = createContext<{ lang: Lang; t: UI } | null>(null)
const features = () => import('./motion-features').then((m) => m.default)

export function Providers({ lang, children }: { lang: Lang; children: ReactNode }) {
  const value = useMemo(() => ({ lang, t: UI_TEXT[lang] }), [lang])
  return (
    <Ctx.Provider value={value}>
      <LazyMotion features={features} strict>
        <MotionConfig reducedMotion="user" transition={{ type: 'spring', stiffness: 320, damping: 34 }}>{children}</MotionConfig>
      </LazyMotion>
    </Ctx.Provider>
  )
}

export function useUi() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useUi needs Providers')
  return v
}
