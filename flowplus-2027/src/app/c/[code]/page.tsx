import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { SharedLine } from '@/components/SharedLine'
import { COPY } from '@/lib/copy'
import { UI_TEXT } from '@/lib/copy/ui'
import { stemElement } from '@/lib/engine/constants'
import { getLang, getTheme } from '@/lib/server/request'
import { decodeShare } from '@/lib/share'

interface Props { params: Promise<{ code: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params
  const d = decodeShare(code)
  if (!d) return { robots: { index: false } }
  const head = COPY[d.lang].archetypes[stemElement(d.stem)][d.climate]
  const title = `${head.name} | ${UI_TEXT[d.lang].share.cardLine}`
  const images = [{ url: `/api/og?c=${code}`, width: 1200, height: 630 }]
  // Thousands of near-identical cards would only thin out the search results.
  return { title, description: head.theme, robots: { index: false, follow: true }, openGraph: { title, description: head.theme, images }, twitter: { card: 'summary_large_image', title, description: head.theme, images } }
}

export default async function Shared({ params }: Props) {
  const [{ code }, lang, theme] = await Promise.all([params, getLang(), getTheme()])
  const d = decodeShare(code)
  if (!d) notFound()
  const t = UI_TEXT[lang]
  const c = COPY[lang]
  const head = c.archetypes[stemElement(d.stem)][d.climate]
  return (
    <>
      <Header theme={theme} />
      <main id="main">
        <div className="wrap pt-4 lg:pt-10">
          <p className="rise text-[0.9375rem] font-medium text-soft">{t.shared.eyebrow}</p>
          <div className="mt-2 flex items-start justify-between gap-6">
            <h1 className="mask display"><span>{head.name}</span></h1>
            <span lang="zh" className="stamp font-ganzhi text-[4rem] leading-none text-accent lg:text-[7rem]">{d.stem}</span>
          </div>
          <p className="rise subtitle mt-4 text-accent-text">{head.theme}</p>
        </div>
        <SharedLine scores={d.scores} />
        <div className="wrap mt-10">
          <div className="panel p-6 sm:p-10">
            <h2 className="title">{t.shared.title}</h2>
            <p className="mt-2 max-w-[48ch] text-soft">{t.landing.sub}</p>
            <Link href="/#start" className="btn btn-ink mt-6 w-full sm:w-auto">{t.shared.cta}</Link>
          </div>
        </div>
      </main>
      <Footer t={t} />
    </>
  )
}
