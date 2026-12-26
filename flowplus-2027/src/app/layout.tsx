import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { Providers } from '@/components/providers'
import { ServiceWorker } from '@/components/ServiceWorker'
import { UI_TEXT } from '@/lib/copy/ui'
import { env } from '@/lib/server/env'
import { getLang, getTheme } from '@/lib/server/request'
import './globals.css'

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang()
  const t = UI_TEXT[lang]
  const image = `/api/og?lang=${lang}`
  return {
    metadataBase: new URL(env.siteUrl),
    title: t.metaTitle,
    description: t.metaDescription,
    applicationName: 'Flow+ 2027',
    appleWebApp: { capable: true, title: 'Flow+ 2027', statusBarStyle: 'default' },
    icons: { icon: [{ url: '/icons/icon.svg', type: 'image/svg+xml' }, { url: '/icons/icon-192.png', sizes: '192x192' }], apple: '/icons/apple-touch-icon.png' },
    openGraph: { type: 'website', siteName: 'Flow+', title: t.metaTitle, description: t.metaDescription, images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: 'summary_large_image', title: t.metaTitle, description: t.metaDescription, images: [image] },
    formatDetection: { telephone: false, date: false },
  }
}

export async function generateViewport(): Promise<Viewport> {
  return { themeColor: (await getTheme()) === 'dark' ? '#121210' : '#FAF8F4', width: 'device-width', initialScale: 1, viewportFit: 'cover' }
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const [lang, theme] = await Promise.all([getLang(), getTheme()])
  return (
    <html lang={lang === 'zh' ? 'zh-Hans' : 'en'} data-theme={theme}>
      <head>
        <link rel="preload" href="/fonts/instrument-serif-latin-400-normal.woff2" as="font" type="font/woff2" crossOrigin="" />
        {lang === 'zh' && <link rel="stylesheet" href="/fonts/sc.css" precedence="default" />}
      </head>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-3 focus:text-paper">{UI_TEXT[lang].skip}</a>
        <Providers lang={lang}>{children}</Providers>
        <ServiceWorker />
      </body>
    </html>
  )
}
