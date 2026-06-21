# Thinkpiece — Critical-Thinking Essay Check

A SaaS web app for assessing learning in students aged 13–16. A public, animated
landing page explains the tool; signed-in teachers paste an essay, the app
generates 4–5 **Bloom's Taxonomy** critical-thinking questions tailored to it,
the student answers, and the app returns scored AI feedback on their reasoning.

- **Frontend:** React via Next.js (App Router)
- **Auth:** [Clerk](https://clerk.com) — public landing, the assessor sits behind sign-in
- **AI:** Claude through the **Vercel AI Gateway** (structured output via the AI SDK)
- **Stateless** — no database; each assessment is one-and-done

## Routes & layout

```
app/page.tsx                     Public animated landing (hero, methodology, rubric, CTAs)
app/components/GlyphBackground.tsx  Canvas: drifting education/maths glyphs (the animated bg)
app/app/layout.tsx               Server gate — redirects signed-out users to /sign-in
app/app/page.tsx                 The assessor: 3-stage flow (input → answering → results)
app/sign-in/[[...sign-in]]       Clerk <SignIn />
app/sign-up/[[...sign-up]]       Clerk <SignUp />
middleware.ts                    clerkMiddleware (provides auth context + route matching)
app/api/questions/route.ts       Essay → 4–5 Bloom's questions   (auth-gated, generateObject)
app/api/evaluate/route.ts        Answers → scored feedback         (auth-gated, generateObject)
lib/schemas.ts                   Zod schemas the model must conform to
lib/ai.ts                        Model id + Bloom levels
lib/pdf.ts                       Client-side PDF report builder (jsPDF, lazy-loaded)
```

**Auth gating is enforced two ways:** `middleware.ts` runs Clerk on every request,
and `app/app/layout.tsx` plus an `auth()` check in each API route reject signed-out
users (307 → /sign-in for pages, 401 for the APIs). The explicit server checks are
the reliable layer — don't rely on middleware `auth.protect()` alone.

The input screen also carries an **About** section explaining the methodology
(Bloom's Taxonomy) and the **scoring rubric** (0–5 per answer; Emerging →
Advanced overall). The results screen has a **Download PDF report** button that
produces a teacher-ready report (overview, strengths/next-steps, per-question
scores + feedback, and the original essay as an appendix). jsPDF is dynamically
imported so it stays out of the initial bundle.

The model never returns free-form JSON we have to parse — `generateObject` forces
it to match the Zod schemas in `lib/schemas.ts`, so the UI always gets valid data.

## Run locally

1. `npm install`
2. Copy `.env.local.example` → `.env.local` and add an **AI Gateway API key**
   (Vercel dashboard → AI Gateway → API Keys).
3. **Clerk keys are optional for `next dev`:** leave them blank and Clerk runs in
   *keyless mode* (a temporary instance you can claim). Add real keys from
   [dashboard.clerk.com](https://dashboard.clerk.com) → API Keys to use your own app.
4. `npm run dev` → open http://localhost:3000

> Without the AI Gateway key, the UI loads but the two AI calls return an error
> banner. Keyless mode covers auth locally.

## Deploy

Push to a Vercel project.

- **Clerk keys are required for the production build.** `next build` statically
  prerenders pages and will fail with *"Missing publishableKey"* if they're absent
  (keyless mode is dev-only). Set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and
  `CLERK_SECRET_KEY` (plus the `NEXT_PUBLIC_CLERK_SIGN_IN_URL` etc. from
  `.env.local.example`) in the Vercel project's environment variables.
- The AI Gateway needs no env var in production — OIDC handles it. Set `AI_MODEL`
  only to change the model tier.
- **Read-aloud uses ElevenLabs.** Set `ELEVENLABS_API_KEY` (key scoped to *Text to
  Speech* only) in the Vercel env to enable it; optionally `ELEVENLABS_VOICE_ID` /
  `ELEVENLABS_MODEL_ID`. If unset, read-aloud falls back to the browser voice.
  TTS runs server-side via `app/api/tts/route.ts`, so the key never reaches the client.

> Never run `next build` while `next dev` is running on the same checkout — the
> build rewrites `.next` and corrupts the dev server (module-not-found / missing
> manifest errors). Stop dev first, or build in a separate clone.

## Notes for teachers

- Questions are weighted toward the higher Bloom's levels (analyse / evaluate /
  create) — at most one lower-level question per essay.
- Feedback assesses *thinking*, not spelling or grammar.
- The footer makes clear this supports, not replaces, a teacher's judgement.
