import { ImageResponse } from 'next/og'
import { cardFonts, OgCard } from '@/lib/server/card'
import { decodeShare } from '@/lib/share'

export const runtime = 'nodejs'

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams
  return new ImageResponse(<OgCard d={decodeShare(q.get('c') ?? '')} lang={q.get('lang') === 'zh' ? 'zh' : 'en'} />, {
    width: 1200, height: 630, fonts: await cardFonts(), headers: { 'cache-control': 'public, max-age=86400, s-maxage=31536000' },
  })
}
