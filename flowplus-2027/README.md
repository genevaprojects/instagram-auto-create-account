# Flow+ 2027

A mobile-first web app that turns a birth date into a 2027 Year Ahead reading: real BaZi Four Pillars, a twelve-month movement line, and plain advice. English and 简体中文, light and dark, installable.

## Run it

```bash
npm install
cp .env.example .env.local   # then fill READING_SECRET
npm run dev
```

It works with only `READING_SECRET` set. Supabase, Stripe and AI each switch on when their variables are present. To see the paid screens locally, add `DEV_UNLOCK=true`.

```bash
npm run typecheck && npm test && npm run build
```

## How it fits together

| Part | Where |
| --- | --- |
| Engine: pillars, elements, 2027 months, days, two-chart comparison | `src/lib/engine` |
| Written copy, both languages | `src/lib/copy` |
| What a reader is allowed to see | `src/lib/reading/view.ts` |
| Links, database, Stripe, AI, share cards | `src/lib/server` |
| Movement line (canvas) | `src/components/movement` |
| Tables | `supabase/migrations/001_init.sql` |

- **Reading links** hold the birth details encrypted, so nothing is stored for guests. Anyone with a reading link can open that reading. Shared cards use a separate code with no birth details in it.
- **Locked months** are removed on the server. They are never sent to the browser and hidden there.
- **AI text** is written once per chart, language and year, checked for fear, promises and medical or legal claims, then cached. If anything fails, the written copy shows. The birth date, time and city are never sent to the AI.
- **Calculation rules**: the year turns at 立春 and months at the solar terms, to the minute. The day changes at 00:00. True solar time is used when a city is given. With no birth time there are three pillars. With no city, Kuala Lumpur is assumed and the reading says so.

## What is free and what is paid

| | Free | Blueprint (one payment) | Pro (monthly or yearly) |
| --- | --- | --- | --- |
| Headline, themes, line, life pillars, share card | Yes | Yes | Yes |
| Months in detail | January to March | All 12 | All 12 |
| Key dates and Today's Pulse | - | Yes | Yes |
| Charts covered | Any | One birth date | Every chart |
| Partner and co-founder check | - | - | Yes |

An active Flow+ membership counts as Pro.

## Go live

### 1. Supabase (the Flow+ project)

1. Run `supabase/migrations/001_init.sql` in the SQL editor, on staging first. It only adds tables that start with `y27_`, and it is safe to run twice.
2. Authentication > URL Configuration: add `https://YOUR-SITE/auth/callback` to the redirect URLs. Do not change the existing Site URL.
3. Google sign-in uses the provider already set up in the project.

The app reads `subscriptions` and `birth_profiles` from Flow+ and never writes to them.

### 2. Stripe

1. Create one one-time price and two recurring prices. The paywall shows the amounts Stripe returns.
2. Add a webhook to `https://YOUR-SITE/api/stripe/webhook` with these events:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `charge.refunded`
3. Turn on the customer portal, so members can cancel.

Payments are tagged `app: flowplus-2027`. Events without the tag are ignored, so this webhook can sit next to the Flow+ one.

### 3. Vercel

1. Import the repository and set **Root Directory** to `flowplus-2027`.
2. Add the variables from `.env.example`.
3. Give it its own address, for example `2027.joinflowplus.com`, and set `NEXT_PUBLIC_SITE_URL` to it.

## Fonts

Instrument Serif, Plus Jakarta Sans and Noto Serif SC, all under the SIL Open Font License (`public/fonts/OFL.txt`). Share cards use a cut-down Chinese font, `src/assets/fonts/NotoSerifSC-subset.ttf`. A test fails if new card copy needs a character it does not have.
