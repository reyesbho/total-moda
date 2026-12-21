package com.totalmoda.sales.dto.request;

import jakarta.validation.constraints.DecimalMin;

import java.math.BigDecimal;

/**
 * Cuerpo opcional de POST /{id}/complete. El monto a credito se decide al
 * cerrar la venta (no al crearla) porque recien ahi se conoce el total.
 * Si creditAmount es null o cero, la venta se completa sin credito (igual
 * que hoy). Requiere que la venta tenga customerId (fijado en /sales al
 * crear el DRAFT) si creditAmount > 0.
 */
public class CompleteSaleRequest {

    @DecimalMin(value = "0.0", message = "creditAmount must not be negative")
    private BigDecimal creditAmount;

    public BigDecimal getCreditAmount() { return creditAmount; }
    public void setCreditAmount(BigDecimal creditAmount) { this.creditAmount = creditAmount; }
}
