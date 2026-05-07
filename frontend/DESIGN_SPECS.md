# Design Specifications — TotalModa Shop

## Stack de diseño

- **Tailwind CSS v4** vía plugin `@tailwindcss/vite` (sin archivo `tailwind.config`)
- **Radix UI** como base de componentes (`@radix-ui/*`)
- **shadcn/ui** como capa de estilo sobre Radix (patrón CVA + `cn()`)
- **lucide-react** para todos los íconos
- **sonner** para toasts/notificaciones

---

## Tokens de color (CSS Variables — modo claro)

Definidos en `index.css` con `oklch`. Equivalentes aproximados en hex para referencia:

| Token | Valor oklch | Equivalente |
|---|---|---|
| `--background` | `oklch(1 0 0)` | `#ffffff` |
| `--foreground` | `oklch(0.145 0 0)` | `#111111` |
| `--primary` | `oklch(0.205 0 0)` | `#1a1a1a` (negro casi puro) |
| `--primary-foreground` | `oklch(0.985 0 0)` | `#fafafa` |
| `--secondary` | `oklch(0.97 0 0)` | `#f7f7f7` |
| `--muted` | `oklch(0.97 0 0)` | `#f7f7f7` |
| `--muted-foreground` | `oklch(0.556 0 0)` | `#737373` |
| `--border` | `oklch(0.922 0 0)` | `#e5e5e5` |
| `--destructive` | `oklch(0.577 0.245 27.325)` | rojo |
| `--ring` | `oklch(0.708 0 0)` | `#b0b0b0` |

**El sistema de color es completamente acromático (grises + negro/blanco).** Los únicos colores saturados son utilitarios de Tailwind usados directamente en clases (`blue-500`, `green-500`, etc.) dentro del panel de admin.

### CSS Variables completas (pegar en `index.css`)

```css
@import "tailwindcss";
@import "tw-animate-css";

@custom-variant dark (&:is(.dark *));

@theme inline {
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);
  --radius-2xl: calc(var(--radius) + 8px);
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
}

:root {
  --radius: 0.625rem;
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.145 0 0);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.145 0 0);
  --primary: oklch(0.205 0 0);
  --primary-foreground: oklch(0.985 0 0);
  --secondary: oklch(0.97 0 0);
  --secondary-foreground: oklch(0.205 0 0);
  --muted: oklch(0.97 0 0);
  --muted-foreground: oklch(0.556 0 0);
  --accent: oklch(0.97 0 0);
  --accent-foreground: oklch(0.205 0 0);
  --destructive: oklch(0.577 0.245 27.325);
  --border: oklch(0.922 0 0);
  --input: oklch(0.922 0 0);
  --ring: oklch(0.708 0 0);
}

.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --card: oklch(0.205 0 0);
  --card-foreground: oklch(0.985 0 0);
  --primary: oklch(0.922 0 0);
  --primary-foreground: oklch(0.205 0 0);
  --secondary: oklch(0.269 0 0);
  --secondary-foreground: oklch(0.985 0 0);
  --muted: oklch(0.269 0 0);
  --muted-foreground: oklch(0.708 0 0);
  --accent: oklch(0.269 0 0);
  --accent-foreground: oklch(0.985 0 0);
  --destructive: oklch(0.704 0.191 22.216);
  --border: oklch(1 0 0 / 10%);
  --input: oklch(1 0 0 / 15%);
  --ring: oklch(0.556 0 0);
}

@layer base {
  * { @apply border-border outline-ring/50; }
  body { @apply bg-background text-foreground; }
}

@theme {
  --font-montserrat: 'Montserrat Alternates', sans-serif;
}
```

---

## Tipografía

| Fuente | Uso | Clase Tailwind |
|---|---|---|
| **Montserrat Alternates** | Logo, hero title (`h1`) | `font-montserrat` |
| System sans-serif | Todos los demás textos | (herencia) |

> Cargar desde Google Fonts: `Montserrat+Alternates:wght@400;500;600;700`

### Escala tipográfica en uso

