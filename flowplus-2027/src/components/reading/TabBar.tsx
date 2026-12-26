'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { m } from 'framer-motion'
import { MonthsIcon, ShareIcon, TodayIcon, WaveIcon } from '../icons'
import { useUi } from '../providers'

const TABS = [['', 'year', WaveIcon], ['/months', 'months', MonthsIcon], ['/today', 'today', TodayIcon], ['/share', 'share', ShareIcon]] as const

export function TabBar({ id, place }: { id: string; place: 'top' | 'bottom' }) {
  const { t } = useUi()
  const path = usePathname()
  const base = `/reading/${id}`
  const bottom = place === 'bottom'
  return (
    <nav aria-label={t.reading.eyebrow} className={bottom
      ? 'fixed inset-x-0 bottom-0 z-40 border-t border-hair bg-paper/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden'
      : 'hidden rounded-full bg-tone p-1 md:block'}>
      <ul className={bottom ? 'mx-auto grid max-w-md grid-cols-4 gap-2 px-3 py-1.5' : 'flex gap-1'}>
        {TABS.map(([to, key, Icon]) => {
          const on = path === base + to
          return (
            <li key={key}>
              <Link href={base + to} aria-current={on ? 'page' : undefined} className={bottom
                ? `relative grid min-h-13 place-items-center content-center gap-0.5 rounded-2xl text-tiny font-medium transition-colors ${on ? 'text-ink' : 'text-soft'}`
                : `relative flex min-h-11 items-center rounded-full px-5 text-[0.9375rem] font-medium transition-colors ${on ? 'text-paper' : 'text-soft hover:text-ink'}`}>
                {on && <m.span layoutId={`tab-${place}`} aria-hidden className={bottom ? 'absolute inset-0 -z-10 rounded-2xl bg-tone' : 'absolute inset-0 rounded-full bg-ink'} />}
                {bottom && <span className={on ? 'text-accent-text' : ''}><Icon /></span>}
                <span className="relative">{t.tabs[key]}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
