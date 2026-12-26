import 'server-only'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { svgPaths, xOf, yOf } from '@/components/movement/geometry'
import { COPY, type Lang } from '../copy'
import { UI_TEXT } from '../copy/ui'
import { stemElement } from '../engine/constants'
import type { ShareData } from '../share'

const file = (name: string) => readFile(join(process.cwd(), 'src/assets/fonts', name))
let loaded: Promise<{ name: string; data: Buffer; weight: 400 | 500; style: 'normal' }[]> | null = null
export const cardFonts = () =>
  (loaded ??= Promise.all([file('InstrumentSerif-Regular.ttf'), file('PlusJakartaSans-Medium.ttf'), file('NotoSerifSC-subset.ttf')]).then(([a, b, c]) => [
    { name: 'Serif', data: a, weight: 400 as const, style: 'normal' as const },
    { name: 'Sans', data: b, weight: 500 as const, style: 'normal' as const },
    { name: 'SC', data: c, weight: 400 as const, style: 'normal' as const },
  ]))

const PAPER = '#FAF8F4'
const INK = '#181715'
const SOFT = '#6B665E'
const RED = '#B85D3B'

function line(scores: number[], w: number, h: number, pad: number, mark: number, strands: number): string {
  const box = { w, h, pad, top: 20, bottom: h * 0.82 }
  const paths = svgPaths(scores, box, strands, 6)
  const cx = xOf(mark, box)
  const cy = yOf(scores[mark], box)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none">${paths
    .slice(1).map((d, i) => `<path d="${d}" stroke="${INK}" stroke-width="1.6" stroke-opacity="${(0.07 + 0.38 * (1 - (i + 1) / strands) ** 1.5).toFixed(3)}"/>`).join('')
  }<path d="${paths[0]}" stroke="${RED}" stroke-width="5" stroke-linejoin="round"/><circle cx="${cx}" cy="${cy}" r="15" fill="${RED}"/><circle cx="${cx}" cy="${cy}" r="6" fill="${PAPER}"/></svg>`
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
}

const IDLE = [47, 50, 58, 66, 58, 46, 40, 48, 62, 71, 63, 54]

const content = (d: ShareData) => {
  const element = stemElement(d.stem)
  const best = d.scores.indexOf(Math.max(...d.scores))
  const low = d.scores.indexOf(Math.min(...d.scores))
  return { head: COPY[d.lang].archetypes[element][d.climate], best, low, stem: COPY[d.lang].stems[d.stem], t: UI_TEXT[d.lang], c: COPY[d.lang] }
}

/** 9:16 story card, 1080 by 1920. Key content stays inside the area Stories leaves uncovered. */
export function StoryCard({ d }: { d: ShareData }) {
  const { head, best, low, stem, t, c } = content(d)
  const zh = d.lang === 'zh'
  const serif = zh ? 'SC' : 'Serif, SC'
  const sans = zh ? 'SC' : 'Sans, SC'
  return (
    <div style={{ width: 1080, height: 1920, display: 'flex', flexDirection: 'column', background: PAPER, color: INK, fontFamily: sans }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '210px 88px 0' }}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 40, color: SOFT }}>{t.share.cardLine}</div>
          <div style={{ fontSize: 40, marginTop: 8 }}>{`${stem.image}${zh ? '，' : ', '}${stem.name}`}</div>
        </div>
        <div style={{ fontFamily: 'SC', fontSize: 132, lineHeight: 1, color: RED, display: 'flex' }}>{d.stem}</div>
      </div>
      <div style={{ display: 'flex', padding: '84px 88px 0', fontFamily: serif, fontSize: zh ? 124 : 138, lineHeight: zh ? 1.2 : 1, letterSpacing: zh ? 0 : -3 }}>{head.name}</div>
      <div style={{ display: 'flex', padding: '36px 88px 0', fontFamily: serif, fontSize: zh ? 48 : 58, lineHeight: 1.25, color: SOFT }}>{head.theme}</div>
      <div style={{ display: 'flex', flexGrow: 1 }} />
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img src={line(d.scores, 1080, 520, 76, best, 40)} width={1080} height={520} />
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '22px 60px 0', fontSize: 28, color: SOFT }}>
        {t.months.map((x, i) => <div key={i} style={{ display: 'flex', width: 76, justifyContent: 'center', color: i === best ? '#9C4829' : SOFT }}>{zh ? String(i + 1) : x}</div>)}
      </div>
      <div style={{ display: 'flex', padding: '58px 88px 0' }}>
        {([[best, d.tides[best]], [low, d.tides[low]]] as const).map(([i, tide], n) => (
          <div key={n} style={{ display: 'flex', flexDirection: 'column', width: 452 }}>
            <div style={{ fontSize: 34, color: SOFT, display: 'flex' }}>{c.tides[tide].label}</div>
            <div style={{ fontFamily: serif, fontSize: 68, display: 'flex', marginTop: 4 }}>{t.monthsLong[i]}</div>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', padding: '64px 88px 190px', fontSize: 34, color: SOFT }}>joinflowplus.com</div>
    </div>
  )
}

/** 1200 by 630 link preview. Without data it is the site's own card. */
export function OgCard({ d, lang }: { d: ShareData | null; lang: Lang }) {
  const zh = (d?.lang ?? lang) === 'zh'
  const serif = zh ? 'SC' : 'Serif, SC'
  const t = UI_TEXT[d?.lang ?? lang]
  const x = d && content(d)
  const scores = d?.scores ?? IDLE
  const title = x ? x.head.name : t.landing.title.replace('\n', '')
  return (
    <div style={{ width: 1200, height: 630, display: 'flex', flexDirection: 'column', background: PAPER, color: INK, fontFamily: zh ? 'SC' : 'Sans, SC', position: 'relative' }}>
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img src={line(scores, 1200, 300, 80, scores.indexOf(Math.max(...scores)), 30)} width={1200} height={300} style={{ position: 'absolute', left: 0, bottom: 0 }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '50px 64px 0', fontSize: 26, color: SOFT }}>
        <div>{x ? t.share.cardLine : '2027'}</div><div>joinflowplus.com</div>
      </div>
      <div style={{ display: 'flex', padding: '26px 64px 0', maxWidth: x ? 1100 : 1060, fontFamily: serif, fontSize: x ? (zh ? 84 : 96) : zh ? 60 : 68, lineHeight: zh ? 1.25 : 1.02, letterSpacing: zh ? 0 : -1.5 }}>{title}</div>
      {x && <div style={{ display: 'flex', padding: '14px 64px 0', fontFamily: serif, fontSize: zh ? 32 : 38, color: SOFT }}>{x.head.theme}</div>}
    </div>
  )
}
