import Link from 'next/link'
import type { UI } from '@/lib/copy/ui'

export function Footer({ t }: { t: UI }) {
  return (
    <footer className="wrap mt-20 pb-6">
      <div className="flex flex-col gap-4 border-t border-hair pt-6 text-sm text-soft md:flex-row md:items-center md:justify-between">
        <p className="max-w-[52ch]">{t.reading.fine}</p>
        <nav className="-mx-2 flex flex-wrap">
          <Link className="inline-flex min-h-11 items-center px-2 hover:text-ink" href="/method">{t.footer.method}</Link>
          <Link className="inline-flex min-h-11 items-center px-2 hover:text-ink" href="/privacy">{t.footer.privacy}</Link>
          <a className="inline-flex min-h-11 items-center px-2 hover:text-ink" href="https://joinflowplus.com/terms">{t.footer.terms}</a>
          <a className="inline-flex min-h-11 items-center px-2 hover:text-ink" href="https://joinflowplus.com">{t.footer.main}</a>
        </nav>
      </div>
    </footer>
  )
}
