# Contributing

## Prerequisites

- Node.js 22+
- pnpm 9+

## Setup

```bash
cp .env.example .env.local
pnpm install
pnpm dev
```

## Development workflow

```bash
pnpm dev        # start Next.js dev server
pnpm test       # run Vitest in watch mode
pnpm lint       # ESLint + tsc
pnpm build      # production build
```

## Commit convention

This repo uses [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add X
fix: correct Y
chore: update deps
docs: improve README
test: add coverage for Z
refactor: simplify W
```

A `commit-msg` hook validates the message format automatically.

## Branching

- Branch from `main`
- Name branches `feat/…`, `fix/…`, `chore/…`
- Open a PR against `main`

## Code style

- Prettier formats on save (via lint-staged on commit)
- ESLint enforces layer boundaries — `app → features → ui|lib|services|config|hooks|types`
- No cross-layer imports in the wrong direction

## Adding a new feature

1. Create `src/features/<name>/` with `types/`, `schemas/`, `api/`, `components/`, `index.ts`
2. Add MSW handlers in `src/test/msw/handlers/<name>.ts`
3. Register handlers in `src/test/msw/server.ts`
4. Write queries tests in `src/features/<name>/api/<name>.queries.test.tsx`
