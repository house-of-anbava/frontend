# Corefix — Application Flow

## 1. Document Purpose

This document is the source of truth for how the Corefix frontend actually
behaves — entry points, authentication, workspace context, routing,
navigation, projects, billing, state, and error/fallback behavior — as
verified against the running implementation, not assumed from file names or
prior documentation.

It is a **discovery document**, not a test plan. No test cases, coverage
targets, or code changes are included here. Where behavior could not be
verified with confidence, it is explicitly marked under
[§25 Unknown / Requires Confirmation](#25-unknown--requires-confirmation)
rather than guessed.

## 2. Source of Truth

Built by direct inspection of the repository (`c:\Users\traqe\frontend`),
cross-checked against:

- [`docs/context/workspace-flow.md`](./workspace-flow.md) — authoritative for
  workspace-specific detail; this document references it rather than
  duplicating it.
- [`docs/ai/coding-rules.md`](../ai/coding-rules.md) — the team's written
  engineering rules, checked against actual behavior in
  [§24](#24-documentation-vs-implementation).
- No `flow.md` exists anywhere in the repository (checked at the root and via
  a repository-wide search). It is not referenced further in this document.

All behavioral claims below were traced through the actual source (three
passes: architecture discovery, execution-path tracing, and a verification
pass that re-challenged the first two). File paths are given for every
non-trivial claim so a reader can verify directly.

## 3. Application Architecture

**Stack**: Next.js 16 (App Router) · React 19 · TypeScript (strict) ·
Zustand v5 · TanStack Query v5 · Zod v4 · React Hook Form v7 · Tailwind v4.

**Layering** (one-way, enforced by an ESLint `boundaries` plugin per
`docs/ai/coding-rules.md`): `app/` (routing) → `features/*` (business logic)
→ `ui/`, `lib/`, `services/` (leaves — never import from `features/`).
Features only import each other through a feature's public `index.ts`.
`src/services/api/apiClient.ts` is the one sanctioned exception (reads
`useAuthStore` for the workspace header), marked with an explicit
eslint-disable comment.

**Composition root**: [`src/app/layout.tsx`](../../src/app/layout.tsx)
(Server Component, hosts `ThemeProvider` to avoid a React 19 hydration issue
with `next-themes`) →
[`src/app/providers.tsx`](../../src/app/providers.tsx):

```
PostHogProvider
  → QueryProvider          (TanStack Query client)
    → TooltipProvider
      → AuthProvider        (auth status context)
```

**Auth enforcement is entirely client-side today.**
[`src/middleware.ts`](../../src/middleware.ts) is a literal no-op
(`matcher: []`) — the access token lives in `localStorage`, not a cookie, so
there is nothing for server middleware to read yet. Route protection is done
by two client components (`RequireAuth`, `RedirectIfAuthenticated`) gated on
an in-memory `AuthContext` status.

**Data flow**: every network call goes through one client,
[`src/services/api/apiClient.ts`](../../src/services/api/apiClient.ts),
which injects `Authorization` + `X-WORKSPACE-ID` headers and wraps every call
in a refresh-retry interceptor
([`src/services/api/interceptors.ts`](../../src/services/api/interceptors.ts)).
Every response is validated against a Zod schema at the feature's `api.ts`
boundary before it reaches a hook or component.

```
Next.js App (App Router, route groups: (auth) / (dashboard) / (dev))
   ↓
Providers (PostHog → QueryClient → Tooltip → AuthProvider)
   ↓
Route guards (RequireAuth / RedirectIfAuthenticated) — client-side only
   ↓
DashboardShellConnector — workspace resolution, nav, top bar (dashboard routes only)
   ↓
Feature modules (auth, workspaces, projects, billing, entitlements, members, integrations, …)
   ↓
Hooks → TanStack Query (queries/mutations) → feature api.ts
   ↓
apiClient (auth header + X-WORKSPACE-ID + refresh interceptor)
   ↓
Backend
   ↓
Zod validation → Query cache → UI
```

## 4. High-Level Application Flow

```mermaid
flowchart TD
    A["Entry ('/')"] --> B{Auth status}
    B -->|unauthenticated| C["/login, /signup"]
    B -->|authenticated| D["Resolve workspace slug"]
    C --> E["Login / Signup submit"]
    E --> F["OTP or activation-link verification"]
    F --> G["handleAuthSuccess()"]
    G --> D
    D --> H["/{workspaceId}/projects (default landing)"]
    H --> I["Dashboard shell: sidebar + top bar"]
    I --> J["Feature pages: Overview, Projects, AI Security, Members, SBOM, ..."]
    J --> K["Project → build detail"]
```

## 5. Application Entry Points

| Entry point                        | File                                                                                                                                                                | What happens                                                                                                                                                                                                                                                                                                   |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                                | [`src/app/page.tsx`](../../src/app/page.tsx)                                                                                                                        | Renders nothing (`return null`); waits for `AuthProvider` status, then redirects: unauthenticated → `/login`; authenticated → resolves the user's workspace slug (store → cross-tab slug-map reverse lookup → `getWorkspace()` fetch → `DEFAULT_WORKSPACE_ID` last resort) and replaces to `/{slug}/projects`. |
| `/login`, `/signup`                | [`src/app/(auth)/login/page.tsx`](<../../src/app/(auth)/login/page.tsx>), [`.../signup/page.tsx`](<../../src/app/(auth)/signup/page.tsx>)                           | Wrapped by `RedirectIfAuthenticated`; render `LoginForm`/`SignupForm`.                                                                                                                                                                                                                                         |
| `/verify-otp`                      | [`src/app/(auth)/verify-otp/page.tsx`](<../../src/app/(auth)/verify-otp/page.tsx>)                                                                                  | 6-digit OTP entry, reads `?email=` from the query string.                                                                                                                                                                                                                                                      |
| `/check-email`, `/auth/activate`   | [`src/app/(auth)/check-email/page.tsx`](<../../src/app/(auth)/check-email/page.tsx>), [`.../auth/activate/page.tsx`](<../../src/app/(auth)/auth/activate/page.tsx>) | Email-link (non-OTP) verification path — see §6.3.                                                                                                                                                                                                                                                             |
| `/auth/oauth/callback`             | [`src/app/(auth)/auth/oauth/callback/page.tsx`](<../../src/app/(auth)/auth/oauth/callback/page.tsx>)                                                                | Google/GitHub OAuth code exchange, and the GitHub Marketplace app-install landing page. Whitelisted in `RedirectIfAuthenticated`'s `BYPASS_PATHS` so it works even for already-authenticated users.                                                                                                            |
| `/{workspaceId}/projects`          | [`src/app/(dashboard)/[workspaceId]/projects/page.tsx`](<../../src/app/(dashboard)/[workspaceId]/projects/page.tsx>)                                                | Default authenticated landing page (`routes.home`).                                                                                                                                                                                                                                                            |
| `/projects` (no workspace segment) | [`src/app/(dashboard)/projects/page.tsx`](<../../src/app/(dashboard)/projects/page.tsx>)                                                                            | **Redirect shim**, not dead code — resolves the caller's own workspace and replaces to `/{slug}/projects`, preserving the query string. Exists for shared links that don't know the user's workspace slug (e.g. `?drawer=cicd&...`).                                                                           |
| `/billing`                         | [`src/app/(dashboard)/billing/page.tsx`](<../../src/app/(dashboard)/billing/page.tsx>)                                                                              | Dual-purpose: normal billing dashboard, and the DodoPayments checkout-callback landing page (discriminated by `status`/`payment_id` query params). Workspace-agnostic.                                                                                                                                         |
| `/integrations`                    | [`src/app/(dashboard)/integrations/page.tsx`](<../../src/app/(dashboard)/integrations/page.tsx>)                                                                    | Dual-purpose: integrations dashboard, and the git-provider OAuth callback landing page (discriminated by `error`/`reason` query params). Workspace-agnostic.                                                                                                                                                   |
| `/settings/integrations`           | [`src/app/settings/integrations/page.tsx`](../../src/app/settings/integrations/page.tsx)                                                                            | Slack/Teams OAuth callback landing page. Sits **outside** the `(dashboard)` route group entirely — no `RequireAuth`, no dashboard shell. Kept brief here per current scope; see §8 and §23.                                                                                                                    |

## 6. Authentication Flow

### 6.1 Login

[`src/features/auth/hooks/useAuth.ts`](../../src/features/auth/hooks/useAuth.ts)
(`mode: "login"`): form validated with `loginSchema`
([`schemas/login.schema.ts`](../../src/features/auth/schemas/login.schema.ts))
→ `useEmailAuthMutation` → `POST /web/auth/email` with `{ email }` → backend
responds with `{ type: "otp" | "activation", message }` → user sees a
"Check your email" toast → routed via `getEmailAuthRedirect()`
([`utils/handleEmailAuthResponse.ts`](../../src/features/auth/utils/handleEmailAuthResponse.ts)):
`type === "otp"` → `/verify-otp?email=...`; `type === "activation"` →
`/check-email?email=...`. **The verification path (OTP vs. email-link) is
decided by the backend response, not hardcoded per login/signup mode** — see
§25 for the open question of exactly which flows trigger which type in
practice.

### 6.2 Signup

Same hook, `mode: "signup"`: form validated with `signupSchema` (adds
`accepted_terms`), same `POST /web/auth/email` with `{ email,
accepted_terms }`, same response-type branching as login.

### 6.3 OTP / Verification

Two independent verification paths exist, both converging on the same
success handler:

**OTP path** —
[`useVerifyOtp.ts`](../../src/features/auth/hooks/useVerifyOtp.ts): 6-digit
input, auto-submits when all digits are filled. `POST` via
`useVerifyOtpMutation` → `AUTH_ENDPOINTS.VERIFY_OTP`
(`/web/auth/verify-otp`). Failure handling is explicit and typed
(`OtpApiError`):

- HTTP 404 → "no active code" → `status: "expired"`.
- HTTP 401 → wrong code; the remaining-attempts count is **parsed out of the
  error message string** (`/(\d+) attempts? remaining/`) — not a structured
  field. `attemptsLeft === 0` → `status: "expired"` ("too many failed
  attempts, request a new code"); otherwise shows the error and shakes the
  input.
- Resend: `useResendOtpMutation`, gated by a 5-minute client-side countdown
  (`RESEND_SECONDS = 300`).
- On success → `handleAuthSuccess(result, router, { skipRedirect: true,
queryClient })` (see §6.5).

**Email-link (activation) path** —
[`useActivateAccount.ts`](../../src/features/auth/hooks/useActivateAccount.ts):
fires once on mount using a `?token=` query param, `POST
/web/auth/activate`. HTTP 401 → `status: "expired"` (backend returns the
associated email so the UI can offer a resend); HTTP 400 → `status:
"invalid"` (bad/already-used token). On success → same
`handleAuthSuccess(..., { skipRedirect: true })` call as the OTP path.

### 6.4 OAuth

[`useOAuthCallback.ts`](../../src/features/auth/hooks/useOAuthCallback.ts)
handles Google/GitHub login **and** the GitHub Marketplace app-install flow,
via two effects that are mutually exclusive on `authStatus`:

- **Unauthenticated + `code` in URL** → `useExchangeOAuthCodeMutation` →
  `POST /web/auth/exchange-code` → `handleAuthSuccess`, with an
  `onBeforeRedirect` hook that — only if `installation_id` is also present —
  polls `POST /web/integrations/github` before the final redirect, showing a
  "syncing" UI state.
- **Already authenticated + `installation_id` in URL, no `code`** (a
  logged-in user re-installing/reconfiguring the GitHub App from Marketplace)
  → skips re-authentication entirely, polls the same integration endpoint
  directly, then redirects to the integration's origin workspace or via
  `redirectToPlatform`.

A `returnUrl` stashed in `sessionStorage` (`dt.returnTo`, set by `useAuth`'s
OAuth handler before the hard redirect to the provider) is read and cleared
here, then passed through to `handleAuthSuccess`.

### 6.5 Authentication Success

Every login/OTP/activation/OAuth path converges on
[`handleAuthSuccess.ts`](../../src/features/auth/utils/handleAuthSuccess.ts),
in this exact order:

```
1. useAuthStore.setSession(token, user)          — store token + user, persist to localStorage
2. resolveWorkspaceForLogin(user)                  — 3-step fallback chain, see workspace-flow.md
3. getBillingWorkspace()                           — prime billing-plan cache; failure is caught and logged, non-fatal
4. options.onBeforeRedirect(orgSlug)  [optional]    — e.g. GitHub Marketplace sync (§6.4)
5. markAuthenticated()                             — AuthContext status → "authenticated"
6. redirect: returnUrl (if same-origin) else redirectToPlatform(router)
```

Note the ordering: **workspace resolution happens before the auth status
flips to "authenticated"**, so `RequireAuth`-gated pages never render before
a workspace slug exists.

### 6.6 Session Restoration

[`AuthProvider.tsx`](../../src/providers/AuthProvider.tsx)'s
`getInitialStatus()` runs synchronously on mount: if a (non-expired) token is
present in `localStorage`, status starts as `"authenticated"` immediately —
no loading flash for a returning user. There is **no active silent-refresh
call**; a fully-written silent-refresh `useEffect` exists in the file but is
entirely commented out, consistent with there being no refresh-token
endpoint (see §6.8).

### 6.7 Logout

[`useLogout.ts`](../../src/features/auth/hooks/useLogout.ts): `POST
/web/auth/logout` to invalidate the session server-side (failure here is
logged but **does not block** local cleanup) → always calls
`forceLogout("user")`
([`src/services/auth/force-logout.ts`](../../src/services/auth/force-logout.ts)):

```
clearAllTokens()                — clears the access token AND calls
                                   localStorage.clear() + sessionStorage.clear()
                                   (everything, not just auth-prefixed keys)
useAuthStore.clearSession()     — resets Zustand auth state in memory
markUnauthenticated()           — AuthContext status → "unauthenticated"
addNotification(...)            — "Signed out" toast
window.location.replace('/login')  — HARD navigation (not router.push),
                                       guaranteeing a full in-memory state reset
                                       (React tree, TanStack cache, Zustand — everything)
```

### 6.8 Authentication Expiry

**Implemented behavior** — no refresh token exists. Every `apiClient` call
is wrapped by `withRefresh()`
([`src/services/api/interceptors.ts`](../../src/services/api/interceptors.ts)):

```
TOKEN_EXPIRED (from backend) → refreshAccessToken()
    → getRefreshToken() in src/services/auth/token.ts unconditionally returns null
    → refresh always throws "No refresh token available"
    → forceLogout("expired")   — full cleanup + hard redirect to
                                   /login?returnUrl=<current path>
AUTH_ERROR → forceLogout("expired") immediately, no refresh attempt
FORBIDDEN_ERROR → shows an "Access denied" toast and RE-THROWS the error;
                  does NOT clear the session or log the user out, despite
                  the underlying function being named forceLogout
                  (reason: "forbidden" returns early before the cleanup
                  steps — see src/services/auth/force-logout.ts)
```

So in practice: **any expired-token response results in an immediate,
unconditional logout and a fresh login is required.** This matches the
confirmed product decision (no refresh-token flow). The token's actual
lifetime is not frontend-enforced — it is whatever `exp` claim the backend
issues in the JWT, decoded client-side only to pre-emptively treat a token as
expired before sending it (`isTokenExpired()` in `token.ts`). A code comment
there states an assumed **14-day** lifetime; this does not match the
product-stated **~7-day** target and is flagged in
[§24](#24-documentation-vs-implementation) rather than resolved here.

## 7. Workspace Flow

Workspace behavior in full detail — resolution priority, storage split,
switching sequence, rename/delete flows, `X-WORKSPACE-ID` precedence — is
documented in [`docs/context/workspace-flow.md`](./workspace-flow.md) and
was independently re-verified against the implementation during this pass;
it is accurate with two small drifts noted below. This section gives only
the summary needed to place workspace behavior in the overall application
flow, plus the corrections found.

### 7.1 Workspace Resolution

Three-step fallback on login
([`workspaceResolver.ts`](../../src/features/workspaces/utils/workspaceResolver.ts)):
`GET /account/workspaces` → else `GET /workspaces/list` (own org, else
`list[0]`) → else the org UUID decoded from the JWT. Always writes to the
auth store before returning, regardless of which step succeeded.

### 7.2 Default Workspace

`DEFAULT_WORKSPACE_ID = "ws-default"`
([`src/config/constants.ts`](../../src/config/constants.ts)) is a
**last-resort literal fallback**, used only if every resolution step in
§7.1 fails (e.g. on the root `/` entry point, or `redirectToPlatform` when
neither `orgSlug` nor a `slugMap` match exists). It is not a real workspace.

### 7.3 Multiple Workspaces

`useWorkspacesList()`
([`workspaces.queries.ts`](../../src/features/workspaces/api/workspaces.queries.ts))
returns every workspace the user owns or was invited to. The sidebar
workspace switcher and the mismatch-resolution effect both consume this same
cached list. Zero-workspace and single-workspace cases are handled by the
same code paths as multi-workspace (list length 0 vs. 1 vs. N is not special
cased beyond the delete flow explicitly checking `remaining.length === 0` →
redirect to `/login`).

### 7.4 Workspace Switching

Selecting a workspace strips project/build/branch path segments and the
query string (they belong to the old workspace and would 404 in the new
one), then navigates; the actual `activeOrgId` update and query-cache purge
happen in the **mismatch-resolution effect on the new page**, not before
navigating — an inline code comment records that doing it earlier caused
requests to fire with the wrong org id. Full detail:
`docs/context/workspace-flow.md` → "Workspace Rename Flow" /
"URL Slug Mismatch Resolution."

### 7.5 Workspace Persistence

| Data                                                    | Storage          | Scope                                                            |
| ------------------------------------------------------- | ---------------- | ---------------------------------------------------------------- |
| `dt.at` (access token)                                  | `localStorage`   | shared across tabs                                               |
| `dt.user` (workspaceId/userId/userEmail)                | `localStorage`   | shared across tabs                                               |
| `dt.slugMap` (org name/slug → org_id)                   | `localStorage`   | shared across tabs                                               |
| `dt.workspace` (workspace object, orgSlug, activeOrgId) | `sessionStorage` | **per-tab** — so two tabs can view different orgs simultaneously |

### 7.6 Workspace-Aware Routes

All `/{workspaceId}/...` routes under `(dashboard)/[workspaceId]`. The
segment is resolved to an `org_id` via `slugMap`, then used as the
`X-WORKSPACE-ID` header value for every request made while on that page.

### 7.7 Workspace-Agnostic Routes

`WORKSPACE_AGNOSTIC_SEGMENTS`
([`src/config/constants.ts`](../../src/config/constants.ts)): `usage`,
`billing`, `account`, `api-keys`, `integrations` — **5 segments**.
`docs/context/workspace-flow.md`'s narrative text emphasizes "4" pages
(`/usage /billing /account /api-keys`); `integrations` is a 5th entry present
in the actual code set and not called out in that doc's prose (its own table
elsewhere does list it once). Flagged in §24.

### 7.8 X-WORKSPACE-ID

Resolved on every request in
[`apiClient.ts`](../../src/services/api/apiClient.ts):

```
X-WORKSPACE-ID = slugMap[urlSlug] ?? slugMap[slugify(urlSlug)] ?? activeOrgId ?? workspace?.org_id
```

**The URL wins over store state when both exist and disagree** — this is
deliberate (per code comments) so a mid-navigation workspace switch can't
send a request scoped to the workspace being left. The header is sent on
**every** request, including on workspace-agnostic routes, using whatever
workspace is currently active in the store — this is intentional (plan/
entitlement lookups need it everywhere), matching
`docs/context/workspace-flow.md`'s stated reasoning exactly.

### 7.9 Workspace Isolation

Frontend correctness here is a **UX/consistency mechanism, not a security
boundary**. The client computes which workspace a request is "for," but
actual data isolation is enforced server-side by whatever the backend does
with the bearer token + `X-WORKSPACE-ID` header — the frontend has no way to
prevent a maliciously modified header from being sent, and does not claim
to. `canManageWorkspace.ts`
([`src/features/workspaces/utils/canManageWorkspace.ts`](../../src/features/workspaces/utils/canManageWorkspace.ts))
explicitly states in its own comment: _"Backend authorization for these
actions isn't enforced yet"_ — i.e. the client-only "owner can rename/delete"
check is presently cosmetic, not authoritative.

### 7.10 Workspace Errors/Fallbacks

See `docs/context/workspace-flow.md` for the full mismatch-resolution
priority order; summarized in §18 (Error/Fallback Flows) of this document.

## 8. Routing Map

| Route                                                                                                          | Category                          | Auth                                | Workspace                                | Notes                                                                                                                                                                |
| -------------------------------------------------------------------------------------------------------------- | --------------------------------- | ----------------------------------- | ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/login`, `/signup`, `/check-email`, `/auth/activate`, `/verify-otp`, `/auth/error`                            | Public                            | `RedirectIfAuthenticated`           | none                                     |                                                                                                                                                                      |
| `/auth/oauth/callback`                                                                                         | Public (special)                  | `RedirectIfAuthenticated`, bypassed | none                                     | Only bypass path — handles already-authenticated Marketplace installs                                                                                                |
| `/{workspaceId}/overview`                                                                                      | Authenticated, workspace-aware    | `RequireAuth`                       | required (URL)                           |                                                                                                                                                                      |
| `/{workspaceId}/projects`, `.../[projectId]/[branch]/[buildId]`, `.../[projectId]/no-scan`                     | Authenticated, workspace-aware    | `RequireAuth`                       | required (URL)                           | See §11–12                                                                                                                                                           |
| `/{workspaceId}/findings`                                                                                      | Authenticated, workspace-aware    | `RequireAuth`                       | required (URL)                           | **Static stub page** — "Phase 1 replaces this stub"; currently commented out of the sidebar nav array                                                                |
| `/{workspaceId}/members`, `/api-drift`, `/har-recording`, `/labs`, `/sbom`, `/security-center`, `/ai-security` | Authenticated, workspace-aware    | `RequireAuth`                       | required (URL)                           |                                                                                                                                                                      |
| `/{workspaceId}/billing-v2-demo`                                                                               | **Temporary/demo**                | `RequireAuth`                       | required (URL)                           | Explicitly self-labeled "TEMPORARY DEMO PAGE — not linked from routes.ts, not part of the product... To remove: delete this file." Not linked from any nav. See §23. |
| `/usage`, `/billing`, `/account`, `/api-keys`, `/integrations`                                                 | Authenticated, workspace-agnostic | `RequireAuth`                       | not in URL (active workspace from store) | See §7.7                                                                                                                                                             |
| `/projects` (no `[workspaceId]`)                                                                               | Special / route shim              | `RequireAuth`                       | resolves then redirects                  | Real, not dead — preserves query string for shared links                                                                                                             |
| `/settings/integrations`                                                                                       | Special / OAuth callback          | **none**                            | **none**                                 | Outside `(dashboard)` entirely — no shell, no guard. Out of scope for deep analysis per current instructions; flagged here only for routing completeness.            |
| `/(dev)/sandbox`                                                                                               | Development-only                  | none                                | none                                     | Dev playground, `(dev)` route group                                                                                                                                  |
| `/`                                                                                                            | Special                           | resolves then redirects             | resolves then redirects                  | See §5                                                                                                                                                               |
| `not-found.tsx`, `(dashboard)/error.tsx`, `(dashboard)/loading.tsx`, `global-error.tsx`                        | System                            | N/A                                 | N/A                                      | Next.js file-convention boundaries                                                                                                                                   |

**Dead/unused route config**: `routes.dashboard.projects.detail(projectId)`
is defined in `src/config/routes.ts` but has no corresponding page file and
no call sites anywhere in the codebase — real project navigation always
resolves to either `noScan(...)` or the `[branch]/[buildId]` build page, never
a plain project-overview page.

## 9. Dashboard / Shell Flow

```
(dashboard)/layout.tsx
  └─ RequireAuth
       loading        → centered spinner inside the shell's <main> area
       unauthenticated → toast + redirect to /login?returnUrl=...
       authenticated   → render DashboardShellConnector
            └─ DashboardShellConnector (src/app/(dashboard)/_dashboard-shell-connector.tsx)
                 - workspaceIdFromPath(pathname) — "" on workspace-agnostic routes
                 - mismatch-resolution effect (see §7.10 / workspace-flow.md)
                 - navReady = Boolean(activeWorkspaceId || activeOrgId || workspace)
                 - builds primaryNav / developerToolsNav / secondaryNav
                      (each item's `disabled` = !navReady — no other gating, see §10)
                 - resolves top-bar slot by literal pathname-segment match:
                      isProjectDetail → ProjectDetailTopBar
                      isSbomRoute     → SbomTopBar
                      isAiSecurityRoute → AiSecurityTopBar
                      else            → undefined (page renders its own header)
                 - workspace switch/rename/delete dialogs and full-screen
                   loading overlay (isWorkspaceSwitching) live here
```

The `mounted` flag gates several derived values (`workspaces`, `activeWorkspaceId`)
specifically to keep the first client render identical to the SSR output —
Zustand restores from storage before React's first paint, so reading it
unguarded would cause a hydration mismatch.

## 10. Sidebar / Navigation Flow

Nav items (primary, developer-tools group, secondary) are built inline as
JSX inside `DashboardShellConnector` — kept out of Server Components
deliberately, since function/icon references aren't serializable across the
RSC boundary.

**Verified: there is no role-based, plan-based, or permission-based gating
of sidebar visibility.** `usePermissions()`
([`src/features/auth/hooks/usePermissions.ts`](../../src/features/auth/hooks/usePermissions.ts))
exposes exactly one field, `superadmin`, and it is **not read anywhere in
sidebar construction**. The only gate applied to nav items is `navReady`
(has a workspace resolved yet) — every item is either fully visible+enabled
or visible+disabled, never hidden. Plan/entitlement gating exists, but at
the page/feature level (§13–14), not the navigation layer.

```
navigation decision logic  → DashboardShellConnector (workspace-readiness only)
navigation rendering       → src/ui/navigation/Sidebar/Sidebar.tsx (pure props-driven render)
```

## 11. Projects Flow

```
{workspaceId}/projects (list)
   useProjects({page, limit, resetKey: workspaceId})
      resetKey exists specifically to defeat a documented cache bug where a
      workspace switch could silently revalidate the same cache entry
   ↓ row click → getDefaultBuildHref(project, workspaceId)
        project.latest_build exists → /{ws}/projects/{id}/{branch}/{buildId}
        no latest_build             → /{ws}/projects/{id}/no-scan
                                        (deliberate — avoids bouncing back to the list)
```

- **Data source**: project list and metadata come from the projects feature's
  TanStack Query cache, scoped by `X-WORKSPACE-ID` like any other request —
  no client-side ownership filtering beyond what the backend returns for
  that header.
- **Access/error behavior**: there is **no dedicated "project not found" or
  "wrong-workspace project" UI state**. An unknown or foreign project id
  degrades to a generic error state (build page) or a silently-null project
  reference (no-scan page); enforcement of "this project belongs to this
  workspace" is implicit and server-side.
- **RBAC**: none found in the projects feature — create/delete/scan-trigger
  mutations have no client-side role gating (contrast: the workspaces
  feature does have `canManageWorkspace`).

## 12. Project / Build Details Flow

```
[branch]/[buildId] page
   pre-warms useProjects / useProjectBranches / useProjectBuilds
   showNewUI = !isPatchesError && (hasPatches || isScanRunning)
        true  → BuildDetailNewUI (autofix UI)
        false → legacy ReportViewer (iframe/HTML report)
```

A code comment on this page explicitly flags that its `isScanRunning`
definition (treats "pending" as _not_ running) intentionally diverges from
`AutofixesTab`'s own `isScanRunning` check (which treats "pending" as still
scanning) — a known, documented inconsistency, not an accidental one.

Top-bar cluster, only rendered when the pathname matches the build-detail
shape (`[workspaceId, "projects", projectId, branch, buildId]`):

| Component             | Responsibility                                                                                                                                                       |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ProjectDetailTopBar` | Project/branch/build switcher dropdowns                                                                                                                              |
| `BuildReportMeta`     | Report download menu (JSON/HTML)                                                                                                                                     |
| `ScanLogsDrawer`      | Live/historical scan log viewer                                                                                                                                      |
| `LiveScanBadge`       | Running-scan banner, shown only while `hasRunningLogs` and scanner name/start-time are all known                                                                     |
| `PushPrBanner`        | GitHub PR push progress, gated to the exact project+build that triggered the push (Zustand store keyed by both ids) so it never bleeds into a different build's page |

## 13. Permissions / Authorization

| Mechanism                                         | Scope                   | Enforced by                                      | Nature                                                                                                                                                                         |
| ------------------------------------------------- | ----------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `usePermissions().superadmin`                     | Global                  | `useAuthStore.session.superadmin`                | UI-readable flag; **not currently consumed by the sidebar or any traced UI gate**                                                                                              |
| `canManageWorkspace(ws)`                          | Workspace rename/delete | Workspace switcher/edit dialog                   | **UI gating only** — its own comment states backend authorization isn't enforced yet; defaults to "allowed" when `role`/`external` fields are absent from the backend response |
| `usePlan().hasFeature(key)` / `getPlanLimit(key)` | Feature/seat access     | `FeatureGate`, `LockedButton`, `LockedTab`, etc. | UI gating driven by plan tier — see §14                                                                                                                                        |
| Project mutations (create/delete/scan)            | Projects                | none found                                       | No role check client-side; enforcement, if any, is entirely server-side                                                                                                        |

**No traced authorization mechanism in this codebase functions as a
security boundary on the frontend.** Every gate found is either a UI
convenience (hide/disable a button) or a plan-based feature flag; actual
access control is the backend's responsibility via the bearer token and
`X-WORKSPACE-ID` header.

## 14. Billing / Subscription / Entitlement Flow

```mermaid
flowchart LR
    W["Active workspace"] --> B["GET /billing/workspace\n(getBillingWorkspace)"]
    B --> P["usePlan(): plan = data?.plan ?? 'free'"]
    P --> F["hasFeature(key) — static PLAN_FEATURES config"]
    P --> L["getPlanLimit(key) — static PLAN_LIMITS config (FALLBACK)"]
    U["GET /workspaces/list → usage block"] -->|PRIMARY when present| L2["Live seat/workspace/repo usage+limits"]
    L2 --> UI["FeatureGate / LockedButton / UsageLimitNotice"]
    F --> UI
    L -->|used only if backend usage is absent| UI
```

**Source-of-truth hierarchy (confirmed, not assumed):**

```
PRIMARY   — backend-provided usage/limits from GET /workspaces/list
            (usage.workspaces / .repos / .websites / .seats / .active_jobs,
            each an optional {used, limit} pair; limit: null = unlimited)
FALLBACK  — static PLAN_LIMITS config (src/config/plan-features.ts)
            used ONLY when the backend response doesn't include a usage block yet
```

This hierarchy is explicit in code:
`_dashboard-shell-connector.tsx`'s workspace-usage gate prefers
`useWorkspacesUsage().data?.usage?.workspaces`, falling back to a local
count + `PLAN_LIMITS` "only if the backend hasn't sent `usage` yet." **The
plan tier itself** (`usePlan().plan`) comes from a different, single
endpoint (`getBillingWorkspace()`) and defaults to `"free"` if that call
fails — this fallback is explicitly non-fatal by design (login must not
block on a billing outage).

**Caveat found**: `MembersPage`'s seat-limit check
(`usePlan().getPlanLimit("seats")`) reads the **static** `PLAN_LIMITS`
config directly, not the live workspace-usage endpoint that the sidebar
uses for the same kind of number — these two numbers can disagree for the
same workspace. Documented as-is, not resolved here (see §19).

**Checkout callback**: `/billing` is workspace-agnostic and serves double
duty as the DodoPayments checkout-callback landing page, discriminated by
`status`/`payment_id` query params (separate status vocabularies for the
top-up flow vs. the subscription flow).

**Feature gating**: `FeatureGate`, `UpgradeDialog`, `LockedButton`,
`LockedMenuItem`, `LockedTab`, `UpgradeBadge`, `UsageLimitNotice` are real,
wired components (not stubs) — confirmed usage in `MembersPage` (seat-limit
gate), `LabCard` (feature gate), `IntegrationsDashboard`, `AddProjectDrawer`,
`api-keys` page. One documented, intentional gap: the entitlements feature's
own `SKILL.md` states `web_autofix`/`cloud_autofix` are defined as gated
features but the Autofixes tab never actually calls `hasFeature`/
`FeatureGate` — fully usable on the free plan today, "deferred
intentionally."

**Legacy code**: `billing.api.ts` mixes old "Paddle" top-up/invoice/
transaction-status code with the current DodoPayments subscription code in
the same file, with no doc distinguishing which is authoritative today. The
subscription-invoices endpoint has shipped 3+ incompatible field shapes,
handled with per-row `safeParse` + drop-and-log rather than failing the
whole list.

**Temporary demo**: `billing-v2-demo` (§8, §23) renders every billing-v2
plan/status/banner state with mock data for visual review. It is not part
of the product flow and is a decommission candidate before production.

## 15. State Management Map

| State                                                                         | Source                                   | Persistence                                  | Authority                                                                                                                                         | Used by                                                      |
| ----------------------------------------------------------------------------- | ---------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Access token                                                                  | `services/auth/token.ts` module variable | `localStorage` (`dt.at`)                     | Sole authority on "is there a session"                                                                                                            | `apiClient`, `AuthProvider`                                  |
| Auth status (`loading/authenticated/unauthenticated`)                         | React Context (`AuthProvider`)           | none — derived from token presence each load | Authority for route-guard decisions                                                                                                               | `RequireAuth`, `RedirectIfAuthenticated`                     |
| `session` (org id, plan, superadmin)                                          | `useAuthStore` (Zustand)                 | in-memory only (not persisted)               | —                                                                                                                                                 | `usePermissions`                                             |
| `workspace`, `orgSlug`, `activeOrgId`                                         | `useAuthStore` (Zustand)                 | `sessionStorage`, **per-tab**                | Authority for "which org," subordinate to the URL for request scoping                                                                             | `apiClient`, `DashboardShellConnector`, `redirectToPlatform` |
| `workspaceId`, `userId`, `userEmail`                                          | `useAuthStore` (Zustand)                 | `localStorage`, shared across tabs           | Cross-tab fallback resolution                                                                                                                     | Root `page.tsx`, `redirectToPlatform`                        |
| `slugMap`                                                                     | `useAuthStore` (Zustand)                 | `localStorage`, shared across tabs           | Resolves URL slug ↔ org_id                                                                                                                        | `apiClient` header resolution                                |
| Sidebar collapse/mobile state                                                 | `useSidebarStore` (Zustand)              | none                                         | UI-only                                                                                                                                           | `Sidebar`                                                    |
| Toasts                                                                        | `useNotificationStore` (Zustand)         | none                                         | UI-only, capped at 3 concurrent                                                                                                                   | app-wide                                                     |
| Workspaces, projects, billing, members, entitlements, etc. (all fetched data) | TanStack Query                           | query cache only                             | Sole authority for entity data — never duplicated into Zustand (a written rule in `coding-rules.md` §12, confirmed to hold in every feature read) | feature components                                           |

**When sources could disagree**: the URL is authoritative over the Zustand
store for _which workspace a request is scoped to_
(`apiClient`'s `urlOrgId ?? activeOrgId ?? workspace?.org_id`); the store is
authoritative for _what the UI currently believes_ the active workspace is
until the mismatch-resolution effect reconciles the two (§7.10). The token
in `token.ts` is authoritative over anything else for "is the user logged
in" — `AuthContext` status is a derived cache of it, not an independent
source.

## 16. Persistence / Storage Model

| Mechanism            | Holds                                                                                 | Notes                                                                                                                                                                                                         |
| -------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `localStorage`       | `dt.at` (token), `dt.user`, `dt.slugMap`                                              | Shared across tabs; `dt.at` in `localStorage` is a deliberate, documented tradeoff (no httpOnly-cookie backend support yet) — see §24 for the conflict this creates with the team's own written security rule |
| `sessionStorage`     | `dt.workspace`, and a one-shot `dt.returnTo` (OAuth return URL)                       | Per-tab; `dt.returnTo` is read once and removed immediately after use                                                                                                                                         |
| URL                  | Workspace slug (`[workspaceId]` segment), `returnUrl`/`email`/`token` query params    | Wins over store state for request scoping (§7.8)                                                                                                                                                              |
| Zustand (in-memory)  | Everything above, mirrored for React reactivity, plus UI-only state (sidebar, toasts) | Rehydrated from storage at module-load time, before first React render                                                                                                                                        |
| TanStack Query cache | All server entity data                                                                | Never mirrored into Zustand; invalidated/removed explicitly on workspace switch (`queryClient.removeQueries`)                                                                                                 |
| Cookies              | none observed                                                                         | Not used for auth today — this is the seam `middleware.ts` is waiting on                                                                                                                                      |

`clearAllTokens()` (logout) clears **all** of `localStorage` and
`sessionStorage`, not just auth-prefixed keys — a broader wipe than the name
implies.

## 17. API / Data Flow

```mermaid
flowchart TD
    C[Component] --> H[Feature hook: useQuery/useMutation]
    H --> A["feature api.ts (raw fetch + Zod parse)"]
    A --> AC[apiClient]
    AC --> HD["getExtraHeaders():\nAuthorization: Bearer token\nX-WORKSPACE-ID: urlOrgId ?? activeOrgId ?? workspace.org_id"]
    HD --> WR["withRefresh() interceptor"]
    WR -->|TOKEN_EXPIRED| RF["refreshAccessToken() — stub, always fails"]
    RF --> FL["forceLogout('expired')"]
    WR -->|AUTH_ERROR| FL
    WR -->|FORBIDDEN_ERROR| TOAST["toast only, re-throw — no logout"]
    WR -->|success| BE[Backend]
    BE --> ZOD["Zod schema parse/safeParse"]
    ZOD --> QC[TanStack Query cache]
    QC --> C
```

Response validation failures are handled per-feature: some `api.ts` files
`throw` on a failed parse (fails the whole request, logged via
`logger.error`), others `safeParse` per-row and drop+log invalid rows rather
than failing the whole list (e.g. subscription invoices — see §14). Both
patterns exist; there is no single repo-wide policy for "parse failure
behavior" beyond "never silently swallow it" (`coding-rules.md` §14).

## 18. Error / Fallback Flows

| Scenario                                                        | Behavior                                                                                                                                  | Source                                |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| Login/signup submit fails                                       | Error toast with the backend message (or a generic fallback)                                                                              | `useAuth.ts`                          |
| OTP wrong code                                                  | Inline error + shake animation + reset digits; attempts-left parsed from the error message                                                | `useVerifyOtp.ts`                     |
| OTP attempts exhausted / no active code                         | `status: "expired"` — offers resend                                                                                                       | `useVerifyOtp.ts`                     |
| Activation link expired/invalid                                 | `status: "expired"` (offers resend, backend supplies the email) or `status: "invalid"`                                                    | `useActivateAccount.ts`               |
| OAuth exchange fails                                            | Error toast + error UI state with retry                                                                                                   | `useOAuthCallback.ts`                 |
| `TOKEN_EXPIRED` / `AUTH_ERROR`                                  | Immediate forced logout + redirect to `/login?returnUrl=...`                                                                              | `interceptors.ts` → `force-logout.ts` |
| `FORBIDDEN_ERROR` (403, authorized-but-forbidden)               | "Access denied" toast, error re-thrown to caller; **session is not cleared**                                                              | `interceptors.ts` → `force-logout.ts` |
| Workspace lookup fails on login                                 | Falls through the 3-step chain to a UUID fallback; always ends with _some_ value written to the store                                     | `workspaceResolver.ts`                |
| URL workspace slug matches no known workspace                   | Warning toast ("Workspace not found... redirecting") + `setWorkspace` to the user's real workspace + `router.replace` to the correct slug | `_dashboard-shell-connector.tsx`      |
| Active workspace deleted                                        | Full-screen loading overlay → refetch list → route to `remaining[0]`, or `/login` if none remain                                          | `workspaceTransitions.ts`             |
| Non-active workspace deleted                                    | Silent background list-invalidate; user stays on their current page                                                                       | `_dashboard-shell-connector.tsx`      |
| Project id not found / belongs to another workspace             | No dedicated UI state — degrades to a generic `ErrorState` or a silently-null project reference                                           | `BuildDetailNewUI`, `BuildEmptyState` |
| Billing plan lookup fails at login                              | Logged, swallowed — `usePlan()` defaults to `"free"` on next read                                                                         | `handleAuthSuccess.ts`, `usePlan.ts`  |
| Backend usage block absent                                      | Falls back to static `PLAN_LIMITS` (§14)                                                                                                  | `_dashboard-shell-connector.tsx`      |
| Root `/` entry: workspace fetch fails for an authenticated user | Redirects to `DEFAULT_WORKSPACE_ID` literal fallback                                                                                      | `src/app/page.tsx`                    |

## 19. Side Effects

- **Storage writes**: every `setSession`/`setWorkspace`/`setActiveOrgId`/
  `setFallbackSlug`/`setSlugMap` call in `auth.store.ts` synchronously
  mirrors to `localStorage`/`sessionStorage`.
- **Query-cache invalidation/removal**: `queryClient.removeQueries({
predicate: q => q.queryKey[0] !== workspaceKeys.all[0] })` fires on every
  workspace change (switch, rename-confirmed-via-mismatch-effect, delete) —
  deliberately preserves the `workspaces` query itself while purging
  everything workspace-scoped.
- **Hard navigation**: only two call sites use a full page reload —
  `force-logout.ts` (`window.location.replace`) and OAuth provider handoff
  (`window.location.href` in `useAuth.ts`'s `handleOAuth`). Everything else
  uses Next.js client-side `router.push`/`router.replace`.
- **URL rewrites**: workspace rename atomically rewrites the URL's
  `[workspaceId]` segment (skipped on workspace-agnostic routes).
- **Toasts**: fired for essentially every success/failure branch across
  auth, workspace, and billing flows — a de facto audit trail of user-visible
  state changes, capped at 3 concurrent by `notification.store.ts`.
- **Background refetches**: workspace list/usage share one query key across
  two hooks (`useWorkspacesList`/`useWorkspacesUsage`) so they refetch
  together, not independently.

## 20. Cross-Feature Dependencies

```
Authentication → Workspace       (handleAuthSuccess resolves workspace before "authenticated")
Authentication → Billing         (handleAuthSuccess primes the billing-plan cache, non-fatal)
Workspace      → Projects        (X-WORKSPACE-ID scopes every project request)
Workspace      → Billing         (usePlan/useWorkspacesUsage are workspace-scoped)
Workspace      → Navigation      (nav links, X-WORKSPACE-ID, and navReady all derive from active workspace)
Billing/Entitlements → Feature access (FeatureGate/LockedButton gate UI, not routes)
Project        → Build detail    (build page pre-warms project/branch/build queries)
apiClient      → Auth store      (the one sanctioned services→features import, for the workspace header)
```

## 21. Important Application Invariants

| Invariant                                                                                                    | Why it exists                                                                                                    | Enforced where                                                                                            | What could violate it                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Every `apiClient` request carries `X-WORKSPACE-ID` resolved as `urlOrgId ?? activeOrgId ?? workspace.org_id` | Backend needs an explicit org scope on every call, including workspace-agnostic pages (plan/entitlement lookups) | `apiClient.ts` `getExtraHeaders()`                                                                        | A code path that calls a feature's `api.ts` function outside of a component render (no store hydrated yet) could send a request with no header |
| The auth store always has _some_ workspace value written after login, even in total failure                  | `redirectToPlatform` must never have nothing to redirect to                                                      | `workspaceResolver.ts`'s 3-step chain, each step writes before returning                                  | None found — all three steps write unconditionally                                                                                             |
| A `TOKEN_EXPIRED`/`AUTH_ERROR` response always results in a full logout, never a silent retry                | No refresh-token endpoint exists; retrying with the same expired token would loop                                | `interceptors.ts` `withRefresh()`                                                                         | Would break if a refresh endpoint were added without updating `token.ts`'s stub                                                                |
| Workspace-agnostic routes never receive a URL-based org id                                                   | `workspaceIdFromPath()` treats the 5 listed segments as route names, not slugs                                   | `WORKSPACE_AGNOSTIC_SEGMENTS` used in both `_dashboard-shell-connector.tsx` and `workspaceTransitions.ts` | Adding a new workspace-agnostic route without adding it to this shared set                                                                     |
| Backend-provided usage/limits are authoritative over `PLAN_LIMITS` whenever present                          | Static config can't reflect real per-workspace overrides                                                         | `_dashboard-shell-connector.tsx` workspace-usage computation                                              | A feature reading `PLAN_LIMITS` directly instead of the live usage value (confirmed already happening once — `MembersPage`, §14)               |
| Client-side workspace-management/role checks are UI-only                                                     | Backend authorization for these actions is explicitly not enforced yet per `canManageWorkspace.ts`'s own comment | N/A — not enforced anywhere client-side beyond hiding a button                                            | Treating `canManageWorkspace` as a security boundary in future code                                                                            |

## 22. Production-Critical Behavior

Ranked by likely blast radius if wrong:

1. **Workspace-scoping correctness** (`X-WORKSPACE-ID` resolution chain,
   §7.8) — the single highest-leverage piece of logic in the app; a wrong
   org id here means a request scoped to the wrong tenant's data. The
   codebase's own comments document that this has already been a real bug
   source (stale localStorage, drift between URL and store, redundant
   refetches purging caches).
2. **Session expiry → forced logout** is the only implemented behavior; no
   silent refresh exists. Acceptable per the confirmed product decision, but
   worth explicit sign-off given the token-lifetime discrepancy noted in
   §24.
3. **Access token in `localStorage`** — an accepted, documented tradeoff
   pending backend httpOnly-cookie support, but it directly contradicts the
   team's own written security rule (§24) and is worth an explicit
   pre-launch confirmation that this is still the current decision.
4. **Zero server-side route protection** (`middleware.ts` is a no-op) —
   acceptable only insofar as the backend independently authorizes every API
   call; page shells/static content are not gated server-side.
5. **Two disagreeing plan/seat-limit sources** (§14) could show a user
   inconsistent "X of Y seats used" numbers depending on which page they're
   on.
6. **`forceLogout("forbidden")` does not force a logout** — a naming/behavior
   mismatch worth explicit confirmation that the current behavior (toast
   only) is intended.
7. **Client-only workspace-authorization** (`canManageWorkspace`) — not a
   security boundary; confirm backend enforcement has landed or is planned
   before treating renames/deletes as access-controlled.

## 23. Temporary / Legacy / Dead Code

| Item                                                  | Status                                                       | Evidence                                                                                                                                                                                                                                                            |
| ----------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `billing-v2-demo` page                                | **Temporary — decommission candidate**                       | File's own header comment: "TEMPORARY DEMO PAGE — not linked from routes.ts, not part of the product... To remove: delete this file." Not linked from any nav or `routes.ts` builder.                                                                               |
| `routes.dashboard.projects.detail()`                  | **Dead route config**                                        | No corresponding page file; zero call sites repo-wide                                                                                                                                                                                                               |
| `PLAN_TIERS` (`src/config/constants.ts`)              | **Dead/inconsistent config**                                 | `{free, pro, premium}` — a third tier name ("premium") that doesn't match the real `Plan` type (`{free, pro, teams}`) used throughout entitlements; comment says "Phase 3 wires feature flags to these tiers," but entitlements already uses a different, real type |
| `src/lib/detect-plan.ts`                              | **Deprecated**                                               | Marked "no longer used" in its own comment, kept pending confirmed removal                                                                                                                                                                                          |
| Paddle-era code in `billing.api.ts`                   | **Legacy, coexists with current DodoPayments code**          | Comments reference "Paddle transaction" alongside DodoPayments subscription logic in the same file                                                                                                                                                                  |
| `DEFAULT_WORKSPACE_ID` / `withDefault` route builders | **Stale "Phase 3" TODOs**                                    | Comments call these temporary scaffolding to be removed once real `workspaceId` is threaded through — but real `orgSlug` is already threaded end-to-end throughout the app; these are now genuinely last-resort fallbacks, not the primary path the TODOs describe  |
| `AuthProvider`'s silent-refresh effect                | **Written but fully commented out**                          | Consistent with no refresh endpoint existing; not currently active code                                                                                                                                                                                             |
| `getBuildHtml`'s TODO comment                         | **Stale comment**                                            | "TODO: replace 'DeepTraQ' with the real org name" sits directly above code that already does this                                                                                                                                                                   |
| `/settings/integrations`                              | **Out of current analysis scope** (per explicit instruction) | Exists outside `(dashboard)`, no `RequireAuth` — noted for routing completeness only, not investigated further                                                                                                                                                      |

## 24. Documentation vs Implementation

| Documentation                                                                                                                                                | Actual Implementation                                                                                                                                                      | Status                        | Notes                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/ai/coding-rules.md`: _"`middleware.ts` and `AuthProvider` exist as STUBS (pass-through / always-authenticated). Real auth logic is wired in Phase 3."_ | `middleware.ts` — true, still a no-op. `AuthProvider` — **false**: it is a fully working context with real status transitions, redirects, and logout wiring (§6.6).        | ⚠️ Mismatch                   | Doc is stale for `AuthProvider` specifically                                                                                                                          |
| `docs/ai/coding-rules.md` §20: _"NEVER store tokens in localStorage."_                                                                                       | `services/auth/token.ts` stores the access token in `localStorage` by design, with its own comment acknowledging the XSS tradeoff pending backend httpOnly-cookie support. | ⚠️ Direct contradiction       | Confirmed as the product's accepted current tradeoff per this task's brief — the rule document itself is what's out of date                                           |
| Token lifetime comment in `token.ts`: _"Token is valid for 14 days."_                                                                                        | Product-confirmed target (per this task's brief): **~7 days**.                                                                                                             | ⚠️ Mismatch                   | Frontend does not enforce a lifetime itself — it only decodes whatever `exp` the backend issues — but the comment's stated assumption doesn't match the stated target |
| `docs/context/workspace-flow.md` narrative: "4" workspace-agnostic pages                                                                                     | `WORKSPACE_AGNOSTIC_SEGMENTS` has **5** entries (`integrations` included)                                                                                                  | ⚠️ Minor drift                | The doc's own reference table does list `integrations` once elsewhere; only the "4 pages" framing text is stale                                                       |
| `constants.ts`/`routes.ts` TODOs: _"Phase 3: thread real workspaceId through callers"_                                                                       | Real `orgSlug` is already threaded end-to-end (`redirectToPlatform`, the shell connector, root `page.tsx`)                                                                 | ⚠️ Stale TODO                 | Work described as future is largely already done                                                                                                                      |
| No doc addresses it                                                                                                                                          | `PLAN_TIERS` (dead, `{free,pro,premium}`) vs. real `Plan` type (`{free,pro,teams}`)                                                                                        | ⚠️ Undocumented inconsistency | See §23                                                                                                                                                               |
| This task's brief: billing/usage limits — _"PRIMARY: backend usage/limits, FALLBACK: PLAN_LIMITS"_                                                           | Confirmed accurate for the sidebar's workspace-usage gate; **not** followed by `MembersPage`'s seat-limit check, which reads `PLAN_LIMITS` directly                        | ⚠️ Partial adherence          | See §14, §19                                                                                                                                                          |
| This task's brief: `billing-v2-demo` is temporary                                                                                                            | Confirmed — file's own header comment agrees                                                                                                                               | ✅ Match                      |                                                                                                                                                                       |

No `flow.md` exists in the repository to compare against (checked
repository-wide); this is recorded as an absence, not a mismatch.

## 25. Unknown / Requires Confirmation

- **Which backend condition selects OTP vs. activation-link verification?**
  `getEmailAuthRedirect()` branches purely on the backend's `result.type`
  field (`"otp"` vs `"activation"`); the frontend does not choose this per
  login/signup mode. Whether this is meant to differ by new-vs-returning
  user, by feature flag, or something else, isn't determinable from the
  frontend alone. _Why it matters_: affects which verification-flow tests
  are even reachable from "login" vs. "signup" starting points. _Evidence_:
  `src/features/auth/utils/handleEmailAuthResponse.ts`.
- **Intended token lifetime**: comment says 14 days, product brief says
  ~7 days. _Why it matters_: affects how soon a real user hits the
  "no refresh token, forced logout" path in practice. _Evidence_:
  `src/services/auth/token.ts`. _Needs_: confirmation of the actual current
  backend-issued token TTL.
- **Is `FORBIDDEN_ERROR` supposed to log the user out?** The function is
  named `forceLogout("forbidden", ...)` but its own early-return means it
  never clears the session — only shows a toast. _Why it matters_: a user
  hitting a genuine 403 currently stays "logged in" in a state that may
  continue failing the same way. _Evidence_:
  `src/services/auth/force-logout.ts`. _Needs_: confirmation this is
  intentional (403 ≠ session-invalidating) rather than an oversight.
- **Backend authorization status for workspace rename/delete**:
  `canManageWorkspace.ts`'s comment states this wasn't enforced server-side
  as of when it was written. _Why it matters_: determines whether the
  client-only "owner can manage" check is currently load-bearing or purely
  cosmetic. _Evidence_: `src/features/workspaces/utils/canManageWorkspace.ts`.
  _Needs_: confirmation of current backend state.
- **Intended reconciliation for the two seat/plan-limit sources**
  (`MembersPage` vs. sidebar, §14, §19) — is the divergence known/accepted,
  or should `MembersPage` be updated to read live usage like the sidebar
  does? _Evidence_: `src/features/entitlements/hooks/usePlan.ts` vs.
  `src/features/workspaces/api/workspaces.queries.ts`. _Needs_: a product/
  engineering decision, not inferable from code alone.
- **Target production state for `/findings`**: currently a static stub page
  with copy that says "Phase 1 replaces this stub," and is commented out of
  the sidebar nav array. _Why it matters_: unclear whether it should ship as
  a stub, be finished, or stay hidden. _Needs_: roadmap confirmation.
- **Whether `PLAN_TIERS`'s `"premium"` naming reflects a planned rename** of
  the `"teams"` tier, or is simply abandoned scaffolding. _Evidence_:
  `src/config/constants.ts`. _Needs_: confirmation before anyone builds new
  logic against either name.

## 26. Glossary

| Term                         | Meaning                                                                                                                                                                       |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **workspace**                | A tenant/organization the user belongs to; the primary scoping unit for almost all data in the app                                                                            |
| **org_id**                   | The workspace's stable UUID, as returned by the backend                                                                                                                       |
| **orgSlug**                  | The URL-safe identifier for a workspace — `organization_name ?? org_id`, used as the `[workspaceId]` URL segment                                                              |
| **activeOrgId**              | The `org_id` currently scoping API requests, held in the auth store; may briefly lag the URL until the mismatch-resolution effect reconciles it                               |
| **readable_org_name**        | The human-facing display name for a workspace (sidebar/UI only — never used as a URL slug)                                                                                    |
| **slugMap**                  | A `localStorage`-persisted lookup of `organization_name`/`slugify(organization_name)` → `org_id`, used to resolve a URL slug back to an org id (multi-tab support)            |
| **workspace-agnostic route** | A route with no `[workspaceId]` URL segment; its data is resolved from the auth token/active-org-in-store instead (`usage`, `billing`, `account`, `api-keys`, `integrations`) |
| **X-WORKSPACE-ID**           | The HTTP header carrying the resolved `org_id` on every `apiClient` request                                                                                                   |
| **navReady**                 | Sidebar-nav readiness flag — true once any workspace signal (URL, store, or fetched workspace) exists                                                                         |
| **project**                  | A scanned repository/target within a workspace                                                                                                                                |
| **build**                    | A single scan run of a project, identified by `{projectId, branch, buildId}`                                                                                                  |
| **subscription / plan**      | The workspace's billing tier — `free`, `pro`, or `teams` (the `Plan` type actually used; not to be confused with the dead `PLAN_TIERS` config)                                |
| **entitlement**              | Whether a plan grants access to a specific feature (`hasFeature`) or a numeric limit (`getPlanLimit`)                                                                         |
| **usage**                    | Live, backend-reported consumption figures (seats/workspaces/repos/websites/active jobs) — the primary source of truth for limits, per §14                                    |
| **PLAN_LIMITS**              | Static, hardcoded fallback limits — used only when live usage/limits are absent from a response                                                                               |

## 27. Consolidated Application Flow

```mermaid
flowchart TD
    Entry["/ (root)"] -->|unauthenticated| Login["/login, /signup"]
    Entry -->|authenticated| ResolveWs["Resolve workspace slug\n(store → slugMap → API → default)"]
    Login --> Submit["Email submit\n(POST /web/auth/email)"]
    Submit -->|type: otp| OTP["/verify-otp"]
    Submit -->|type: activation| CheckEmail["/check-email → /auth/activate"]
    OAuthEntry["/auth/oauth/callback"] --> Exchange["Exchange code / poll install"]
    OTP --> Success
    CheckEmail --> Success
    Exchange --> Success
    Success["handleAuthSuccess()\n1 session 2 workspace 3 billing-plan 4 markAuthenticated 5 redirect"] --> ResolveWs
    ResolveWs --> Landing["/{workspaceId}/projects"]
    Landing --> Shell["DashboardShellConnector\n(mismatch-resolution, nav, top bar)"]
    Shell --> Feature["Feature pages\n(Overview, Projects, Members, SBOM, AI Security, ...)"]
    Feature --> Project["Project list"]
    Project -->|has latest_build| Build["Build detail\n(new UI or legacy ReportViewer)"]
    Project -->|no latest_build| NoScan["/no-scan"]
    Shell -->|workspace switch| Shell
    Shell -->|401/expired| ForceLogout["forceLogout('expired')\n→ hard redirect /login"]
    Feature -->|user logout| ForceLogoutUser["forceLogout('user')\n→ hard redirect /login"]
```

## 28. Source References

Key files behind the claims in this document, by domain:

**Auth**: `src/providers/AuthProvider.tsx` ·
`src/features/auth/hooks/{useAuth,useVerifyOtp,useActivateAccount,useOAuthCallback,useLogout}.ts` ·
`src/features/auth/utils/{handleAuthSuccess,redirectToPlatform,handleEmailAuthResponse}.ts` ·
`src/features/auth/components/{RequireAuth,RedirectIfAuthenticated}/*.tsx` ·
`src/services/auth/{token,force-logout}.ts` · `src/services/api/interceptors.ts`

**Workspace**: `src/features/workspaces/utils/{workspaceResolver,workspaceTransitions,canManageWorkspace}.ts` ·
`src/features/workspaces/api/{workspaces.api,workspaces.queries,query-keys}.ts` ·
`src/features/auth/store/auth.store.ts` ·
`src/app/(dashboard)/_dashboard-shell-connector.tsx` ·
`src/config/{constants,routes}.ts` · `docs/context/workspace-flow.md`

**Routing/shell**: `src/app/page.tsx` · `src/app/(dashboard)/layout.tsx` ·
`src/app/(auth)/layout.tsx` · `src/middleware.ts` ·
`src/ui/navigation/{Sidebar,DashboardShell}/*.tsx`

**Projects**: `src/features/projects/**` (queries, `getDefaultBuildHref`,
`ProjectDetailTopBar`, `BuildReportMeta`, `ScanLogsDrawer`, `LiveScanBadge`,
`PushPrBanner`) — traced via project-flow investigation

**Billing/Entitlements**: `src/features/billing/**` (`billing.api.ts`,
`billing.queries.ts`, `billing.mutations.ts`, `query-keys.ts`,
`src/app/(dashboard)/billing/page.tsx`) ·
`src/features/entitlements/**` (`hooks/usePlan.ts`, `FeatureGate`,
`UpgradeDialog`, `SKILL.md`) · `src/config/plan-features.ts` —
traced via billing-flow investigation

**API client**: `src/services/api/{apiClient,client,interceptors,errors}.ts`

**Rules referenced**: `docs/ai/coding-rules.md`
