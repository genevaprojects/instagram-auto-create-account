import 'server-only'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { env, hasAuth, hasDatabase } from './env'

/** Bypasses row level security. Server only, never pass a client-supplied user id to it. */
let admin: SupabaseClient | null = null
export function adminDb(): SupabaseClient | null {
  if (!hasDatabase) return null
  admin ??= createClient(env.supabaseUrl!, env.serviceKey!, { auth: { persistSession: false, autoRefreshToken: false } })
  return admin
}

/** Acts as the signed-in person, under row level security. */
export async function userDb() {
  if (!hasAuth) return null
  const jar = await cookies()
  return createServerClient(env.supabaseUrl!, env.supabaseKey!, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(list) {
        try {
          for (const { name, value, options } of list) jar.set(name, value, options)
        } catch {
          // Server components cannot write cookies. The middleware refreshes the session.
        }
      },
    },
  })
}

export interface Person { id: string; email: string | null }

export async function currentUser(): Promise<Person | null> {
  const jar = await cookies()
  // Most visitors are not signed in. Do not call Supabase for them.
  if (!hasAuth || !jar.getAll().some((c) => /^sb-.*-auth-token/.test(c.name))) return null
  const db = await userDb()
  const { data } = await db!.auth.getUser()
  return data.user ? { id: data.user.id, email: data.user.email_confirmed_at ? (data.user.email ?? null) : null } : null
}

const memory = new Map<string, { hits: number; until: number }>()

/** True while the caller is inside the limit. Falls back to this process when there is no database. */
export async function withinLimit(bucket: string, limit: number, seconds: number): Promise<boolean> {
  const db = adminDb()
  if (db) {
    const { data, error } = await db.rpc('y27_hit_rate_limit', { p_bucket: bucket, p_limit: limit, p_seconds: seconds })
    if (!error) return data === true
    console.error('rate limit', error.message)
  }
  const now = Date.now()
  if (memory.size > 5000) for (const [k, v] of memory) if (v.until < now) memory.delete(k)
  const m = memory.get(bucket)
  const next = m && m.until > now ? { ...m, hits: m.hits + 1 } : { hits: 1, until: now + seconds * 1000 }
  memory.set(bucket, next)
  return next.hits <= limit
}
