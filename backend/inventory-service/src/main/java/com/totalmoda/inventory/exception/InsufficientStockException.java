package com.totalmoda.inventory.exception;

import java.util.UUID;

public class InsufficientStockException extends RuntimeException {
    public InsufficientStockException(UUID variantId, int requested, int available) {
        super("Insufficient stock for variant " + variantId
                + ": requested=" + requested + ", available=" + available);
    }
}
