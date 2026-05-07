package com.totalmoda.product.dto.response;

import com.totalmoda.product.entity.Variant;

import java.math.BigDecimal;
import java.util.UUID;

public record VariantSearchResponse(
        UUID id,
        String sku,
        String size,
        String color,
        BigDecimal effectivePrice,
        boolean active,
        UUID productId,
        String productName,
        BigDecimal basePrice
) {
    public static VariantSearchResponse from(Variant v) {
        return new VariantSearchResponse(
                v.getId(),
                v.getSku(),
                v.getSize(),
                v.getColor(),
                v.getEffectivePrice(),
                v.isActive(),
                v.getProduct().getId(),
                v.getProduct().getName(),
                v.getProduct().getBasePrice()
        );
    }
}
