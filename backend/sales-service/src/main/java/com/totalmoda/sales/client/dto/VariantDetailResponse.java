package com.totalmoda.sales.client.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record VariantDetailResponse(
        UUID variantId,
        UUID productId,
        String productName,
        String size,
        String color,
        String sku,
        BigDecimal effectivePrice,
        boolean active
) {}