| Elemento | Clases |
|---|---|
| Hero / Jumbotron | `text-4xl lg:text-5xl font-montserrat tracking-tight` |
| Título de sección | `text-3xl font-light` |
| Subtítulo hero | `text-xl text-muted-foreground` |
| Título de card (admin) | `text-xl font-semibold text-slate-800` |
| Precio producto | `font-semibold text-lg` |
| Nombre producto | `font-medium text-sm tracking-tight` |
| Categoría / meta | `text-xs text-muted-foreground uppercase` |
| Footer nav items | `text-sm text-muted-foreground` |

---

## Border Radius

Sistema derivado de `--radius: 0.625rem` (10px):

| Clase | Valor |
|---|---|
| `rounded-sm` | 6px |
| `rounded-md` | 8px |
| `rounded-lg` | 10px |
| `rounded-xl` | 14px |
| `rounded-2xl` | 18px |
| `rounded-full` | 9999px (píldoras, avatares) |

---

## Componentes

### Button

6 variantes × 6 tamaños. Las más usadas:

| Variante | Aspecto | Uso típico |
|---|---|---|
| `default` | Fondo negro, texto blanco | CTA principal |
| `outline` | Borde + fondo blanco, hover gris | Acciones secundarias |
| `ghost` | Sin borde ni fondo, hover gris | Íconos de navegación |
| `destructive` | Rojo | Acciones peligrosas (admin) |

| Tamaño | Alto | Uso |
|---|---|---|
| `sm` | `h-8` | Header, filtros, tablas |
| `default` | `h-9` | Formularios |
| `lg` | `h-10` | CTAs prominentes |
| `icon` | `size-9` | Botones de un solo ícono |

### Card (shadcn)

```
bg-card text-card-foreground rounded-xl border py-6 shadow-sm
```

La `ProductCard` deshabilita borde y sombra (`border-0 shadow-none`) y los reemplaza con hover de imagen.

### Input

```
border border-slate-300 rounded-lg px-4 py-3
focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200
```

Estado de error: `border-red-500`.

---

## Layouts

### ShopLayout

```
min-h-screen bg-background
  ├── Header  (sticky top-0 z-50, h-16)
  ├── <Outlet>
  └── Footer  (border-t py-12 mt-16)
```

Todos los contenedores internos: `container mx-auto px-4 lg:px-8`.

### Header (tienda)

```
sticky top-0 z-50 w-full border-b backdrop-blur bg-slate-50
  └── h-16 flex items-center justify-between
        ├── Logo
        ├── Nav desktop  (hidden md:flex space-x-8)
        │     text-sm font-medium | activo: underline underline-offset-4
        └── Acciones
              Search input (w-64 h-9 pl-9, ícono Search absoluto)
              Button Login/Logout  variant="default" size="sm"
              Button Admin         variant="destructive" size="sm"
```

### Página de listado (tienda)

```
Jumbotron   (py-2 bg-muted/30, texto centrado)
ProductsGrid
  ├── Toolbar: título + contador + toggle grid/list + botón filtros mobile
  └── flex gap-8
        ├── FilterSidebar  (w-64, hidden lg:block)
        └── Grid: grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6
```

### ProductCard

```
Card (border-0 shadow-none, hover escala imagen)
  └── aspect-square overflow-hidden rounded-lg bg-muted
        img: object-cover | hover:scale-105 duration-300
  └── pt-6 px-4 pb-4 space-y-3
        ├── h3: font-medium text-sm tracking-tight
        ├── p:  text-xs uppercase text-muted-foreground
        └── flex justify-between
              precio: font-semibold text-lg
              Button "Agregar": opacity-0 → group-hover:opacity-100 duration-300
                variant="outline" size="sm" h-8
                hover:bg-primary hover:text-primary-foreground
```

### FilterSidebar

```
w-64 space-y-6
  ├── Tallas: grid grid-cols-3 gap-2
  │     activo: variant="default" / inactivo: variant="outline"  size="sm" h-8
  ├── <Separator />
  └── Precio: RadioGroup space-y-3
        RadioGroupItem (Radix) + Label text-sm cursor-pointer
```

Rangos de precio: `any` | `0-50` | `50-100` | `100-200` | `200+`

### AuthLayout

```
flex min-h-svh items-center justify-center bg-muted p-6 md:p-10
  └── w-full max-w-sm md:max-w-3xl
```

