import Link from 'next/link'
import { Header } from '@/components/Header'
import { UI_TEXT } from '@/lib/copy/ui'
import { getLang, getTheme } from '@/lib/server/request'

export default async function NotFound() {
  const [lang, theme] = await Promise.all([getLang(), getTheme()])
  const t = UI_TEXT[lang].notFound
  return (
    <>
      <Header theme={theme} />
      <main id="main" className="wrap pt-10 pb-20">
        <h1 className="display max-w-[14ch]">{t.title}</h1>
        <p className="mt-4 max-w-[44ch] text-[1.0625rem] text-soft">{t.body}</p>
        <Link href="/" className="btn btn-ink mt-8">{t.cta}</Link>
      </main>
    </>
  )
}
