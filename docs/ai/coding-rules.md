# Corefix — AI Engineering & Coding Rules

> **Read this file before generating, editing, or refactoring any code.**
> It is the single source of truth for how code is written in this repo.
> Per-folder `SKILL.md` files add folder-specific detail on top of these rules.

These rules exist to ensure: scalability, maintainability, consistency, low
technical debt, predictable folder ownership, accessibility, and code that AI
agents and humans can extend safely.

**Goal: production-ready frontend architecture from day one.**

---

## 0. Project context (do not violate)

- **Stack:** Next.js 16 (App Router) · TypeScript (strict) · React 19 ·
  Tailwind v4 + shadcn/ui · TanStack Query v5 · Zustand v5 ·
  React Hook Form v7 + Zod v4 · Vitest + RTL + MSW · pnpm.
- **Design:** monochrome black/white (Vercel/Linear/GitHub aesthetic).
  Semantic color is allowed ONLY for severity (`--severity-*`) and
  notifications (`--toast-*`).
- **Architecture:** feature-first. Dependency direction is one-way:
  `app → features → (ui, lib, services)`. `ui/` is a leaf — it never imports
  `features/`, `services/`, or `store/`. Features never import each other's
  internals — only via a feature's public `index.ts`. This is enforced by an
  ESLint import-boundaries plugin; it is not advisory.
- **Auth seam:** `middleware.ts` and `AuthProvider` exist as STUBS
  (pass-through / always-authenticated). Real auth logic is wired in Phase 3.
  Do not "fix" these stubs — build against them.

---

## 1. Core engineering principles

### 1.1 Single Responsibility

Every file, hook, component, and utility has ONE clear responsibility.
UI renders · hooks orchestrate · services communicate · schemas validate ·
utils transform · api/ talks to the server.

### 1.2 DRY

If logic repeats 2+ times, extract it — utility, hook, constant, or component.
No copy-paste development.

### 1.3 Open / Closed

Components are extended without modification. Prefer variant systems, config
objects, mapping strategies, composition.

- BAD: `if (type === "admin") ...` scattered in JSX
- GOOD: `variantStyles[type]` / `<Button variant="admin" />`

### 1.4 Simplicity first

Prefer the simplest maintainable solution. Do NOT create abstractions before
they are needed. A reusable abstraction is justified only after reuse is
proven (used 2+ times).

---

## 2. TypeScript rules

- Strict TypeScript is mandatory. **NEVER use `any`.**
- Prefer inferred types; use explicit types for public APIs (component props,
  exported functions).
- One source of truth per type. Never redefine API response types by hand.
- Type ownership:
  - Shared cross-feature types → `src/types/`
  - Component-specific props → `ComponentName.types.ts`
  - Schema-derived types → `z.infer<typeof schema>`

---

## 3. Folder ownership

| Responsibility    | Layer / file                 |
| ----------------- | ---------------------------- |
| Rendering UI      | components                   |
| API communication | `api/<feature>.api.ts`       |
| Queries           | `api/<feature>.queries.ts`   |
| Mutations         | `api/<feature>.mutations.ts` |
| Query keys        | `api/query-keys.ts`          |
| Business logic    | hooks                        |
| Validation        | schemas (Zod)                |
| Formatting / pure | utils                        |
| Global UI state   | Zustand (`store/`)           |
| Server state      | TanStack Query               |
| Routing           | `app/`                       |

Never mix responsibilities across layers.

---

## 4. `ui/` layer rules

`ui/` is the design system. It must stay framework-light and
business-logic-free.

**`ui/` MUST NOT contain:** API calls, TanStack Query, business logic, auth
logic, Zustand store reads, feature-specific implementations.

**`ui/` MAY contain:** local interaction state — dropdown open state,
accordion state, hover/focus/animation state. This is presentation logic, not
business logic; use `useState` freely for it.

- `ui/` never imports from `features/`, `services/`, or `store/`. It is a leaf.
  If a `ui/` component needs app state, it is a CONTROLLED component — state
  comes in via props; a connector outside `ui/` supplies it.
- Reusable components live under `src/ui/` in category folders
  (`primitives/`, `forms/`, `data-display/`, `feedback/`, `overlay/`,
  `layout/`, `navigation/`). There is NO `ui/composite/` folder.

---

## 5. Client vs Server Components

