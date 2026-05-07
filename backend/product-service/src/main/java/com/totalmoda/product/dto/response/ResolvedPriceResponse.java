package com.totalmoda.product.dto.response;

import java.math.BigDecimal;
import java.util.UUID;

/** Returned to sales-service: final price after best applicable discount. */
public record ResolvedPriceResponse(
        UUID variantId,
        String sku,
        BigDecimal basePrice,
        BigDecimal discountedPrice,
        String discountName,
        String discountType
) {}
