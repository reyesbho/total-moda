---
name: project_customer_credit_design
description: Diseño e implementación de la feature de clientes y ventas a crédito ("fiado"), incluida la devolución con reversa parcial de crédito
type: project
---

El 2026-07-02 el usuario pidió un análisis de diseño para agregar manejo de clientes con ventas a crédito; el mismo día se implementó completamente (código + tests + docs), y más tarde ese día se agregó devolución con reversa de crédito. **Estado: implementado y verificado (`mvn test` en verde en `customer-service` y `sales-service`), no es un diseño pendiente.**

**Decisión de servicio**: nuevo `customer-service` (puerto 8087, schema `customers`), separado de `sales-service`, siguiendo el mismo criterio que ya llevó a separar `inventory-service` (entidad con ciclo de vida propio que trasciende la venta individual).

**Modelo de datos propuesto**:
- `Customer`: id, fullName, documentId, phone, email, active (soft delete), creditLimit nullable, currentBalance (campo cache derivado, NO fuente de verdad).
- `CustomerCreditMovement`: ledger INMUTABLE (igual patrón que `inventory.inventory_entries`), campos: id, customerId (FK lógica sin FK física), type enum (CHARGE|PAYMENT|ADJUSTMENT), amount, saleId nullable, referenceNote, createdBy, createdAt. Se rechazó explícitamente un `balance` mutable puro por pérdida de auditoría — mismo razonamiento que ya aplicaron a stock.
- Locking pesimista sobre `Customer` (no sobre el ledger, que es append-only) para evitar carreras en cobros concurrentes — mismo patrón que `StockRepository.findByVariantIdForUpdate`.

**Integración con Sale**: NO se agrega `CREDIT` al enum `PaymentMethod` (que hoy es `CASH, CARD, TRANSFER, MIXED` — ver [[project_sale_payment_method]] si se crea esa memoria). En vez de eso, `Sale` gana `customerId` (UUID nullable) y `creditAmount` (BigDecimal nullable, permite pago mixto efectivo+fiado). El cargo a `customer-service` se hace dentro del mismo `@Transactional` de `SaleService.complete()`, después del decremento de stock, con compensación (increment de stock) si el cargo de crédito falla — extendiendo la saga existente a un tercer participante.

**Pagos parciales**: son simplemente movimientos `type=PAYMENT` en el mismo ledger, no una tabla separada `credit_payments`.

**Roles**: ADMIN y CAJERO pueden ambos crear ventas a crédito y registrar abonos. Solo ADMIN puede hacer ajustes manuales (`type=ADJUSTMENT`), editar `creditLimit`, y ver el reporte de cartera. No requiere cambios en auth-service (solo `@PreAuthorize` en customer-service).

**Devolución de venta a crédito (agregado el mismo día, tras confirmación con ejemplo numérico del usuario)**: al devolver una venta a crédito hay que distinguir lo que el cliente aún debía de lo que ya había pagado.
- Fórmula: `reversedAmount = min(sale.creditAmount, customer.currentBalance)` — se anula del saldo del cliente (nunca queda negativo) vía un nuevo movimiento de ledger `CreditMovementType.REVERSAL` (mismo patrón inmutable que CHARGE/PAYMENT/ADJUSTMENT).
- `refundAmount = sale.creditAmount - reversedAmount` — la porción que el cliente ya había pagado; la tienda se la reembolsa en efectivo. Esto **no** es un movimiento de crédito (no toca el ledger ni `current_balance`) — es una acción de caja, y se persiste en `sales.sales.refund_amount` (nueva columna, NULL si la venta no era a crédito, ZERO si era a crédito pero sin abonos previos).
- Casos límite: sin abonos previos → `reversedAmount = creditAmount`, `refundAmount = 0`. Ya pagado todo → `reversedAmount = 0` (no se crea movimiento REVERSAL, el CHECK `amount > 0` lo impediría), `refundAmount = creditAmount` completo.
- `customer-service`: nuevo endpoint `POST /api/v1/customers/{id}/credit-reversals`, servicio `CustomerCreditService.reverse()` con locking pesimista + idempotencia (por `customerId`+`saleId`+`REVERSAL`, vía `CustomerCreditMovementRepository.findFirstByCustomerIdAndSaleIdAndMovementType`) para tolerar reintentos de Feign sin duplicar el movimiento — en el replay, `refundAmount` se recalcula contra el `amount` del movimiento ya persistido, nunca contra el balance actual (que pudo cambiar).
- `sales-service`: `SaleService.returnSale()` extendido — tras incrementar stock, si la venta era a crédito llama a `customerServiceClient.reverse()`; si falla, compensa re-decrementando el stock (mismo patrón de compensación que ya existía en `complete()`) y relanza.
- Migraciones: `customer-service` V4 agrega `REVERSAL` a los CHECK de `customer_credit_movements` (los nombres de constraint compuestos autogenerados por Postgres para checks multi-columna NO llevan sufijo de columna — ej. `customer_credit_movements_check`, no `..._amount_check`; verificado empíricamente contra una instancia real de Postgres 16 antes de escribir la migración, porque el nombre adivinado inicialmente estaba mal). `sales-service` V5 agrega `refund_amount` a `sales.sales`.

**Por qué importa**: si el usuario retoma esta feature en una conversación futura, esto ya está implementado end-to-end — no rediseñar ni reimplementar desde cero. Antes de tocar código relacionado, releer este archivo y verificar que los nombres de archivo/clase siguen existiendo (puede haber cambiado desde entonces).
