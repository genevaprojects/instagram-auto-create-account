import 'server-only'
import { createHmac } from 'node:crypto'

const get = (name: string) => process.env[name]?.trim() || undefined

const host = get('VERCEL_ENV') === 'production' ? get('VERCEL_PROJECT_PRODUCTION_URL') : get('VERCEL_URL')

export const env = {
  siteUrl: (get('NEXT_PUBLIC_SITE_URL') ?? (host ? `https://${host}` : 'http://localhost:3000')).replace(/\/$/, ''),
  supabaseUrl: get('NEXT_PUBLIC_SUPABASE_URL'),
  supabaseKey: get('NEXT_PUBLIC_SUPABASE_ANON_KEY'),
  serviceKey: get('SUPABASE_SERVICE_ROLE_KEY'),
  stripeKey: get('STRIPE_SECRET_KEY'),
  stripeWebhook: get('STRIPE_WEBHOOK_SECRET'),
  prices: {
    blueprint: get('STRIPE_PRICE_BLUEPRINT_2027'),
    monthly: get('STRIPE_PRICE_PRO_MONTHLY'),
    annual: get('STRIPE_PRICE_PRO_ANNUAL'),
  },
  anthropicKey: get('ANTHROPIC_API_KEY'),
  anthropicModel: get('ANTHROPIC_MODEL'),
  /** Opens every paid view for local work. Ignored on a production deployment. */
  devUnlock: get('DEV_UNLOCK') === 'true' && get('VERCEL_ENV') !== 'production',
}

export const hasAuth = Boolean(env.supabaseUrl && env.supabaseKey)
/** AI writing needs both, so the model is always a choice made in settings. */
export const hasAi = Boolean(env.anthropicKey && env.anthropicModel)
export const hasDatabase = Boolean(env.supabaseUrl && env.serviceKey)

function secret(): string {
  const s = get('READING_SECRET')
  if (s && s.length >= 32) return s
  if (process.env.NODE_ENV === 'production') {
    throw new Error('READING_SECRET is missing or shorter than 32 characters. See .env.example.')
  }
  return 'local-development-only-secret-never-used-in-production'
}

/** One master secret, a separate key per purpose. */
export const keyFor = (purpose: string) => createHmac('sha256', secret()).update(purpose).digest()
export const mac = (purpose: string, text: string) => createHmac('sha256', keyFor(purpose)).update(text).digest()
