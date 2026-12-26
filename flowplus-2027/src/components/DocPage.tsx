import type { METHOD } from '@/lib/copy/pages'
import { UI_TEXT } from '@/lib/copy/ui'
import { getLang, getTheme } from '@/lib/server/request'
import { Footer } from './Footer'
import { Header } from './Header'

export async function DocPage({ doc }: { doc: typeof METHOD }) {
  const [lang, theme] = await Promise.all([getLang(), getTheme()])
  const d = doc[lang]
  return (
    <>
      <Header theme={theme} />
      <main id="main" className="wrap pt-4 lg:pt-10">
        <h1 className="display max-w-[16ch]">{d.title}</h1>
        <p className="subtitle mt-5 max-w-[44ch] text-soft">{d.intro}</p>
        <div className="mt-12 lg:mt-16">
          {d.parts.map((p) => (
            <section key={p.title} className="grid gap-3 border-t border-hair py-8 lg:grid-cols-[1fr_2fr] lg:gap-16">
              <h2 className="subtitle">{p.title}</h2>
              <div className="grid max-w-[64ch] gap-4">{p.body.map((x) => <p key={x}>{x}</p>)}</div>
            </section>
          ))}
        </div>
      </main>
      <Footer t={UI_TEXT[lang]} />
    </>
  )
}
