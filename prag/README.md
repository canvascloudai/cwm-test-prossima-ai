# prag — PO-to-Project agentic system

Standalone app for Prag Industries' RMPU supply operations: a received Indian
Railways PO (or a Modification Advice, MA) becomes a project with lots, master
data, collected documents, autofilled templates, and a tracked amendment
history — with a human approving **every single database write**.

Spec: prossima-ai/Beta-App-ProssimaAI#341. Plan artifact:
`.scratch/prag-rmpu/PLAN.md` in the monorepo.

## The governing invariant

LLM nodes only ever produce **proposals** (typed `pending_actions` rows with
per-field source quotes). Exactly one component — the Executor — writes to
domain tables, and only what the operator approved. Approval-before-write is an
architectural property, not a prompt.

## Setup

The app needs its own Postgres (kept separate from the dust dev stack):

```bash
docker run -d --name prag-db \
  -e POSTGRES_USER=prag -e POSTGRES_PASSWORD=prag -e POSTGRES_DB=prag \
  -p 127.0.0.1:5434:5432 postgres:16-alpine
```

```bash
cd prag
npm install
cp .env.example .env   # adjust if needed
npm run dev            # serves http://127.0.0.1:3300
```

## Commands

| Command            | What it does                    |
| ------------------ | ------------------------------- |
| `npm run dev`      | dev server with watch (tsx)     |
| `npm run build`    | tsc build to `dist/`            |
| `npm start`        | run the built app               |
| `npm run typecheck`| strict `tsc --noEmit`           |
| `npm test`         | vitest run                      |

## Status

Ticket-by-ticket delivery is tracked on the monorepo tracker (#342–#356, label
`ready-for-agent`). This repo's shared rules (`CODING_RULES.md`) apply; the app
mirrors the dust idioms (`Result`, `assertNever`, zod validation, pino logger)
in `src/shared/` and `src/config.ts`.
