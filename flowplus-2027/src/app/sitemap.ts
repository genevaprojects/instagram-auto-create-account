import type { MetadataRoute } from 'next'
import { env } from '@/lib/server/env'

export default function sitemap(): MetadataRoute.Sitemap {
  const languages = { en: `${env.siteUrl}/?lang=en`, 'zh-Hans': `${env.siteUrl}/?lang=zh` }
  return [{ url: env.siteUrl, alternates: { languages } }, { url: `${env.siteUrl}/method` }, { url: `${env.siteUrl}/privacy` }]
}
