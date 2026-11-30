# API Patterns — Authenticated Dashboards

## Layer order (strict, never mix)

constants.ts → schema.ts → api.ts → queries.ts → mutations.ts → hooks/ → components/

## 1. Constants

Every feature has one constants file. All endpoint strings live here only.
No endpoint string anywhere else in the feature.

export const FEATURE_ENDPOINTS = {
LIST: "/web/feature",
DETAIL: "/web/feature/details",
CREATE: "/web/feature/create",
} as const

## 2. Schemas

Every API response has a Zod schema. Types are INFERRED — never written manually.

export const featureSchema = z.object({ ... })
export type Feature = z.infer<typeof featureSchema>

## 3. API file — raw fetch + Zod only

- apiClient for ALL authenticated routes (Bearer token auto-injected)
- Zod parse EVERY response — never trust raw data
- Never catch errors — let them propagate to mutation/query layer
- No business logic, no state, no notifications, no console.log

export async function getFeatures(): Promise<Feature[]> {
const data = await apiClient.get<unknown>(FEATURE_ENDPOINTS.LIST)
return featureListSchema.parse(data).items
}

## 4. Query keys — centralized factory

export const featureKeys = {
all: ["feature"] as const,
list: () => [...featureKeys.all, "list"] as const,
detail: (id: string) => [...featureKeys.all, "detail", id] as const,
} as const

## 5. Queries — TanStack useQuery only

- staleTime: 30_000 minimum
- enabled guard on every hook that takes a param
- No business logic, no notifications

export function useFeatures() {
return useQuery({
queryKey: featureKeys.list(),
queryFn: getFeatures,
staleTime: 30_000,
})
}

export function useFeatureDetail(id: string) {
return useQuery({
queryKey: featureKeys.detail(id),
queryFn: () => getFeatureDetail(id),
staleTime: 30_000,
enabled: !!id,
})
}

## 6. Mutations — TanStack useMutation only

- onSuccess: invalidate relevant keys + success notification
- onError: extractAuthError + error notification + logger.error
- Never handle 401 manually — interceptors.ts does it automatically

export function useCreateFeature() {
const queryClient = useQueryClient()
const { addNotification } = useNotificationStore.getState()
return useMutation({
mutationFn: createFeature,
onSuccess: (result) => {
queryClient.invalidateQueries({ queryKey: featureKeys.all })
addNotification({ type: "success", title: "Created",
message: result.message, duration: 4000 })
},
onError: (error: unknown) => {
logger.error("createFeature failed", error)
addNotification({ type: "error", title: "Failed",
message: extractAuthError(error), duration: 5000 })
},
})
}

## 7. Async states — every component using a query MUST handle all 4

if (isLoading) return <FeatureSkeleton />
if (error) return <ErrorState message={extractAuthError(error)} />
if (!data?.length) return <EmptyState title="No items" description="..." />
return <FeatureTable data={data} />

## 8. Error handling — one rule

extractAuthError(error) is the ONLY way to get a message string from any error.
Import from @/features/auth/utils/extractAuthError.
Never read error.message directly in components or hooks.

## 9. Token / auth

- apiClient injects Bearer token automatically — never add it manually
- organization_id from auth store = workspaceId for all URLs — except
  usage/billing/account/api-keys, which have no workspace segment in their
  URL (see docs/context/workspace-flow.md). X-WORKSPACE-ID is still sent on
  every request regardless of route — never add a page-based skip for it.
- Token expiry handled by interceptors.ts — never catch 401 in features

## 10. Never do this

- new Error() in api files — use ApiError from @/services/api/errors
- console.log — use logger from @/lib/logger
- any TypeScript — infer from Zod or type explicitly
- inline queryKey strings — always use the keys factory
- direct file imports — barrels only (@/features/projects not deeper)
- setAccessToken in feature code — handleAuthSuccess only
- mock data in api.ts — mocks only in test/mocks/handlers/

## How to start a new feature session

Paste this at the top of the prompt:
"Read docs/ai/coding-rules.md and docs/context/api-patterns.md first.
Follow the exact layer order: constants → schema → api → queries →
mutations. Use extractAuthError for all errors. Use apiClient for all
authenticated calls. Zod parse every response."
