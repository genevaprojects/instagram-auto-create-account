import type { Metadata } from 'next'
import { DocPage } from '@/components/DocPage'
import { PRIVACY } from '@/lib/copy/pages'
import { getLang } from '@/lib/server/request'

export async function generateMetadata(): Promise<Metadata> {
  const d = PRIVACY[await getLang()]
  return { title: `${d.title} | Flow+`, description: d.intro, alternates: { canonical: '/privacy' } }
}

export default function Page() {
  return <DocPage doc={PRIVACY} />
}
