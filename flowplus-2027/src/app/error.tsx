'use client'

import { useUi } from '@/components/providers'

export default function ErrorPage({ reset }: { reset: () => void }) {
  const { t } = useUi()
  return (
    <main id="main" className="wrap py-24">
      <h1 className="display max-w-[14ch]">{t.error.title}</h1>
      <p className="mt-4 text-[1.0625rem] text-soft">{t.error.body}</p>
      <button type="button" onClick={reset} className="btn btn-ink mt-8">{t.error.cta}</button>
    </main>
  )
}