- Default to **Server Components**.
- Add `"use client"` ONLY when the component uses: event handlers, `useState`,
  `useEffect`, refs, browser APIs, or client-runtime animations.
- Do not convert whole pages to client components unnecessarily. Push the
  `"use client"` boundary as deep as possible.
- A Server Component must NOT pass functions/event handlers as props to a
  Client Component (functions are not serializable). Create handlers inside a
  Client Component.

---

## 6. Component architecture

Components must be: small, composable, reusable, focused, accessible,
predictable.

- Prefer composition over inheritance.
  - BAD: `AdminButton extends Button`
  - GOOD: `<Button variant="admin" />`
- Size guidelines (NOT hard limits): UI component 200–300 lines, hook
  150–250, utility 100–150. If functionality genuinely belongs together,
  exceeding is acceptable. Do NOT split files artificially to hit a number.
- Split when responsibilities diverge, readability drops, or testing/navigation
  becomes confusing.

### Component structure

**Use judgment, not a blanket rule:**

- **Folder shape** — for complex / compound components, or components with a
  colocated test worth keeping:
  ```
  ComponentName/
  ├── ComponentName.tsx        # component
  ├── ComponentName.types.ts   # prop interface
  ├── ComponentName.test.tsx   # colocated test (Vitest + RTL)
  └── index.ts                 # barrel: re-exports component + types
  ```
- **Single flat file** — for small, simple components: `ComponentName.tsx`,
  types inline or in a small adjacent `.types.ts`, imported by path.
- Compound components keep subcomponents as sibling files in the same folder
  (`TableRow.tsx`, `TableCell.tsx`, `TableHeader.tsx`).
- PascalCase folders and files.
- NO single mega-barrel in `ui/` — per-component `index.ts` only (it preserves
  tree-shaking).

---

## 7. Naming

- Components → PascalCase: `LoginForm.tsx`, `SidebarUserRow.tsx`
- Hooks → camelCase starting with `use`: `useLoginForm.ts`
- Utilities → verb-based: `formatDate.ts`, `parseAuthError.ts`,
  `buildQueryParams.ts`

---

## 8. Styling

- Use Tailwind + semantic tokens + `cva` + `cn()`.
- **NEVER hardcode colors.** No `bg-black`, `text-red-500`, `#ffffff`,
  `bg-neutral-*`, or arbitrary hex/hsla values.
  - GOOD: `bg-primary`, `text-muted-foreground`, `bg-severity-critical`
- Semantic color is allowed ONLY for severity (`--severity-*`) and
  notification (`--toast-*`) tokens. Everything else is monochrome.
- Typography: never raw `<h1 className>`. Use the `Heading` / `Text` primitives.
- Extract repeated long utility chains into `cva` variants or reusable
  components.

---

## 9. Routing & config

- All page route paths go through `config/routes.ts`. NEVER hardcode URL
  strings — this keeps the future `[orgId]` segment a one-file change.
- All API endpoint paths go through a constants file (e.g.
  `features/<feature>/constants/<feature>.constants.ts`). NEVER inline endpoint
  strings — so a path change (`/login` → `/v2/login`) is a one-line edit.

---

## 10. Forms (React Hook Form + Zod)

- All forms use `react-hook-form` + `zod` + reusable field components.
- Validation belongs ONLY in Zod schemas (`schemas/`).
  - BAD: `if (!email.includes("@"))`
  - GOOD: `login.schema.ts`
- Split of responsibility:
  - **Component** — renders fields, displays validation errors, handles
    accessibility.
  - **Hook** (`useLoginForm` etc.) — form orchestration, submission, API calls,
    redirects, loading states.

---

## 11. Feature architecture

```
features/<feature>/
├── index.ts          # PUBLIC surface — the only allowed import path
├── components/        # feature-specific UI
├── hooks/             # business logic / orchestration
├── api/
│   ├── <feature>.api.ts          # raw API calls
│   ├── <feature>.queries.ts      # TanStack useQuery hooks
│   ├── <feature>.mutations.ts    # TanStack useMutation hooks (only if needed)
│   └── query-keys.ts             # centralized query-key factory
├── schemas/           # Zod schemas
├── store/             # feature-local Zustand (only if needed)
├── constants/
├── types/
└── utils/
```

`api/` is ONE folder containing the api/queries/mutations/keys files — NOT
separate top-level folders. Create `mutations.ts` only if the feature has
mutations.

