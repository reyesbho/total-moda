---
name: project_customers_credit_module_plan
description: Plan de implementación FE para el nuevo módulo backend de Clientes/crédito ("fiado") — interfaces, actions/hooks, páginas y riesgos detectados
type: project
---

Backend agregó un módulo de Clientes con ventas a crédito ("fiado"), documentado en `../backend/api-spec.md` líneas ~1432-1670 (sección "Módulo: Clientes") y cambios relacionados en "Módulo: Ventas" (~1240-1430). El frontend (este repo) todavía NO tiene nada implementado para esto — esta memoria resume el plan entregado en la sesión de planificación (sin código todavía) para retomarlo sin re-explorar.

## Fuente de verdad
`../backend/api-spec.md` — leer directamente esa sección antes de implementar, por si cambia entre la planificación y la implementación real.

## Diseño de dominio propuesto
- `src/interfaces/index.ts`: agregar `Customer`, `CustomerPayload`, `CustomerBalance`, `CreditMovement`, `CreditMovementType`; extender `Sale` con `customerId`, `creditAmount`, `refundAmount` (todos nullable). Naming sigue la convención del repo de quitar el sufijo "Response" (`Sale` no `SaleResponse`, etc.)
- `src/admin/actions/customers/`: getCustomers, getCustomerDetail, customerMutations (create/update/deactivate), getCustomerBalance, getCustomerMovements, creditActions (payment/adjustment). NO implementar `credit-charges`/`credit-reversals` — son llamadas internas backend-a-backend (sales-service → customer-service), el spec dice explícitamente "no se llama manualmente desde el frontend salvo casos excepcionales".
- `src/admin/hooks/`: useCustomers.tsx, useCustomerDetail.tsx (agrupa detail+balance+movements de un mismo cliente), useCustomerMutations.tsx.
- `src/constants/customer.ts`: CREDIT_MOVEMENT_LABELS / CREDIT_MOVEMENT_COLORS, mismo patrón pastel que `sale-status.ts` (ver [[feedback_admin_visual_consistency]]).

**Decisión clave — CRUD de cliente vía Dialog, no rutas dedicadas:** a diferencia de Productos (`ProductFormPage` en ruta propia), se recomendó modelar creación/edición de Cliente como Dialogs (patrón `UsersPage.tsx`/`UserDialog`), NO como rutas `/admin/customers/new` o `/admin/customers/:id/edit`. Razón: el codebase NO tiene guard de rol a nivel de ruta (`AdminRoute` solo valida autenticación, el rol se filtra siempre inline por componente, ej. botón "Registrar devolución" en `SaleDetailPage.tsx`). Editar cliente y ajuste manual son solo-ADMIN; al no crear rutas para esas acciones, se elimina la superficie de URL que un CAJERO podría intentar visitar directamente, sin necesidad de inventar un `RequireRole` guard nuevo. Solo 2 rutas nuevas: `/admin/customers` (lista) y `/admin/customers/:id` (detalle con saldo + ledger).

## Riesgos/hallazgos detectados durante la exploración (importantes)
1. **Drift de `PaymentMethod`**: `api-spec.md` (sección "PaymentMethod", ~línea 1854) ya define `CASH | CARD | TRANSFER | MIXED` — sin `CHECK`. El frontend actual (`src/interfaces/index.ts`, `src/constants/sale-status.ts`, `POSPage.tsx`) todavía tiene `CASH | CARD | CHECK`. Esto NO fue mencionado por el usuario al pedir el plan de Clientes — es un hallazgo colateral. Confirmar con el usuario/backend antes de tocarlo; no asumir que es parte del alcance de Clientes.
2. Los endpoints `POST .../payments` y `POST .../adjustments` devuelven `CreditMovementResponse` (el movimiento creado), NO el balance actualizado — las mutations deben invalidar por separado `['customer', id]`, `['customer', id, 'balance']`, `['customer', id, 'movements']` (y `['customers']` si la lista muestra `currentBalance`). No hay atajo de `setQueryData` directo como en `useAdjustStock`.
3. No existe endpoint documentado para "reactivar" un cliente desactivado (`PUT` no incluye `active` en el body, solo `POST /credit-charges` no aplica). Antes de exponer un botón "Desactivar" sin retorno, confirmar con backend si existe forma de reactivar.
4. `SaleResponse`/`Sale` no incluye `customerName`, solo `customerId` — mostrar el nombre en `SaleDetailPage` requiere una query adicional (`useCustomerDetail`); agregar una columna "Cliente" en `SalesListPage` (admin, todas las ventas) implicaría N+1 queries — no recomendado sin que backend agregue el nombre al DTO.
5. Completar venta con crédito: `creditAmount` se valida en frontend (0 ≤ creditAmount ≤ totalAmount) pero el `availableCredit` puede quedar desactualizado por condiciones de carrera (otra venta concurrente); backend es la fuente de verdad (422 si excede `creditLimit`). Recomendado: bloquear en FE los casos obviamente inválidos, advertir (no bloquear duro) contra `availableCredit` potencialmente stale, y siempre mostrar el mensaje de error del backend vía `extractErrorMessage`.

**Why:** Para que una futura sesión de implementación no tenga que re-leer todo `api-spec.md` ni re-derivar las decisiones de diseño (Dialog vs ruta, naming de interfaces, qué endpoints NO implementar).
**How to apply:** Al iniciar la implementación real de este módulo, releer esta memoria primero, verificar que `api-spec.md` no haya cambiado desde esta fecha, y seguir el orden: interfaces → actions/hooks → constants → páginas Clientes → router/sidebar → integración POS/ventas.
