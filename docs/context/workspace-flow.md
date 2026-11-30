# Workspace Management — Architecture & Flow Reference

## Workspace-agnostic dashboards

`/usage`, `/billing`, `/account`, `/api-keys`, `/integrations` are
intentionally **not** under `[workspaceId]` — their own data (credits,
invoices, api keys, account profile, usage stats, connected integrations) is
resolved from the auth token alone, confirmed by manually testing with
`X-WORKSPACE-ID` withheld (no change in behavior).

`/billing` also doubles as the DodoPayments checkout-callback landing page
(merged into one route — see `src/app/(dashboard)/billing/page.tsx`).
`/integrations` likewise doubles as the git-provider OAuth callback landing
page (GitHub Marketplace/App install redirects here with `error`/`reason`
query params) — same "one URL, two roles" pattern, merged into one route at
`src/app/(dashboard)/integrations/page.tsx`.

`X-WORKSPACE-ID` is still sent on every request regardless of route,
including from these 5 pages — do not reintroduce a page-based skip.
`getBillingWorkspace()` (plan/entitlement lookup, read by `usePlan()` on
every dashboard page, not just `/billing`) genuinely needs it to reflect
whichever workspace is currently active, and a per-page skip broke that: a
workspace switch made while sitting on one of these 5 pages produced a
refetch with no header, so the sidebar plan badge silently kept showing the
old workspace's plan. Sending the header everywhere costs nothing (the
backend already tolerates it on the truly workspace-agnostic endpoints) and
removes the whole bug class — simpler than maintaining a list of which
specific billing/usage/account/apiKeys functions are "safe" to omit it for.

Two enforcement points, both keyed off the shared
`WORKSPACE_AGNOSTIC_SEGMENTS` set in `src/config/constants.ts` — this list is
about URL parsing only, not the header:

- `_dashboard-shell-connector.tsx` — `workspaceIdFromPath()` treats these
  segments as "no workspace in the URL" rather than an unknown workspace
  slug, so the mismatch-resolution effect doesn't fire a false "Workspace not
  found" redirect. `navWorkspaceId`/sidebar links still resolve to the
  store's current workspace while sitting on these pages.
