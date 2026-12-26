import type { MetadataRoute } from 'next'
import { env } from '@/lib/server/env'

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: ['/', '/api/og'], disallow: ['/api/', '/account', '/auth/'] }, sitemap: `${env.siteUrl}/sitemap.xml` }
}
