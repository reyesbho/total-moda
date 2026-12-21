# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev        # Vite dev server
npm run build      # tsc -b && vite build (type-check first)
npm run lint       # ESLint (flat config)
npm test           # Vitest (una pasada); npm run test:watch para modo watch
npm run preview    # Preview production build
```

Before running the project, copy `.env.example` → `.env` (see the file for the `VITE_STORE_*` store info vars).
Leave `VITE_API_URL` empty in development: Vite proxies `/api` and `/p/` to the gateway at `localhost:8080`.

Production: `Dockerfile` + `nginx.conf` (served as `frontend` in `backend/docker-compose.yml` on port 3000).
nginx serves the SPA with an `index.html` fallback (required by `createBrowserRouter`) and proxies `/api/` and `/p/{id}` to the gateway.

### Tests

Vitest + Testing Library (`jsdom`), configurado en `vite.config.ts` (`test`) con setup en `src/test/setup.ts`. Los tests viven junto al código (`*.test.ts(x)`) y corren en CI.

- Lógica pura (utilidades, reglas de negocio como `admin/lib/credit-amount.ts`): test unitario directo. Si una regla está metida en un componente, extráela a una función pura antes de probarla.
- Componentes: render con Testing Library, consultando por rol/label como el usuario; los hooks de datos (`admin/hooks/*`) se mockean con `vi.mock`.
- Cliente HTTP: se sustituye `totalModaApi.defaults.adapter` por un adaptador falso, sin red.

## Architecture

**TotalModa** is a clothing store management system with a public catalog and a protected admin panel.

### Provider tree (`src/main.tsx`)

```
QueryClientProvider (staleTime 5 min, retry 1)
  └── RouterProvider (createBrowserRouter)
        └── Toaster (sonner, top-right)
```

### Routing (`src/router/`)

`createBrowserRouter` — clean URLs (`/products/123`). The server must fall back to `index.html` for unknown paths (see `nginx.conf`):

| Prefix | Layout | Guard |
|--------|--------|-------|
| `/` | `ShopLayout` | Public |
| `/auth` | `AuthLayout` | `NotAuthenticatedRoute` — redirects to `/admin` if already logged in |
| `/admin` | `AdminLayout` | `AdminRoute` — redirects to `/auth/login` if not authenticated (remembers the page in `state.from`; login returns there). Admin-only children are grouped under `RequireRole roles={['ADMIN']}` |
| `*` | — | Redirects to `/` |

Auth and Admin layouts are lazy-loaded (`React.lazy`).

### Domain structure

Code is organized by domain, not by layer. Each domain owns its pages, components, actions, and hooks:

```
src/
├── admin/     # Protected panel (ADMIN + CAJERO roles)
├── auth/      # Login + Zustand store
├── shop/      # Public catalog (no auth)
├── components/
│   ├── ui/       # shadcn/Radix wrappers (Button, Card, Input, Dialog, etc.)
│   └── custom/   # Shared components + route guards
├── api/          # Axios instance
├── interfaces/   # Shared TypeScript types
├── lib/          # cn(), currencyFormatter()
└── router/
```

Truly shared primitives go in `src/components/`. Domain-specific components stay inside their domain folder.

### Data fetching pattern

Every API feature follows this two-layer pattern:

1. **Action** (`*/actions/*.action.ts`) — plain async function that calls the API and returns typed data.
2. **Hook** (`*/hooks/use*.tsx`) — wraps the action with `useQuery` / `useMutation`, owns the query key and cache invalidation.

Pages import hooks, not actions directly.

### Auth state (`src/auth/store/auth.store.ts`)

Zustand store shape:
```ts
user: User | null           // { id, email, fullName, role }
token: string | null        // mirrored in localStorage
authStatus: 'checking' | 'Authenticated' | 'not-authenticated'
login(email, password): Promise<void>
logout(): Promise<void>
checkAuth(): Promise<void>  // polls GET /api/v1/auth/me every 90s
```

The Axios interceptor in `src/api/totalModa.api.ts` reads `token` from `localStorage` and injects `Authorization: Bearer` on every request automatically. A response interceptor treats any 401 on a request that carried a token as an expired/revoked session: the auth store (registered via `onUnauthorized`) clears the session and shows a toast, and `AdminRoute` redirects to login.

### Roles

| Role | Access |
|------|--------|
| `ADMIN` | Full access to all admin pages |
| `CAJERO` | Dashboard, POS (new sale), own sales history, sale detail, customers (credit), inventory (read-only: the adjust button is hidden and `PUT /inventory/stocks/adjust` is ADMIN-only). Everything else is wrapped in `RequireRole` in `src/router/index.tsx` (keep it in sync with `AdminSidebar`) |

### Key shared utilities (`src/lib/utils.ts`)

- `cn(...inputs)` — merges Tailwind classes via `clsx` + `tailwind-merge`
- `currencyFormatter(value)` — formats to MXN currency (`es-MX` locale)

### Tailwind CSS v4

No `tailwind.config.*` file — Tailwind is integrated via the Vite plugin (`@tailwindcss/vite`). Configuration goes in `src/index.css` using CSS-native `@theme`.

### Path alias

`@/` maps to `src/` (configured in both `vite.config.ts` and `tsconfig.json`).

### TypeScript

Strict mode with `noUnusedLocals`, `noUnusedParameters`, and `verbatimModuleSyntax` enabled. Use `import type` for type-only imports.

### Global types (`src/interfaces/index.ts`)

All shared API types live here: `User`, `Product`, `ProductVariant`, `Sale`, `SaleItem`, `Discount`, `DashboardStats`, `Page<T>` (pagination wrapper), etc.

### Backend API

Spring Boot microservices behind an API Gateway at `VITE_API_URL`. Public endpoints live under `/api/v1/public/**` (no auth). All other endpoints require JWT.

Excel report downloads use `axios({ responseType: 'blob' })` + `URL.createObjectURL`.
