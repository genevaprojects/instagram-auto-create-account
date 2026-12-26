import { NextResponse } from 'next/server'
import { userDb } from '@/lib/server/db'
import { env } from '@/lib/server/env'

/** Only paths on this site. "//host" and "/\host" would leave it. */
const safe = (next: string | null) => (next && /^\/(?![/\\])[\w\-/?=&.]*$/.test(next) ? next : '/account')

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams
  const code = q.get('code')
  const db = await userDb()
  const { error } = db && code ? await db.auth.exchangeCodeForSession(code) : { error: true }
  return NextResponse.redirect(`${env.siteUrl}${error ? '/account?error=link' : safe(q.get('next'))}`)
}
