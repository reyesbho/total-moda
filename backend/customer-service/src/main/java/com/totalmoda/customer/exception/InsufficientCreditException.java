package com.totalmoda.customer.exception;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Se lanza cuando un cargo a crédito excedería el {@code creditLimit} configurado
 * para el cliente. Se mapea a 422 UNPROCESSABLE_ENTITY, igual que
 * {@code InsufficientStockException} en inventory-service.
 */
public class InsufficientCreditException extends RuntimeException {
    public InsufficientCreditException(UUID customerId, BigDecimal requested, BigDecimal available) {
        super("Insufficient credit for customer " + customerId
                + ": requested=" + requested + ", available=" + available);
    }
}
