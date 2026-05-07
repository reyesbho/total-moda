---
name: TotalModa Frontend Project Context
description: Stack, structure, and key decisions for the TotalModa frontend project
type: project
---

TotalModa is a POS/e-commerce frontend for a fashion store. The project lives at `C:\Users\reyes\OneDrive\Documentos\reyes\claude\total_moda\frontend`.

Stack: React 19, TypeScript 5.8, Vite 6 + @vitejs/plugin-react-swc 4, React Router 7 (hash router), Zustand 5, TanStack Query 5, Axios 1, React Hook Form 7, Tailwind CSS 4 + @tailwindcss/vite, tw-animate-css, clsx + tailwind-merge + CVA, lucide-react, sonner, Radix UI primitives (checkbox, label, radio-group, separator, slot).

Architecture: src is split into `shop/`, `auth/`, `admin/` feature areas, each with their own `layouts/` folder. Shared code lives in `src/lib/`, `src/api/`, `src/interfaces/`, `src/router/`. No App.tsx — entry point is `src/main.tsx` → RouterProvider directly.

Path alias `@/` maps to `src/`. Requires `src/vite-env.d.ts` with `/// <reference types="vite/client" />` for `import.meta.env` and CSS imports to work under strict TS.

Two user roles: ADMIN and CAJERO. Backend API base URL via `VITE_API_URL` env var. Auth token stored in `localStorage` key `'token'`, injected via Axios request interceptor.

CSS design tokens: Tailwind v4 `@theme` block with oklch color palette, Montserrat Alternates as brand font loaded from Google Fonts.

Auth pattern (Phase 2, completed): Zustand store `useAuthStore` at `src/auth/store/auth.store.ts` holds `user`, `token`, `authStatus` ('checking'|'Authenticated'|'not-authenticated'). On app load, if token exists in localStorage → authStatus starts as 'checking'. `AdminRoute` guard wraps `/admin` and calls `checkAuthAction` via TanStack Query (queryKey `['auth','check']`, refetchInterval 90s). `NotAuthenticatedRoute` guard wraps `/auth` layout. shadcn UI primitives live in `src/components/ui/` (button, input, label, card). Route guards in `src/components/custom/` (AdminRoute, NotAuthenticatedRoute). Login page at `src/auth/pages/LoginPage.tsx` uses React Hook Form, shows inline field errors + global error message from `error.response?.data?.title`.

**Why:** Fashion store POS system needing both admin (inventory, reports, discounts) and cashier (sales) flows plus a public shop view.

**How to apply:** When building new features, place them in the appropriate feature area (shop/auth/admin). Use the interfaces in `src/interfaces/index.ts` as the source of truth for API shapes. Use `totalModaApi` from `src/api/totalModa.api.ts` for all HTTP calls. Wrap admin routes with `<AdminRoute>`, auth routes with `<NotAuthenticatedRoute>` (via AuthLayout).
