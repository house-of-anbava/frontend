# starter-frontend

A production-ready Next.js 16 frontend starter kit. Generic and product-agnostic — rename, rebrand, and ship.

## Table of contents

1. [Tech stack](#tech-stack)
2. [Prerequisites](#prerequisites)
3. [Quick start](#quick-start)
4. [Project structure](#project-structure)
5. [Environment variables](#environment-variables)
6. [API contract](#api-contract)
7. [Layer architecture](#layer-architecture)
8. [UI components](#ui-components)
9. [Feature modules](#feature-modules)
10. [Data fetching](#data-fetching)
11. [Forms](#forms)
12. [Testing](#testing)
13. [Theming](#theming)
14. [Deployment](#deployment)
15. [Adapting for your product](#adapting-for-your-product)

---

## Tech stack

| Concern             | Library                                    |
| ------------------- | ------------------------------------------ |
| Framework           | Next.js 16 (App Router)                    |
| Language            | TypeScript 5                               |
| UI                  | React 19 + React Compiler                  |
| Styling             | Tailwind v4 + PostCSS                      |
| Component variants  | CVA (class-variance-authority)             |
| Headless primitives | Radix UI                                   |
| Server state        | TanStack Query v5                          |
| Client state        | Zustand                                    |
| Forms               | React Hook Form + Zod                      |
| Dark mode           | next-themes                                |
| Icons               | Lucide React                               |
| Testing             | Vitest + Testing Library + MSW v2          |
| Linting             | ESLint (with boundaries plugin) + Prettier |
| Git hooks           | Husky + lint-staged + commitlint           |
| Package manager     | pnpm                                       |

---

## Prerequisites

- Node.js 22+
- pnpm 9+

---

## Quick start

```bash
cp .env.example .env.local
# fill in NEXT_PUBLIC_API_URL and NEXT_PUBLIC_APP_URL

pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Project structure

```
src/
├── app/                  # Next.js App Router
│   ├── (public)/         # Header + Footer layout
│   │   ├── page.tsx      # Home
│   │   └── items/        # Public item pages (ISR)
│   └── (admin)/          # DashboardShell layout
│       └── admin/items/  # Admin CRUD
├── features/             # Domain feature modules
│   └── items/
│       ├── api/          # TanStack Query hooks + server fetch
│       ├── components/   # Feature-specific components
│       ├── schemas/      # Zod form schemas
│       └── types/        # TypeScript types
├── ui/                   # Generic UI primitives
│   ├── primitives/       # Button, Spinner
│   ├── feedback/         # Skeleton, ErrorState, Toast
│   ├── data-display/     # Table, EmptyState
│   ├── forms/            # Input, Textarea, FormField, FileUpload
│   ├── overlay/          # Dialog
│   └── navigation/       # DashboardShell
├── services/api/         # HTTP client, error taxonomy, server fetch
├── store/                # Zustand stores
├── providers/            # React context providers
├── config/               # Env + constants
├── lib/                  # Utilities (cn, seo, logger)
├── hooks/                # Shared custom hooks
├── types/                # Shared TypeScript types
└── test/                 # Test setup + MSW server + handlers
```

---

## Environment variables

| Variable                | Required | Default                 | Description                               |
| ----------------------- | -------- | ----------------------- | ----------------------------------------- |
| `NEXT_PUBLIC_API_URL`   | Yes      | `http://localhost:8787` | Backend base URL                          |
| `NEXT_PUBLIC_APP_URL`   | No       | —                       | Canonical site URL (used in SEO metadata) |
| `NEXT_PUBLIC_MEDIA_URL` | No       | —                       | CDN base URL for uploaded assets          |
| `NEXT_PUBLIC_SITE_NAME` | No       | `Starter App`           | Site name used in `<title>` and OG tags   |

All variables are validated at startup via Zod in `src/config/env.ts`. An invalid value throws immediately — no silent failures.

---

## API contract

### Success

```json
{ "success": true, ...data }
```

Lists:

```json
{ "success": true, "data": [...], "total": 100, "page": 1, "limit": 20 }
```

### Error

```json
{ "success": false, "error": "Human message", "code": "NOT_FOUND" }
```

| Code               | HTTP status |
| ------------------ | ----------- |
| `VALIDATION_ERROR` | 400         |
| `UNAUTHENTICATED`  | 401         |
| `TOKEN_EXPIRED`    | 401         |
| `FORBIDDEN`        | 403         |
| `NOT_FOUND`        | 404         |
| `CONFLICT`         | 409         |
| `RATE_LIMITED`     | 429         |
| `SERVER_ERROR`     | 500         |

---

## Layer architecture

ESLint `boundaries` enforces a strict one-way dependency graph:

```
app → features → ui | lib | services | config | hooks | types
```

Lower layers cannot import from higher layers. Violations are lint errors.

---

## UI components

All generic components live in `src/ui/` and are layer-independent.

| Component                 | Location                       |
| ------------------------- | ------------------------------ |
| `Button`                  | `ui/primitives/Button`         |
| `Spinner`                 | `ui/primitives/Spinner`        |
| `Skeleton`                | `ui/feedback/Skeleton`         |
| `ErrorState`              | `ui/feedback/ErrorState`       |
| `Toast` / `ToastViewport` | `ui/feedback/Toast`            |
| `EmptyState`              | `ui/data-display/EmptyState`   |
| `Table` family            | `ui/data-display/Table`        |
| `Input`                   | `ui/forms/Input`               |
| `Textarea`                | `ui/forms/Textarea`            |
| `FormField`               | `ui/forms/FormField`           |
| `FileUpload`              | `ui/forms/FileUpload`          |
| `Dialog` family           | `ui/overlay/Dialog`            |
| `DashboardShell`          | `ui/navigation/DashboardShell` |

---

## Feature modules

Each feature lives in `src/features/<name>/` and owns:

- `types/` — TypeScript interfaces
- `schemas/` — Zod schemas for forms
- `api/` — query keys, TanStack Query hooks, server fetch helpers
- `components/` — UI components that use the feature's data

The `items` feature is a complete reference implementation.

---

## Data fetching

**Server Components (ISR / SSR)** use `src/services/api/server.ts`:

```ts
import { serverFetch } from "@/services/api/server";
const data = await serverFetch("/web/items", { revalidate: 60, tags: ["items"] });
```

**Client Components** use TanStack Query hooks from the feature module:

```ts
const { data, isLoading } = useItemsList();
```

---

## Forms

Forms use React Hook Form + Zod:

```tsx
const methods = useForm<ItemFormValues>({ resolver: zodResolver(itemSchema) });
```

Wrap fields with `<FormField name="..." label="...">` for automatic error display.

---

## Testing

```bash
pnpm test          # watch mode
pnpm test -- --run # single run (CI)
```

MSW v2 intercepts all HTTP calls. Add handlers in `src/test/msw/handlers/` and register them in `src/test/msw/server.ts`.

---

## Theming

Light and dark tokens are defined in `src/app/globals.css` using CSS custom properties and oklch colors. Dark mode uses the `dark` class (driven by `next-themes`).

To change the primary color, update `--color-primary` and `--color-primary-foreground` in both the `:root` and `.dark` blocks.

---

## Deployment

```bash
pnpm build  # production build
pnpm start  # production server
```

The app is a standard Next.js application and deploys to any Node.js host (Vercel, Fly.io, Railway, self-hosted).

Required environment variables must be set at build time for `NEXT_PUBLIC_*` variables.

---

## Site settings

Site settings (brand, contact, social links, colour palette) are loaded at build
time from the backend and cached for 60 seconds (ISR). The site never breaks when
the API is unreachable — it falls back to the values in `src/content/site.ts`.

### API shape

```
GET {NEXT_PUBLIC_API_URL}/web/site-settings
→ 200 { success: true, settings: SiteSettings }
```

```ts
SiteSettings = {
  brand:   { name: string; tagline: string }
  contact: { phone?, whatsapp?, email?, instagram?, address?, mapUrl? }
  social:  { youtube?, facebook? }              // optional object
  theme:   { light: ThemePalette; dark: ThemePalette }
  updated_at?: string
}

ThemePalette = {   // all values must be #RRGGBB
  background, surface, text, muted, border, primary, accent
}
```

The full Zod schema lives in `src/services/site-settings.ts`.

### Fallback behaviour

On **any** failure (network error, timeout >3 s, non-2xx status, body that fails
Zod validation), `getSiteSettings()` returns `fallbackSiteSettings` from
`src/content/site.ts`. Nothing in the UI is conditional on a successful API call.

### How colours are applied

`buildThemeCss` (`src/lib/theme.ts`) maps the 7 theme tokens to all CSS custom
properties declared in `globals.css`. The layout renders the resulting string as an
inline `<style id="hoa-theme">` server-side — before `<body>` — so there is no
colour flash on first load. If any token fails hex validation the whole palette is
rejected and the fallback CSS variables from `globals.css` take effect.

### Testing locally

```bash
# Start dev server — uses fallback when backend is not running
pnpm dev

# Point at a real backend
NEXT_PUBLIC_API_URL=https://api.house-of-anbava.com pnpm dev

# Force-revalidate the cached settings in a running Next.js instance
# (requires a revalidation endpoint wired to revalidateTag("site-settings"))
```

---

## Adapting for your product

See [STARTER_NOTES.md](./STARTER_NOTES.md) for a checklist of everything to change:

1. Set environment variables
2. Add authentication (follow `// TODO(auth)` markers)
3. Replace branding in `constants.ts` and `globals.css`
4. Rename or copy the `items` feature module for your domain model
5. Configure file uploads
6. Add observability
