package com.totalmoda.sales.client.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record ResolvedPriceResponse(
        UUID variantId,
        String sku,
        BigDecimal basePrice,
        BigDecimal discountedPrice,
        String discountName,
        String discountType
) {}
