package com.totalmoda.report.client.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record SaleItemResponse(
        UUID variantId,
        String productName,
        String sku,
        String size,
        String color,
        BigDecimal unitPrice,
        int quantity,
        BigDecimal subtotal
) {}
