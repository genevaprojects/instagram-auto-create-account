'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useTransition, type ReactNode } from 'react'
import { MoonIcon, PersonIcon, SunIcon } from './icons'
import { useUi } from './providers'

const keep = (name: string, value: string) => {
  document.cookie = `${name}=${value};path=/;max-age=31536000;samesite=lax`
}

export function Header({ theme: initial, children }: { theme: 'light' | 'dark'; children?: ReactNode }) {
  const { lang, t } = useUi()
  const router = useRouter()
  const path = usePathname()
  const [theme, setTheme] = useState(initial)
  const [busy, start] = useTransition()

  const flip = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', next === 'dark' ? '#121210' : '#FAF8F4')
    keep('theme', next)
    setTheme(next)
  }
  const swap = () => {
    keep('lang', lang === 'en' ? 'zh' : 'en')
    start(() => {
      if (location.search.includes('lang=')) router.replace(path)
      router.refresh()
    })
  }

  return (
    <header className="wrap relative z-20 flex h-16 items-center justify-between gap-3 lg:h-20">
      <Link href="/" className="inline-flex min-h-11 items-center font-serif text-[1.75rem] leading-none tracking-tight">Flow<span className="text-accent">+</span></Link>
      {children}
      <div className="-mr-2.5 flex items-center gap-1">
        <button type="button" onClick={swap} aria-busy={busy} lang={lang === 'en' ? 'zh' : 'en'} className={`min-h-11 rounded-full px-3 text-[0.9375rem] font-medium transition hover:bg-tone ${busy ? 'opacity-50' : ''}`}>
          {t.otherLang}
        </button>
        <button type="button" onClick={flip} aria-label={theme === 'dark' ? t.theme.toLight : t.theme.toDark} className="icon-btn">
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
        <Link href="/account" aria-label={t.account} className="icon-btn"><PersonIcon /></Link>
      </div>
    </header>
  )
}
