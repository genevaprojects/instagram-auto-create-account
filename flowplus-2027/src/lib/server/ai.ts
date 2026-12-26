import 'server-only'
import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import { AiFullShape, AiPreviewShape, checkFull, checkPreview, type AiFull, type AiPreview, type Scope } from '../reading/ai-shape'
import { monthFact, sayMeets, yearFacts, yearMeetKey } from '../reading/words'
import { ENGINE_VERSION, readMonths, readYear } from '../engine/year'
import { COPY, type Lang } from '../copy'
import type { Chart } from '../engine/chart'
import { env, hasAi, mac } from './env'
import { adminDb } from './db'

const YEAR = 2027
/** Bump when the instructions change, so older cached text is not reused. */
const PROMPT_VERSION = 1

/** One-way and free of birth details: two people with the same pillars share a reading. */
export const chartHash = (c: Chart) =>
  mac('chart', JSON.stringify([ENGINE_VERSION, PROMPT_VERSION, c.pillars, c.decade?.pillar ?? null])).toString('hex').slice(0, 40)

const SYSTEM = `You write the 2027 year-ahead reading for Flow+, a personal timing app based on BaZi (Four Pillars).
The chart has already been calculated. You turn it into guidance a busy, sceptical adult can use this week.

Voice: calm, specific, warm, plain. A sharp friend who happens to read charts. Short sentences. Talk to the reader as "you".

Rules
- Use only the facts in the input. Never recalculate, never add pillars, dates, clashes or scores that are not there.
- "draft" fields are the house version of each text. Keep their meaning and direction, and make them fit this one chart.
- Match the mood of the score: "open" is encouraging, "mixed" is balanced, "heavy" is careful and always offers a next step.
- Advice is concrete: things to start, ask for, finish, schedule or decline.
- Nothing is fixed or guaranteed. Write "good for", "favours", "expect", never "will happen".
- No fear. No mention of death, illness, divorce, lawsuits, disaster or bad luck. No medical, legal or investment advice.
- No horoscope language: no cosmic energy, universe, destiny, zodiac animals as personality, no exclamation marks.
- Chinese technical terms appear only in brackets and only when they add something. Most sentences need none.
- No em dashes or en dashes. No emoji, no markdown.
- Do not open several items the same way.

Length
- summary: 2 to 3 sentences, at most 55 words (or 100 Chinese characters).
- themes: exactly 3, in the order given. Title at most 5 words (or 10 characters). Body at most 38 words (or 70 characters).
- areas: one or two sentences each, at most 24 words (or 45 characters).
- months: all 12, in order. Title at most 5 words (or 10 characters). Body at most 32 words (or 60 characters). launch and avoid: one sentence each, at most 22 words (or 40 characters).`

const LANGUAGE: Record<Lang, string> = {
  en: 'Write in modern international English.',
  zh: 'Write in natural Simplified Chinese (简体中文), as a native writer would phrase it. Do not translate from English. Use 你, not 您.',
}

function facts(chart: Chart, scope: Scope, lang: Lang) {
  const c = COPY[lang]
  const year = readYear(chart)
  const base = {
    pillars: chart.pillars,
    dayMaster: { ...chart.dayMaster, image: c.stems[chart.dayMaster.stem].image },
    elementsPercent: chart.elements,
    strength: chart.strength,
    helpfulElement: chart.helpful,
    drainingElement: chart.draining,
    tenYearCycle: chart.decade && chart.decade.pillar.stem + chart.decade.pillar.branch,
    year2027: { pillar: '丁未', climate: year.climate, headline: c.archetypes[chart.dayMaster.element][year.climate] },
  }
  if (scope === 'preview') {
    const notes = yearFacts(chart, year.stemGod, year.meets, lang)
    const drafts = [c.families[year.stemFamily], c.yearMeets[yearMeetKey(year.meets)], c.helpful[chart.helpful]]
    return {
      ...base,
      themes: drafts.map((draft, i) => ({ basis: notes[i], draft })),
      areas: Object.fromEntries(Object.entries(year.areas).map(([k, v]) =>
        [k, { climate: v.climate, score: v.score, draft: c.areas[k as keyof typeof c.areas][v.climate] }])),
    }
  }
  return {
    ...base,
    months: readMonths(chart).map((m) => ({
      month: m.month, score: m.score, tide: c.tides[m.tide].label, basis: monthFact(chart, m, lang), contacts: sayMeets(m.meets, lang),
      draft: { title: c.gods[m.god].title, body: c.gods[m.god].body, launch: c.gods[m.god].launch, avoid: c.gods[m.god].avoid },
    })),
  }
}

let client: Anthropic | null = null

async function write(chart: Chart, scope: Scope, lang: Lang): Promise<AiPreview | AiFull | null> {
  client ??= new Anthropic({ apiKey: env.anthropicKey, maxRetries: 1, timeout: 240_000 })
  const res = await client.beta.messages.parse({
    model: env.anthropicModel!,
    max_tokens: scope === 'full' ? 16000 : 8000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
    output_config: {
      effort: scope === 'full' ? 'medium' : 'low',
      format: scope === 'full' ? betaZodOutputFormat(AiFullShape) : betaZodOutputFormat(AiPreviewShape),
    },
    messages: [{
      role: 'user',
      content: `${LANGUAGE[lang]}\nWrite the ${scope === 'full' ? 'twelve months' : 'summary, three themes and four areas'} for this chart.\n\n${JSON.stringify(facts(chart, scope, lang))}`,
    }],
  })
  if (res.stop_reason !== 'end_turn') {
    console.warn('reading not finished', scope, res.stop_reason)
    return null
  }
  return scope === 'full' ? checkFull(res.parsed_output) : checkPreview(res.parsed_output)
}

const running = new Map<string, Promise<AiPreview | AiFull | null>>()

export async function cachedReading(chart: Chart, scope: Scope, lang: Lang): Promise<AiPreview | AiFull | null> {
  const db = adminDb()
  if (!db) return null
  const { data, error } = await db.from('y27_readings').select('content')
    .match({ chart_hash: chartHash(chart), lang, year: YEAR, scope }).maybeSingle()
  if (error) console.error('reading cache', error.message)
  return data ? (scope === 'full' ? checkFull(data.content) : checkPreview(data.content)) : null
}

/** Cache first, then the model. Null means: keep the written copy that is already on screen. */
export async function aiReading(chart: Chart, scope: Scope, lang: Lang): Promise<AiPreview | AiFull | null> {
  const hit = await cachedReading(chart, scope, lang)
  if (hit || !hasAi) return hit
  const key = `${chartHash(chart)}:${scope}:${lang}`
  let job = running.get(key)
  if (!job) {
    job = write(chart, scope, lang)
      .then(async (content) => {
        if (!content) return null
        const { error } = (await adminDb()?.from('y27_readings').upsert(
          { chart_hash: chartHash(chart), lang, year: YEAR, scope, model: env.anthropicModel!, content },
          { onConflict: 'chart_hash,lang,year,scope' },
        )) ?? { error: null }
        if (error) console.error('reading cache write', error.message)
        return content
      })
      .catch((e: unknown) => {
        console.error('reading failed', scope, e instanceof Error ? e.message : e)
        return null
      })
      .finally(() => running.delete(key))
    running.set(key, job)
  }
  return job
}
