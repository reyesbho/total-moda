package com.totalmoda.inventory.dto.response;

import com.totalmoda.inventory.entity.Stock;

import java.time.Instant;
import java.util.UUID;

public record StockResponse(
        UUID id,
        UUID variantId,
        int quantity,
        Instant updatedAt
) {
    public static StockResponse from(Stock s) {
        return new StockResponse(s.getId(), s.getVariantId(), s.getQuantity(), s.getUpdatedAt());
    }
}
