package com.totalmoda.customer.entity;

public enum CreditMovementType {
    CHARGE,
    PAYMENT,
    ADJUSTMENT,
    // Reversa parcial/total de un CHARGE cuando se devuelve una venta a
    // crédito. Ver CustomerCreditService.reverse().
    REVERSAL
}
