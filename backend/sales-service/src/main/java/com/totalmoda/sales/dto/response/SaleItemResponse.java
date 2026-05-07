package com.totalmoda.sales.dto.response;

import com.totalmoda.sales.entity.SaleItem;

import java.math.BigDecimal;
import java.util.UUID;

public record SaleItemResponse(
        UUID id,
        UUID variantId,
        String productName,
        String sku,
        String size,
        String color,
        BigDecimal unitPrice,
        BigDecimal originalPrice,
        String discountName,
        int quantity,
        BigDecimal subtotal
) {
    public static SaleItemResponse from(SaleItem item) {
        return new SaleItemResponse(
                item.getId(), item.getVariantId(), item.getProductName(),
                item.getSku(), item.getSize(), item.getColor(),
                item.getUnitPrice(), item.getOriginalPrice(), item.getDiscountName(),
                item.getQuantity(), item.getSubtotal()
        );
    }
}
