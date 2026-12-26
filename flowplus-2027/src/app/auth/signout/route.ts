import { NextResponse } from 'next/server'
import { userDb } from '@/lib/server/db'

export async function POST() {
  await (await userDb())?.auth.signOut({ scope: 'local' })
  return new NextResponse(null, { status: 303, headers: { location: '/account' } })
}
