import { ImageResponse } from 'next/og'
import { cardFonts, StoryCard } from '@/lib/server/card'
import { decodeShare } from '@/lib/share'

export const runtime = 'nodejs'

export async function GET(req: Request) {
  const d = decodeShare(new URL(req.url).searchParams.get('c') ?? '')
  if (!d) return new Response('Not found', { status: 404 })
  return new ImageResponse(<StoryCard d={d} />, {
    width: 1080, height: 1920, fonts: await cardFonts(),
    headers: { 'cache-control': 'public, max-age=86400, s-maxage=31536000', 'content-disposition': 'inline; filename="my-2027-movement.png"' },
  })
}
