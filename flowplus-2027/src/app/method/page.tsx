import type { Metadata } from 'next'
import { DocPage } from '@/components/DocPage'
import { METHOD } from '@/lib/copy/pages'
import { getLang } from '@/lib/server/request'

export async function generateMetadata(): Promise<Metadata> {
  const d = METHOD[await getLang()]
  return { title: `${d.title} | Flow+`, description: d.intro, alternates: { canonical: '/method' } }
}

export default function Page() {
  return <DocPage doc={METHOD} />
}
