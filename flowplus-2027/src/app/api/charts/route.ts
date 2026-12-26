import { currentUser, userDb } from '@/lib/server/db'
import { json, readJson } from '@/lib/server/request'
import { openBirth } from '@/lib/server/seal'

export const runtime = 'nodejs'

export async function POST(req: Request) {
  const user = await currentUser()
  if (!user) return json({ error: 'sign-in' }, 401)
  const { id } = await readJson(req)
  if (typeof id !== 'string' || !openBirth(id)) return json({ error: 'not-found' }, 404)
  const { error } = await (await userDb())!.from('y27_charts').insert({ user_id: user.id, reading_id: id })
  // 23505: already saved, which is what they asked for.
  if (error && error.code !== '23505') {
    console.error('save chart', error.message)
    return json({ error: 'server' }, 500)
  }
  return json({ saved: true })
}

export async function DELETE(req: Request) {
  const user = await currentUser()
  if (!user) return json({ error: 'sign-in' }, 401)
  const { chart } = await readJson(req)
  if (typeof chart !== 'string') return json({ error: 'not-found' }, 404)
  const { error } = await (await userDb())!.from('y27_charts').delete().eq('id', chart).eq('user_id', user.id)
  if (error) return json({ error: 'server' }, 500)
  return json({ removed: true })
}
