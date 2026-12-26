import type { Metadata } from 'next'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { CheckIcon } from '@/components/icons'
import { Landing } from '@/components/Landing'
import { UI_TEXT } from '@/lib/copy/ui'
import { env } from '@/lib/server/env'
import { getLang, getTheme } from '@/lib/server/request'
import { savedFlowBirth } from '@/lib/server/flow-profile'

export const metadata: Metadata = { alternates: { canonical: '/', languages: { en: '/?lang=en', 'zh-Hans': '/?lang=zh' } } }

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [lang, theme, { error }, savedId] = await Promise.all([getLang(), getTheme(), searchParams, savedFlowBirth()])
  const t = UI_TEXT[lang]
  const L = t.landing
  const ld = {
    '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Flow+ 2027', url: env.siteUrl,
    description: t.metaDescription, applicationCategory: 'LifestyleApplication', operatingSystem: 'Any', inLanguage: ['en', 'zh-Hans'],
  }
  return (
    <>
      <Header theme={theme} />
      <main id="main" className="overflow-x-clip">
        <Landing badDate={error === 'date'} savedId={savedId} />

        <section className="wrap mt-24 lg:mt-32">
          <h2 className="title scroll-rise">{L.howTitle}</h2>
          <div className="mt-8 grid gap-8 lg:mt-12 lg:grid-cols-3 lg:gap-12">
            {L.how.map((x) => (
              <div key={x.title} className="scroll-rise border-t border-hair pt-5">
                <h3 className="subtitle">{x.title}</h3>
                <p className="mt-2 max-w-[42ch] text-soft">{x.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="wrap mt-24 lg:mt-32">
          <h2 className="title scroll-rise max-w-[18ch]">{L.insideTitle}</h2>
          <div className="mt-8 grid gap-3 lg:mt-12 lg:grid-cols-2">
            {([[L.freeLabel, L.free], [L.paidLabel, L.paid]] as const).map(([name, list]) => (
              <div key={name} className="panel scroll-rise p-6 sm:p-8">
                <h3 className="subtitle">{name}</h3>
                <ul className="mt-4 grid gap-3">
                  {list.map((x) => <li key={x} className="flex gap-3"><span className="mt-1 shrink-0 text-accent"><CheckIcon /></span>{x}</li>)}
                </ul>
              </div>
            ))}
          </div>
          <a href="#start" className="btn btn-ink mt-8 w-full sm:w-auto">{L.again}</a>
        </section>
      </main>
      <Footer t={t} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </>
  )
}
