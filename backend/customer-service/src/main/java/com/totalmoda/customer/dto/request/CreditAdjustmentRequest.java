package com.totalmoda.customer.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

/**
 * Ajuste manual del saldo (ADMIN-only). El monto puede ser positivo (aumenta
 * la deuda) o negativo (la condona/reduce) — a diferencia de CHARGE/PAYMENT,
 * que siempre usan montos positivos con signo implícito por su tipo.
 */
public class CreditAdjustmentRequest {

    @NotNull
    private BigDecimal amount;

    @NotBlank
    private String referenceNote;

    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public String getReferenceNote() { return referenceNote; }
    public void setReferenceNote(String referenceNote) { this.referenceNote = referenceNote; }
}
