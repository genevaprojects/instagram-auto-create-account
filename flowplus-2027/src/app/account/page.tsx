import type { Metadata } from 'next'
import Link from 'next/link'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { ManageBilling, SavedChart, SignIn } from '@/components/Account'
import { UI_TEXT } from '@/lib/copy/ui'
import { userDb } from '@/lib/server/db'
import { hasAuth } from '@/lib/server/env'
import { getLang, getRights, getTheme } from '@/lib/server/request'
import { openBirth } from '@/lib/server/seal'

export const metadata: Metadata = { robots: { index: false } }

export default async function Account({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const [lang, theme, who, q] = await Promise.all([getLang(), getTheme(), getRights(), searchParams])
  const t = UI_TEXT[lang]
  const A = t.auth
  const live = who.member ? A.plans.member : who.pro ? A.plans.pro : who.blueprints.length ? A.plans.blueprint : A.plans.free
  const billing = who.owned.some((e) => e.kind === 'pro' && e.stripe_customer)
  let charts: { id: string; reading_id: string; born: string }[] = []
  if (who.user) {
    const { data, error } = await (await userDb())!.from('y27_charts').select('id,reading_id').order('created_at', { ascending: false }).limit(50)
    if (error) console.error('saved charts', error.message)
    const day = new Intl.DateTimeFormat(lang === 'zh' ? 'zh-CN' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    charts = (data ?? []).flatMap((c) => {
      const b = openBirth(c.reading_id)
      return b ? [{ ...c, born: day.format(new Date(`${b.date}T12:00:00Z`)) + (b.time ? `, ${b.time}` : '') }] : []
    })
  }
  return (
    <>
      <Header theme={theme} />
      <main id="main" className="wrap min-h-[60svh] pt-4 lg:pt-10">
        {who.user ? (
          <>
            <h1 className="display">{t.account}</h1>
            <p className="mt-4 text-soft">{A.signedInAs} <span className="break-all text-ink">{who.user.email}</span></p>
            <section className="panel mt-8 max-w-2xl p-6">
              <h2 className="subtitle">{A.plan}</h2>
              <p className="mt-1">{live}</p>
              {billing && <ManageBilling />}
            </section>
            <section className="mt-10 max-w-2xl">
              <h2 className="subtitle">{A.charts}</h2>
              {charts.length === 0 && <p className="mt-2 text-soft">{A.noCharts}</p>}
              <ul className="mt-3">{charts.map((c) => <SavedChart key={c.id} id={c.id} to={`/reading/${c.reading_id}`} born={c.born} />)}</ul>
            </section>
            <div className="mt-8 flex flex-wrap gap-2">
              <Link href="/#start" className="btn btn-ink">{A.newChart}</Link>
              <form action="/auth/signout" method="post"><button type="submit" className="btn btn-tone">{A.signOut}</button></form>
            </div>
          </>
        ) : (
          <div className="grid gap-8 lg:grid-cols-2 lg:gap-20">
            <div>
              <h1 className="display">{A.title}</h1>
              <p className="mt-4 max-w-[42ch] text-[1.0625rem] text-soft">{hasAuth ? A.body : A.unavailable}</p>
              {(who.pro || who.blueprints.length > 0) && <p className="mt-4">{A.plan}: {live}</p>}
              {billing && <ManageBilling />}
            </div>
            {hasAuth && <SignIn next={q.next ?? '/account'} expired={q.error === 'link'} url={process.env.NEXT_PUBLIC_SUPABASE_URL!} anon={process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!} />}
          </div>
        )}
      </main>
      <Footer t={t} />
    </>
  )
}
