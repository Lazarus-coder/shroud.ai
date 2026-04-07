# Shroud Fiction Studio

Shroud is a continuity-first long-form fiction studio built with Next.js App Router for Vercel deployment. It helps a writer move from project setup to plan generation, chapter drafting, continuity validation, and manuscript export without treating the novel as one giant chat transcript.

## Implemented Vertical Slice

- Email/password authentication with Auth.js credentials
- Project creation for title, premise, world, background, style, chapter count, and target chapter length
- Story plan generation with:
  - story brief
  - act structure
  - chapter outline
  - character seed profiles
  - world rules
  - initial plot threads
- Sequential chapter generation through the inspectable pipeline:
  - `plan -> assemble context -> write -> extract state -> validate -> update -> persist`
- Persistent structured canon in Postgres through Drizzle
- Continuity warning storage and display
- Markdown and TXT manuscript export, with optional Vercel Blob upload when `BLOB_READ_WRITE_TOKEN` is configured

## Stack

- Next.js 16 App Router
- TypeScript
- Tailwind CSS v4
- shadcn/ui
- Auth.js (`next-auth@beta`)
- Neon/Postgres + Drizzle ORM
- Vercel AI SDK
- OpenAI and Anthropic provider abstraction
- Vercel Blob for export storage
- Zod validation

## Project Structure

```text
src/
  app/
    (auth)/
    (app)/
    api/
  components/
    auth/
    layout/
    project/
    workspace/
    ui/
  lib/
    ai/
    auth/
    db/
    export/
    orchestration/
    projects/
    validation/
  drizzle/
    schema/
```

## Environment Variables

Copy `.env.example` to `.env.local` and fill in the values:

```bash
cp .env.example .env.local
```

Required for normal runtime:

- `DATABASE_URL`
- `AUTH_SECRET`
- One AI path:
  - `OPENAI_API_KEY` with `AI_PROVIDER=openai`
  - `ANTHROPIC_API_KEY` with `AI_PROVIDER=anthropic`

Optional:

- `BLOB_READ_WRITE_TOKEN`
- `NEXT_PUBLIC_APP_URL`
- `LOG_LEVEL`
- `AI_PLANNER_MODEL`
- `AI_WRITER_MODEL`
- `AI_STRUCTURED_MODEL`

Notes:

- The AI model env vars accept either provider-prefixed IDs like `openai/gpt-5.4` or raw provider IDs.
- If Blob is not configured, exports still work as local downloads from the browser.

## Local Setup

1. Install dependencies.

```bash
npm install
```

2. Create `.env.local`.

```bash
cp .env.example .env.local
```

3. Push the schema to your Postgres database.

```bash
npm run db:push
```

4. Start the development server.

```bash
npm run dev
```

## Drizzle Commands

```bash
npm run db:generate
npm run db:push
npm run db:studio
```

## Verification

The current implementation passes:

```bash
npm run typecheck
npm run lint
npm run build
```

## Architecture Notes

- The database-backed story state is treated as canon.
- Stable canon and derived chapter state are persisted separately.
- Each chapter stores:
  - plan metadata
  - assembled context package
  - extracted state JSON
  - continuity report JSON
- Derived state tables are rebuilt from persisted chapter state when a chapter is regenerated, which keeps the canon inspectable and avoids hidden in-memory drift.

## Main Routes

- `/`
- `/sign-in`
- `/sign-up`
- `/projects`
- `/projects/[projectId]`

Core API routes live under `src/app/api/**`.

## Next Steps

- Add scene-level generation and editing
- Add richer continuity heuristics and stronger regeneration controls across later chapters
- Add usage dashboards and model tier controls in the UI
- Add collaborative project support
