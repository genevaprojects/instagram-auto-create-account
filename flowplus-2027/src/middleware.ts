import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'

export async function middleware(req: NextRequest) {
  const lang = req.nextUrl.searchParams.get('lang')
  const pick = lang === 'en' || lang === 'zh' ? lang : null
  if (pick) req.cookies.set('lang', pick)
  let res = NextResponse.next({ request: req })

  // Keep a signed-in session fresh. Everybody else passes straight through.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (url && key && req.cookies.getAll().some((c) => /^sb-.*-auth-token/.test(c.name))) {
    const db = createServerClient(url, key, {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll(list) {
          for (const { name, value } of list) req.cookies.set(name, value)
          res = NextResponse.next({ request: req })
          for (const { name, value, options } of list) res.cookies.set(name, value, options)
        },
      },
    })
    await db.auth.getUser()
  }
  if (pick) res.cookies.set('lang', pick, { path: '/', maxAge: 31536000, sameSite: 'lax' })
  return res
}

export const config = { matcher: ['/((?!_next/|api/og|api/card|api/stripe/webhook|fonts/|icons/|.*\\.(?:png|svg|ico|js|webmanifest|txt|xml)$).*)'] }
