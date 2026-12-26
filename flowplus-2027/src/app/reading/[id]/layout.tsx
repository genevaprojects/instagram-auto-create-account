import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense, type ReactNode } from 'react'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { ReadingProvider } from '@/components/reading/context'
import { Notice } from '@/components/reading/Notice'
import { TabBar } from '@/components/reading/TabBar'
import { UI_TEXT } from '@/lib/copy/ui'
import { getLang, getRights, getTheme, loadReading } from '@/lib/server/request'
import { priceTags } from '@/lib/server/stripe'

interface Props { params: Promise<{ id: string }>; children: ReactNode }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ id }, lang] = await Promise.all([params, getLang()])
  const view = await loadReading(id)
  if (!view) return { robots: { index: false } }
  const title = `${view.headline.name} | Flow+ 2027`
  const image = `/api/og?c=${view.shareCode}`
  return {
    title, description: view.headline.theme, robots: { index: false, follow: false },
    openGraph: { title, description: view.headline.theme, images: [{ url: image, width: 1200, height: 630 }], locale: lang === 'zh' ? 'zh_CN' : 'en_US' },
    twitter: { card: 'summary_large_image', title, description: view.headline.theme, images: [image] },
  }
}

export default async function ReadingLayout({ params, children }: Props) {
  const { id } = await params
  const [view, lang, theme, who, prices] = await Promise.all([loadReading(id), getLang(), getTheme(), getRights(), priceTags()])
  if (!view) notFound()
  return (
    <ReadingProvider view={view} prices={prices} signedIn={who.user !== null}>
      <Header theme={theme}><TabBar id={id} place="top" /></Header>
      <Suspense><Notice /></Suspense>
      {children}
      <Footer t={UI_TEXT[lang]} />
      <div className="h-[calc(4.5rem+env(safe-area-inset-bottom))] md:hidden" />
      <TabBar id={id} place="bottom" />
    </ReadingProvider>
  )
}
