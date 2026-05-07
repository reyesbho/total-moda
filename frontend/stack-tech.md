# Stack Tecnológico — TotalModa Shop

Referencia reutilizable para proyectos React modernos con las mismas tecnologías y patrones.

---

## Core

| Tecnología | Versión | Notas |
|---|---|---|
| React | 19.2.0 | Con React 19 y nuevo JSX transform |
| TypeScript | ~5.9.3 | Strict mode activado |
| Vite | 7.2.4 | Con plugin SWC (@vitejs/plugin-react-swc 4.2.2) |

**package.json — type:** `"module"` (ESModules)

**Build command:** `tsc -b && vite build`

---

## Routing

- **React Router** 7.12.0
- Tipo de router: `createHashRouter` (hash-based, sin servidor)
- Lazy loading en layouts (`React.lazy()`)
- Rutas protegidas con wrapper components personalizados (`AdminRoute`, `NotAuthenticatedRoutes`)

**Estructura de rutas:**
```
/        → ShopLayout (Home, product detail, gender filter)
/auth    → AuthLayout  (Login, Register) — lazy, bloqueada si autenticado
/admin   → AdminLayout (Dashboard, Products) — lazy, requiere auth + rol admin
*        → redirect a /
```

---

## State Management

- **Zustand** 5.0.10
- Un store por dominio (`src/auth/store/auth.store.ts`)
- Token persistido en `localStorage`
- Patrón de acciones asíncronas dentro del store

**Shape del auth store:**
```ts
user: User | null
token: string | null
authStatus: 'Authenticated' | 'not-authenticated' | 'checking'
```

---

## Data Fetching

- **TanStack Query** (react-query) 5.90.16
- **TanStack Query Devtools** 5.91.2
- **Axios** 1.13.2 — instancia configurada en `src/api/totalModa.api.ts`

**Patrón Actions + Hooks:**
- `*/actions/*.action.ts` — funciones async puras que llaman a la API y devuelven datos tipados
- `*/hooks/use*.tsx` — envuelven las actions con `useQuery` / `useMutation`, propietarios de query keys y caché

**Interceptor Axios:** agrega automáticamente `Authorization: Bearer <token>` desde localStorage.

**Auth check:** `useQuery` con `refetchInterval: 90_000` ms + `refetchOnWindowFocus: true`.

---

## Formularios

- **React Hook Form** 7.71.1
- Integración directa con componentes UI de Radix

---

## Estilos

- **Tailwind CSS** 4.1.18 — integrado vía `@tailwindcss/vite` (sin `tailwind.config.*`)
- **clsx** 2.1.1 + **tailwind-merge** 3.4.0 → función `cn()` en `src/lib/utils.ts`
- **tw-animate-css** 1.4.0 para animaciones

```ts
// src/lib/utils.ts
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
```

---

## UI Components

Estilo **shadcn** — wrappers propios sobre primitivas Radix sin estilos:

| Paquete | Versión |
|---|---|
| @radix-ui/react-checkbox | 1.3.3 |
| @radix-ui/react-label | 2.1.8 |
| @radix-ui/react-radio-group | 1.3.8 |
| @radix-ui/react-separator | 1.1.8 |
| @radix-ui/react-slot | 1.2.4 |
| class-variance-authority (CVA) | 0.7.1 |
| lucide-react | 0.562.0 |
| sonner (toasts) | 2.0.7 |

Componentes UI en `src/components/ui/`, componentes custom en `src/components/custom/`.

---

## TypeScript Config

```json
{
  "target": "ES2022",
  "module": "ESNext",
  "moduleResolution": "bundler",
  "jsx": "react-jsx",
  "strict": true,
  "noUnusedLocals": true,
  "noUnusedParameters": true,
  "allowImportingTsExtensions": true,
  "verbatimModuleSyntax": true,
  "baseUrl": ".",
  "paths": { "@/*": ["./src/*"] }
}
```

---

## Path Alias

`@/` → `src/` (configurado en `vite.config.ts` y `tsconfig.json`)

---

## Variables de Entorno

Copiar `.env.template` → `.env` antes de correr el proyecto.

```env
VITE_API_URL=http://localhost:3000/api
```

Prefijo `VITE_` obligatorio para que Vite exponga la variable al cliente.

---

## Linting

- **ESLint** 9.39.1 — flat config (`eslint.config.js`)
- **typescript-eslint** 8.46.4
- Plugins: `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `@tanstack/eslint-plugin-query`

---

## Estructura de Carpetas

```
src/
├── admin/              # Dominio admin (protegido)
│   ├── actions/
│   ├── components/
│   ├── hooks/
│   ├── layouts/
│   └── pages/
├── auth/               # Dominio autenticación
│   ├── actions/
│   ├── interfaces/
│   ├── layouts/
│   ├── pages/
│   └── store/          # Zustand store
├── shop/               # Dominio tienda pública
│   ├── actions/
│   ├── components/
│   ├── hooks/
│   ├── layouts/
│   └── pages/
├── components/
│   ├── ui/             # shadcn/Radix wrappers
│   └── custom/         # Componentes reutilizables + route guards
├── api/                # Instancia Axios
├── interfaces/         # Tipos globales compartidos
├── lib/                # Utilidades (cn)
├── mocks/
└── router/             # createHashRouter
```

**Principio:** cada dominio es autocontenido — pages, layouts, components, actions y hooks propios. Solo los primitivos verdaderamente compartidos van en `components/`.

---

## Comandos

```bash
npm run dev        # servidor de desarrollo (Vite)
npm run build      # type-check + build producción
npm run lint       # ESLint
npm run preview    # previsualizar build de producción
```

---

## Backend

API separada en NestJS (Teslo API). Este frontend solo consume endpoints REST autenticados con JWT.
