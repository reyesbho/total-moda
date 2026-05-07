package com.totalmoda.product.dto.response;

import com.totalmoda.product.entity.Variant;

import java.math.BigDecimal;
import java.util.UUID;

/** Used by sales-service via internal call to resolve pricing at checkout. */
public record VariantDetailResponse(
        UUID variantId,
        UUID productId,
        String productName,
        String size,
        String color,
        String sku,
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
                v.getEffectivePrice(),
                v.isActive()
        );
    }
}
