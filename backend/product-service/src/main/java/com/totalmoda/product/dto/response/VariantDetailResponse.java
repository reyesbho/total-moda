package com.totalmoda.product.dto.response;

import com.totalmoda.product.entity.Variant;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Used by sales-service via internal Feign call to resolve pricing at checkout.
 *
 * NOTA DE COMPATIBILIDAD: el campo {@code barcode} fue agregado en V8 de la migracion.
 * Es nullable por diseno (las variantes existentes no tienen codigo asignado).
 * El deserializador de Feign en sales-service ignora campos desconocidos por defecto
 * (Jackson FAIL_ON_UNKNOWN_PROPERTIES = false), por lo que no se requiere cambio
 * en sales-service para recibir este campo. Si sales-service necesita usarlo,
 * debe agregar el campo a su propia copia del DTO o usar un cliente compartido.
 */
public record VariantDetailResponse(
        UUID variantId,
        UUID productId,
        String productName,
        String size,
        String color,
        String sku,
        String barcode,          // nullable: null indica que no tiene codigo de barras asignado
        BigDecimal effectivePrice,
        boolean active
) {
    public static VariantDetailResponse from(Variant v) {
        return new VariantDetailResponse(
                v.getId(),
                v.getProduct().getId(),
                v.getProduct().getName(),
                v.getSize(),
                v.getColor(),
                v.getSku(),
                v.getBarcode(),
                v.getEffectivePrice(),
                v.isActive()
        );
    }
}