### LoginPage

```
Card overflow-hidden p-0
  └── CardContent grid p-0 md:grid-cols-2
        ├── form p-6 md:p-8
        │     Logo + "Ingresar"
        │     Label + Input (email, password)
        │     Button w-full "Ingresar"
        │     Divider "o continua con"
        │     3 botones OAuth outline (Apple, Google, Meta)
        │     Link "¿No tienes cuenta?"
        └── div bg-muted hidden md:block  ← imagen decorativa
```

### AdminLayout

```
bg-gray-50 flex
  ├── AdminSidebar  (bg-white border-r, toggle w-64 ↔ w-18, transition-all duration-300)
  └── flex-1 flex-col
        ├── AdminHeader  (bg-white border-b h-18)
        └── main p-6
```

### AdminSidebar

```
Ítem activo:   bg-blue-50 text-blue-600 border-r-2 border-blue-600
Ítem inactivo: text-gray-600 hover:bg-gray-50 hover:text-gray-900
Avatar:        w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600
```

### AdminHeader

```
bg-white border-b border-gray-200 px-6 py-4 h-18
  ├── Search: w-full max-w-md, pl-10, border rounded-lg, focus:ring-2 focus:ring-blue-500
  └── Acciones: íconos Bell/MessageSquare/Settings (p-2 rounded-lg hover:bg-gray-100)
               Avatar: w-8 h-8 rounded-full from-blue-500 to-purple-600
```

### Dashboard — StatCards

```
bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow
  ├── título:  text-sm font-medium text-gray-600
  ├── valor:   text-3xl font-bold text-gray-900
  ├── badge:   rounded-full text-xs px-2 py-1
  │     positivo → text-green-600 bg-green-50
  │     negativo → text-red-600   bg-red-50
  └── ícono:   p-3 rounded-lg bg-{color}-500, text-white, size={24}
```

Colores de ícono: `bg-blue-500` · `bg-green-500` · `bg-purple-500` · `bg-orange-500`

### Formulario de producto (Admin)

Layout `lg:grid-cols-3`:

- **Columnas 1-2 (main):** Información básica · Tallas · Tags
- **Columna 3 (sidebar):** Imágenes (drag & drop) · Estado/inventario

Cada sección: `bg-white rounded-xl shadow-lg border border-slate-200 p-6`

Badge de inventario dinámico:

```
stock > 5     → bg-green-100  text-green-800   "En stock"
0 < stock ≤ 5 → bg-yellow-100 text-yellow-800  "Bajo stock"
stock = 0     → bg-red-100    text-red-800     "Sin stock"
```

### Footer (tienda)

```
border-t py-12 px-4 mt-16
  └── grid grid-cols-1 md:grid-cols-4 gap-8
        col 1: Logo + descripción (text-sm text-muted-foreground)
        cols 2-4: Listas de links
                  título: font-medium mb-4
                  items:  text-sm text-muted-foreground hover:text-foreground
  border-t mt-8 pt-8 text-center text-sm text-muted-foreground  ← copyright
```

---

## Utilidades clave

| Utilidad | Descripción |
|---|---|
| `cn()` | `clsx` + `tailwind-merge` — fusión condicional de clases |
| `currencyFormater(n)` | `toLocaleString('es-MX', { style:'currency', currency:'MXN' })` |
| Íconos | Todos de `lucide-react` |
| Toasts | `sonner` — `toast.success(msg)` / `toast.error(msg, { position:'top-right' })` |

---

## Dependencias necesarias

```json
{
  "@radix-ui/react-checkbox": "^1.x",
  "@radix-ui/react-label": "^2.x",
  "@radix-ui/react-radio-group": "^1.x",
  "@radix-ui/react-separator": "^1.x",
  "@radix-ui/react-slot": "^1.x",
  "@tailwindcss/vite": "^4.x",
  "class-variance-authority": "^0.7.x",
  "clsx": "^2.x",
  "lucide-react": "^0.5x",
  "sonner": "^2.x",
  "tailwind-merge": "^3.x",
  "tailwindcss": "^4.x",
  "tw-animate-css": "^1.x"
}
```