---

## 12. State management

- **Zustand** — global UI state ONLY: sidebar, theme, auth session, workspace
  selection, global filters, global UI preferences, notifications.
- **TanStack Query** — ALL server data. Never store fetched server data,
  paginated tables, or API entities in Zustand.

---

## 13. TanStack Query

- Ownership: raw API → `api.ts`, queries → `queries.ts`, mutations →
  `mutations.ts`. Never mix.
- Query keys are centralized in `query-keys.ts`. Never inline
  `queryKey: ["users"]` repeatedly.

---

## 14. Error handling & async states

Every async flow must support: **loading · success · empty · error · retry.**

- Never silently fail. No empty `catch {}`.
- On error: log via the centralized logger AND surface to the user
  (notification / inline `Alert` / `ErrorState`).

---

## 15. Logging

- Use the centralized logger (`lib/logger.ts`). No raw `console.*` in
  production code.
- `logger.info()` / `logger.warn()` / `logger.error()`.

---

## 16. Accessibility (mandatory — now, not later)

Accessibility target: WCAG 2.1 AA.

Every interactive component MUST support:

- Keyboard navigation and visible focus states.
- Correct semantic elements — `<button type="button">`, never a clickable
  `<div>`.
- `aria-label` (or `aria-labelledby`) whenever the purpose is not clear from
  visible text content.
- `aria-*` state attributes where relevant (`aria-busy`, `aria-expanded`,
  `aria-current`, `aria-invalid`, `aria-live` for notifications).
- Screen-reader-correct roles.

Accessibility is a correctness requirement, not a polish item. An inaccessible
interactive component is a defect.

---

## 17. Testing

- Tools: Vitest + React Testing Library (+ MSW for API mocks).
- Business-critical components include unit, interaction, and validation tests.
- **Query priority:** select elements by ROLE, LABEL, then TEXT — the same way
  a user or screen reader finds them. This tests behavior, not implementation.
- `data-testid` is a LAST RESORT — use it only when an element genuinely
  cannot be selected by role/label/text. Do not add `data-testid` blanket
  across all elements; it litters markup and tests implementation detail.
- Doing accessibility properly (roles + labels) makes components testable for
  free — the same roles a screen reader uses are what RTL queries.

---

## 18. Performance

- Optimize for maintainability first. Do NOT prematurely optimize.
- Use `useMemo` / `useCallback` / `React.memo` only when render cost or
  reference stability genuinely matters (or profiling shows value).
- Avoid inline objects and unstable callbacks, especially inside mapped lists.

---

## 19. Imports

Import order:

1. React / Next
2. External libraries
3. Internal absolute imports (`@/...`)
4. Relative imports
5. Type imports

Cross-feature imports are allowed ONLY through a feature's public `index.ts`.

---

## 20. Security

- NEVER store tokens in `localStorage`.
- Never expose secrets in client code.
- Never trust frontend validation alone — assume backend validation is
  always required.

---

## 21. AI agent execution rules

Before generating code, the agent MUST:

1. **Search existing components.** Check `ui/` and the feature folder for
   reusable primitives before creating anything new. Do not duplicate Inputs,
   Buttons, Cards, Modals, FormFields, Loaders, Error states, Layout wrappers.
2. **Respect layer ownership** (section 3).
3. **Prefer reuse** — composition, variants, shared abstractions over
   copy-paste.
4. **Keep it scalable** — code should hold up across 50+ screens and multiple
   developers.
5. **Generate production-ready code** — no placeholders, fake implementations,
   or unfinished TODOs unless explicitly requested.
6. **Read the relevant folder's `SKILL.md`** if one exists, for
   folder-specific rules.

---

## 22. Final checklist (verify before completing any task)

- Is this reusable, or correctly NOT abstracted yet?
- Is logic separated from UI?
- Does this code belong in this layer?
- Is it accessible (roles, labels, keyboard, focus)?
- Is it TypeScript strict-safe (no `any`)?
- Does it follow existing patterns in the repo?
- Are colors semantic tokens only?
- Are routes/endpoints via config/constants, not hardcoded?
- Would another developer understand this in 6 months?
- Is this the simplest maintainable solution?

---

## Architecture goal

The codebase should feel predictable, modular, scalable, composable, easy to
navigate, easy to refactor, and easy for AI agents to extend safely.

**Consistency matters more than "perfect" architecture.**
