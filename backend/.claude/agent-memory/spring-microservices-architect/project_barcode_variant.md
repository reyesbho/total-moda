---
name: project-barcode-variant
description: Barcode support added to Variant entity in product-service — EAN-13 generation algorithm, field constraints, endpoint design, and Feign compatibility notes
metadata:
  type: project
---

Campo `barcode` agregado a `products.variants` en migracion V8. Nullable, unique, VARCHAR(50).

**Why:** soporte de scanner en POS del cajero — el cajero escanea un producto fisico y el sistema resuelve la variante y precio sin conocer SKU o UUID.

**Algoritmo EAN-13 implementado:**
- Prefijo `200` (rango GS1 para uso interno de empresa, nunca colisiona con codigos de mercado).
- Formato: `200` + 9 digitos aleatorios (SecureRandom) + 1 checkdigit calculado.
- Checkdigit: pesos alternos 1/3 sobre los 12 primeros digitos, formula `(10 - sum%10) % 10`.
- Metodo `calculateEan13CheckDigit` es `static` package-private para permitir test directo sin mock.
- `generateRandomBarcode()` NO consulta la base de datos ni reintenta ante colision — genera y devuelve el codigo sin verificar unicidad contra `variants.barcode`. La unicidad real solo se aplica cuando el codigo se envia en `create`/`update` via `VariantRequest.barcode` (ahi si se valida con `existsByBarcode`).

**Endpoints nuevos (implementados, verificado en VariantController):**
- `GET /api/v1/variants/barcode/{code}` — acceso autenticado cualquier rol (CAJERO incluido)
- `GET /api/v1/barcodes/generate` — acceso autenticado cualquier rol, retorna `BarcodeResponse` con 200. No persiste, no requiere variantId ni body, no tiene restriccion ADMIN. Es responsabilidad del cliente enviar el codigo devuelto en un `create`/`update` posterior, donde si se valida unicidad.

**Compatibilidad Feign con sales-service:**
- `VariantDetailResponse` es consumido por sales-service via Feign.
- El campo `barcode` fue agregado al record; Jackson ignora campos desconocidos por defecto.
- sales-service NO requiere cambio para recibir el campo; si lo necesita usarlo debe agregarlo a su copia del DTO.

**Semantica de update (PUT):**
- `variant.setBarcode(null)` en update limpia el barcode si el cliente no lo envia (PUT = reemplazo completo).
- Para reasignar barcode manualmente: usar `PUT /api/v1/variants/{id}` con el campo `barcode`.
- `create`/`update` lanzan `ConflictException` (409) si el `barcode` enviado ya esta asignado a otra variante; en `update` solo se valida si el valor cambio respecto al actual.

**How to apply:** al trabajar con Variant, recordar que barcode es nullable y distinto de SKU. Los endpoints del scanner usan `barcode/{code}`, no SKU.
