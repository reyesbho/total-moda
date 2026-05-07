package com.totalmoda.sales.client.dto;

import java.util.List;
import java.util.UUID;

public record StockIncrementRequest(UUID saleId, List<Item> items) {
    public record Item(UUID variantId, int quantity) {}
}
