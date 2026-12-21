package com.totalmoda.customer.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * Reversa (total o parcial) del cargo de una venta a crédito, disparada al
 * devolver la venta. Lo invoca sales-service (vía Feign) dentro de
 * SaleService.returnSale() — ver el patrón saga documentado en CLAUDE.md.
 */
public class CreditReversalRequest {

    @NotNull
    private UUID saleId;

    @NotNull
    @Positive
    private BigDecimal amount;

    public UUID getSaleId() { return saleId; }
    public void setSaleId(UUID saleId) { this.saleId = saleId; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
}