- `workspaceTransitions.ts` — `handleWorkspaceRenamed()` skips its URL
  rewrite on these routes (there's no workspace segment to rewrite); the
  store update still happens normally.

Workspace switch/rename/delete all keep working identically from these pages
as from any workspace-scoped page — none of the three flows depend on the
URL carrying a workspace segment, except the one rewrite guarded above.

## Core Conventions

### URL slug vs display name

| Purpose                            | Value                                                            | Source                                 |
| ---------------------------------- | ---------------------------------------------------------------- | -------------------------------------- |
| URL segment (`/[workspaceId]/...`) | `organization_name ?? org_id`                                    | `WorkspaceData` or `WorkspaceListItem` |
| Sidebar / UI display               | `readable_org_name ?? organization_name ?? "Untitled workspace"` | Same objects                           |
| API header `X-WORKSPACE-ID`        | `org_id` (UUID)                                                  | resolved via `slugMap`                 |

Never use `readable_org_name` as a URL slug. Never rename the key `readable_org_name` even when it is `null` — handle null, don't remove the key.

### Storage split (per-tab vs shared)

| Key            | Storage          | Contains                                                                                           |
| -------------- | ---------------- | -------------------------------------------------------------------------------------------------- |
| `dt.workspace` | `sessionStorage` | `workspace`, `orgSlug`, `activeOrgId` — per-tab so two tabs can view different orgs                |
| `dt.user`      | `localStorage`   | `workspaceId`, `userId`, `userEmail` — shared across tabs                                          |
| `dt.slugMap`   | `localStorage`   | `organization_name → org_id` and `slugify(organization_name) → org_id` — shared, used by apiClient |

---

## Key Files

| File                                                                             | Role                                                                                                                                                                                              |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/features/auth/store/auth.store.ts`                                          | Single source of truth for session state. `setWorkspace` stores full `WorkspaceData`. `setFallbackSlug` stores slug+orgId without a full object (used when `/account/workspaces` is unavailable). |
| `src/features/auth/utils/redirectToPlatform.ts`                                  | **Single post-login navigation point.** Reads `orgSlug` from auth store, always uses `router.replace` (no history entry). Every post-login redirect must go through this.                         |
| `src/features/auth/utils/handleAuthSuccess.ts`                                   | Called after OTP/OAuth success. Stores session, resolves workspace via 3-step fallback, marks authenticated, then calls `redirectToPlatform`.                                                     |
| `src/features/workspaces/utils/workspaceResolver.ts`                             | `resolveWorkspaceForLogin(user)` — 3-step fallback chain. Always writes to auth store before returning.                                                                                           |
| `src/features/workspaces/utils/workspaceTransitions.ts`                          | `handleWorkspaceDeleted` and `handleWorkspaceRenamed` — atomic store + URL updates for delete/rename.                                                                                             |
| `src/app/(dashboard)/_dashboard-shell-connector.tsx`                             | Mismatch resolution effect, workspace switcher, delete/rename wiring, loading overlay.                                                                                                            |
| `src/features/workspaces/components/WorkspaceFormDialog/WorkspaceFormDialog.tsx` | Create / rename / delete dialog. Calls `onRenameSuccess(orgId, serverName)` and `onDeleteSuccess(orgId)` before `onClose`.                                                                        |
| `src/services/api/apiClient.ts`                                                  | Injects `X-WORKSPACE-ID` on every request. Resolves `org_id` from URL slug via `slugMap` → `activeOrgId` → `workspace.org_id`.                                                                    |

---

## Post-Login Workspace Resolution (`resolveWorkspaceForLogin`)

Three steps in order. Always writes to auth store. Returns the slug to use in the redirect URL.

```
Step 1: GET /web/account/workspaces
  success → setWorkspace(ws) → return ws.organization_name ?? ws.org_id

Step 2: GET /web/workspaces/list
  find ws where org_id === user.organization_id, else list[0]
  → setFallbackSlug(ws.org_id, ws.organization_name ?? ws.org_id) → return slug

Step 3: UUID fallback
  → setFallbackSlug(user.organization_id) → return UUID
```

The catch block in `handleAuthSuccess` used to set only a local variable (never stored), so `redirectToPlatform` read `null` → fell back to `DEFAULT_WORKSPACE_ID = "ws-default"`. This is now fixed.

---

## URL Slug Mismatch Resolution (`_dashboard-shell-connector`)

Runs in a `useEffect` on every URL change. Priority order:

1. Stored `workspace.organization_name` matches URL → realign `activeOrgId` if drifted
2. Workspace list cache has a match → `setActiveOrgId`
3. Async `GET /account/workspaces` → if slug matches → `setWorkspace`
4. If no match → show notification + `router.replace` to correct slug

**Do not add `router` or Zustand store methods to this effect's dependency array.** Both are stable refs in Next.js App Router and Zustand respectively. Adding `router` causes the effect to fire on every render, creating multiple concurrent async calls and "Router action dispatched before initialization" errors.

---

## Workspace Rename Flow

```
WorkspaceFormDialog.handleSave()
  → updateWorkspace.mutateAsync({ organizationId, organizationName: trimmed })
  → const newName = result.organization_name ?? result.readable_org_name ?? trimmed
  → onRenameSuccess(orgId, newName)           ← server value, not frontend-typed
  → onClose()

_dashboard-shell-connector.handleRenameSuccess(orgId, newName)
  → handleWorkspaceRenamed(orgId, newName, activeOrgId, workspace, router, pathname)
      → no-op if orgId !== activeOrgId (renaming a non-active workspace)
      → setWorkspace({ ...currentWorkspaceData, organization_name: newName })
      → router.replace("/" + [newName, ...restSegments].join("/"))
```

The mutation's own `onSuccess` (in `workspaces.mutations.ts`) independently invalidates the list cache and shows the toast. The dialog callback is the navigation layer on top.

---

## Workspace Delete Flow

```
WorkspaceFormDialog.handleDeleteWorkspace()
  → deleteWorkspace.mutate(orgId, { onSuccess: () => { onDeleteSuccess(orgId); onClose() } })

mutation onSuccess (workspaces.mutations.ts):
  → invalidate list cache
  → show success toast

_dashboard-shell-connector.handleDeleteSuccess(deletedOrgId)
  if deletedOrgId !== activeOrgId:
    → invalidate list cache (background, no loading, no navigation)
    → return

  if deletedOrgId === activeOrgId:
    → setIsWorkspaceSwitching(true)   ← full-screen loading overlay
    → handleWorkspaceDeleted(deletedOrgId, router, queryClient)
        → invalidate list
        → const { workspaces: list } = await listWorkspaces()  ← listWorkspaces() now returns { workspaces, plan, usage }
        → remaining = list.filter(ws => ws.org_id !== deletedOrgId)
        → if none left → router.replace('/login')
        → else → setFallbackSlug(next.org_id, nextSlug) + router.replace(nextSlug/projects)
    → setIsWorkspaceSwitching(false)
```

---

## Plan / Usage Data (workspace gating)

`GET /web/workspaces/list` and `POST /web/workspaces` (create) both now return, alongside the existing fields, a `plan` and/or `usage` block — plan summary and per-limit-type `{used, limit}` pairs (`workspaces`, `repos`, `websites`, `seats`, `active_jobs`). `limit: null` means unlimited (Teams). Every field is optional/nullable in the schema — a plan may add, remove, or omit these keys without breaking the parse.

`listWorkspaces()` (`workspaces.api.ts`) returns the full `{ workspaces, plan, usage }` object, not just the array — callers that only need the list destructure `const { workspaces } = await listWorkspaces();` (see `workspaceResolver.ts`, `workspaceTransitions.ts`, `app/(dashboard)/projects/page.tsx`).

Two hooks read the same underlying query (same query key, same queryFn — one network request, not two):

- `useWorkspacesList()` — `select`s down to just `workspaces`, unchanged shape for existing consumers.
- `useWorkspacesUsage()` — `select`s down to `{ plan, usage }`.

`_dashboard-shell-connector.tsx`'s `workspaceUsage` (feeds the sidebar's "create workspace" limit gate) prefers `useWorkspacesUsage().data?.usage?.workspaces`, falling back to the local workspace count + `PLAN_LIMITS` (`config/plan-features.ts`) only when the backend hasn't sent `usage` yet.

---

## `setWorkspace` vs `setFallbackSlug`

| Method                            | Use when                                                          | What it stores                                                |
| --------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------- |
| `setWorkspace(ws: WorkspaceData)` | Full workspace object available (from `/account/workspaces`)      | Full object + `orgSlug` + `activeOrgId` in sessionStorage     |
| `setFallbackSlug(orgId, slug?)`   | Only org_id/slug known (list fallback, rename, delete transition) | No `workspace` object; updates `orgSlug` + `activeOrgId` only |

---

## API Header Resolution (`apiClient.ts`)

For every request, `X-WORKSPACE-ID` is resolved in this order:

```
slugMap[rawUrlSlug]
  ?? slugMap[slugify(rawUrlSlug)]
  ?? activeOrgId
  ?? workspace?.org_id
```

`slugMap` is built in `_dashboard-shell-connector` whenever the workspace list loads:

- `organization_name → org_id`
- `slugify(organization_name) → org_id`

This means even if the URL has a slugified version of the name (`"acme-corp"` vs `"Acme Corp"`), the correct `org_id` is still resolved.

---

## `redirectToPlatform` — Rules

- Always use `router.replace` (never `push`) so auth pages don't appear in browser history
- Always reads `orgSlug` from auth store — never pass a hardcoded slug
- Call `resolveWorkspaceForLogin` (or equivalent) **before** calling `redirectToPlatform` so the store is populated
- Every post-login redirect must route through this function — not inline `router.replace` calls
