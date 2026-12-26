'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { useUi } from './providers'

export function SignIn({ next, expired, url, anon }: { next: string; expired: boolean; url: string; anon: string }) {
  const { t } = useUi()
  const A = t.auth
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'busy' | 'sent' | 'failed'>('idle')
  const back = () => `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`
  const db = () => createBrowserClient(url, anon)

  const send = async (e: FormEvent) => {
    e.preventDefault()
    setState('busy')
    const { error } = await db().auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: back() } })
    setState(error ? 'failed' : 'sent')
  }
  const google = async () => {
    const { error } = await db().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: back() } })
    if (error) setState('failed')
  }
  if (state === 'sent') return <p role="status" className="panel self-start p-6 text-[1.0625rem]">{A.sent(email.trim())}</p>
  return (
    <form onSubmit={send} className="panel self-start p-5 sm:p-7">
      {expired && <p role="alert" className="mb-4 font-medium text-accent-text">{A.linkFailed}</p>}
      <label htmlFor="email" className="label">{A.email}</label>
      <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="field" />
      <button type="submit" disabled={state === 'busy'} className="btn btn-ink mt-3 w-full">{state === 'busy' ? A.sending : A.send}</button>
      <button type="button" onClick={google} className="btn mt-2 w-full bg-tone-2">{A.google}</button>
      {state === 'failed' && <p role="alert" className="mt-3 text-sm font-medium text-accent-text">{A.failed}</p>}
    </form>
  )
}

export function SavedChart({ id, to, born }: { id: string; to: string; born: string }) {
  const { t } = useUi()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const remove = async () => {
    setBusy(true)
    await fetch('/api/charts', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chart: id }) }).catch(() => null)
    router.refresh()
    setBusy(false)
  }
  return (
    <li className="flex items-center justify-between gap-3 border-t border-hair py-2">
      <Link href={to} className="flex min-h-11 grow items-center font-medium">{t.auth.born} {born}</Link>
      <button type="button" onClick={remove} disabled={busy} className="min-h-11 rounded-full px-4 text-soft hover:bg-tone hover:text-ink disabled:opacity-50">{t.auth.remove}</button>
    </li>
  )
}

export function ManageBilling() {
  const { t } = useUi()
  const [failed, setFailed] = useState(false)
  const open = async () => {
    const r = await fetch('/api/stripe/portal', { method: 'POST' }).then((x) => x.json() as Promise<{ url?: string }>).catch(() => ({ url: undefined }))
    if (r.url) location.assign(r.url)
    else setFailed(true)
  }
  return (
    <>
      <button type="button" onClick={open} className="link mt-2">{t.auth.manage}</button>
      {failed && <p role="alert" className="text-sm font-medium text-accent-text">{t.error.title}</p>}
    </>
  )
}
