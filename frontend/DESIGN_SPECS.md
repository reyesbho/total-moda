# Sistema de diseño — TotalModa

Fuente de verdad: `src/index.css` (tokens) y `src/components/ui` + `src/components/custom` (componentes).
Este documento explica las decisiones; si algo no coincide con el código, manda el código.

## Dirección

- **Panel (admin):** herramienta de trabajo diario para caja e inventario. Neutro, denso pero legible, sin decoración. La información se jerarquiza con tipografía y espacio, no con color.
- **Tienda (pública):** catálogo para consultar tallas y disponibilidad antes de ir a la tienda física. Fotografía protagonista, texto sobrio.
- **Un solo acento:** carmín de grana cochinilla (`--brand`). Se usa para marca, foco, descuentos y el indicador de navegación activa. Las acciones principales usan **tinta** (`--primary`), no el carmín, para que el acento conserve su significado.

## Stack

Tailwind CSS v4 (`@theme` en `index.css`, sin `tailwind.config`), primitivas estilo shadcn (CVA + `cn()`), Radix (label, slot, checkbox, radio-group, separator), lucide-react, sonner. Sin modo oscuro (no se usaba en ninguna pantalla).

## Color

Todos los valores en `oklch`. Contrastes medidos sobre blanco / sobre `canvas`.

| Token | Uso | Contraste |
|---|---|---|
| `background` / `card` | Superficies (blanco) | — |
| `canvas` | Fondo del panel, cabeceras de tabla, pie de la tienda | — |
| `foreground` / `primary` | Texto y botón principal (tinta) | 17.7:1 |
| `muted-foreground` | Texto secundario, metadatos | 6.0:1 / 5.7:1 |
| `border` | Separadores y contorno de tarjetas (decorativo) | 1.3:1 |
| `input` | Borde de controles de formulario (WCAG 1.4.11) | 3.4:1 / 3.2:1 |
| `brand` (= `ring`) | Marca, anillo de foco, precios rebajados | 6.7:1 |
| `destructive` | Errores y acciones destructivas | 5.9:1 |
| `success` / `warning` / `info` | Estados | ≥ 6.2:1 |
| `*-soft` | Fondo de badges y avisos del mismo tono | texto del tono sobre su soft ≥ 5.3:1 |

Reglas:
- No usar colores de la paleta de Tailwind (`green-600`, `amber-500`…) para estados: usar los tokens semánticos.
- El color nunca es el único indicador: los badges de estado llevan texto y los de existencias un punto + texto.
- Excepción documentada: el botón "Preguntar por WhatsApp" usa `#15803d` (blanco encima 5.0:1) por reconocimiento de marca.

## Tipografía

| Familia | Uso |
|---|---|
| Geist | Toda la interfaz |
| Geist Mono | SKU, códigos de barras, folios |
| Montserrat Alternates | Solo el logotipo `TotalModa` (identidad existente) |

Escala: título de página 22px semibold (`PageHeader`), título de tarjeta 15px semibold, cuerpo 14px, etiquetas 13px medium, metadatos 12–13px. En la tienda los titulares suben a 28–36px (catálogo/detalle) y hasta 60px en el hero. Mayúsculas sostenidas no se usan en etiquetas. Las tablas usan cifras tabulares.

## Forma y elevación

Radio base 8px (`--radius`); controles `rounded-md`, tarjetas `rounded-xl`. Sombras: `shadow-xs` en tarjetas, `shadow-lg` en diálogos y hojas.

## Componentes base (`components/ui`)

| Componente | Notas |
|---|---|
| `Button` | Variantes `default` (tinta), `brand`, `destructive`, `outline`, `secondary`, `ghost`, `link`. Tamaños `sm` 32px, `default` 36px, `lg` 44px, `icon` 36px, `icon-sm` 32px. Los SVG se dimensionan solos. |
| `Badge` | `<span>`; variantes `default`, `secondary`, `outline`, `brand`, `success`, `warning`, `info`, `destructive`; prop `dot`. |
| `Card` | `CardTitle` es un `h2`. `CardHeader` admite acciones a la derecha. |
| `Input` / `Textarea` / `Select` | Comparten `controlClasses` (borde `input`, foco con anillo carmín, `aria-invalid` en rojo). `Select` es nativo; `containerClassName` controla el ancho del contenedor. |
| `Dialog` | Sin portal (la impresión de etiquetas oculta `#root`). `aria-labelledby/-describedby` automáticos, trampa de foco, Esc, bloqueo de scroll, devuelve el foco. Hoja inferior en móvil. Enfoca `[data-autofocus]` o el primer campo. |
| `Sheet` | Menú lateral móvil; misma gestión de foco que `Dialog` (sin enfocar campos para no abrir el teclado). |
| `Switch` | Reenvía `aria-label`. |
| `Table` | Cabecera sobre `canvas`, filas con hover, celdas `px-4 py-3`. |

La gestión de foco compartida vive en `src/lib/use-modal-behavior.ts`.

## Componentes compartidos (`components/custom`)

| Componente | Uso |
|---|---|
| `PageHeader` | Título (h1), descripción, badge, acciones y botón de volver. Toda página del panel empieza con él. |
| `EmptyState` | Vacío, sin resultados o error (`tone="error"` → `role=alert`). Siempre dice qué hacer después. |
| `Pagination` | Paginación de tablas del panel (página base 0). |
| `SearchInput` | Campo de búsqueda con ícono. |
| `StatCard` | Indicadores del dashboard y del detalle de cliente. |
| `FieldError` | Error de campo con `role=alert`; enlazar con `aria-describedby`. |
| `BrandMark` | Monograma "TM" + logotipo. |
| `ConfirmDialog` | Confirmaciones; el foco inicial va a "Cancelar". Acepta `isPending`. |

Mapeos de estado → variante de badge: `SALE_STATUS_VARIANT` (`constants/sale-status.ts`), `CREDIT_MOVEMENT_VARIANT` (`constants/customer.ts`); nombres de rol en `ROLE_LABELS` (`constants/roles.ts`).

## Layouts

- **AdminLayout:** barra lateral de 240px colapsable a 64px (estado en `localStorage`, clave `tm.admin.sidebar-collapsed`); por debajo de `lg` se sustituye por un `Sheet`. Enlace "Saltar al contenido", scroll al inicio en cada navegación, contenido con ancho máximo de 1400px sobre `canvas`.
- **ShopLayout:** cabecera fija translúcida, contenido en `shop-container` (máx. 1280px, márgenes 16/24/32px), pie sobre `canvas`.
- **AuthLayout:** formulario a la izquierda; panel carmín con el logotipo a partir de `lg`.

## Patrones

- **Formularios:** etiqueta siempre visible, error bajo el campo con `FieldError`, botón de guardar con estado "Guardando…" y spinner.
- **Tablas:** columnas secundarias ocultas en móvil (`hidden md:table-cell`), acciones con `aria-label` que incluye el nombre del registro, encabezado "Acciones" solo para lectores de pantalla.
- **Textos:** frases en tono directo y en minúscula inicial ("Nueva venta", no "NUEVA VENTA"); los vacíos y errores indican la siguiente acción.
- **Movimiento:** solo en respuesta a acciones (abrir diálogos y hojas). Respeta `prefers-reduced-motion`.
