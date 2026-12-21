package com.totalmoda.customer.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Cargo de una venta a crédito. Lo invoca sales-service (vía Feign) dentro de
 * la misma transacción local de SaleService.complete() — ver el patrón saga
 * documentado en CLAUDE.md.
 */
public class CreditChargeRequest {

    @NotNull
    private UUID saleId;

    @NotNull
    @DecimalMin(value = "0.01")
    private BigDecimal amount;

    public UUID getSaleId() { return saleId; }
    public void setSaleId(UUID saleId) { this.saleId = saleId; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
}
