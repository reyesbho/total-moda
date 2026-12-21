package com.totalmoda.sales.dto.request;

import com.totalmoda.sales.entity.PaymentMethod;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public class CreateSaleRequest {

    @NotNull
    private PaymentMethod paymentMethod;

    private String notes;

    // Opcional — identifica al cliente cuando la venta puede terminar siendo
    // (parcial o totalmente) a credito ("fiado"). El monto a credito se fija
    // en /complete, una vez que se conoce el total de la venta.
    private UUID customerId;

    public PaymentMethod getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(PaymentMethod paymentMethod) { this.paymentMethod = paymentMethod; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public UUID getCustomerId() { return customerId; }
    public void setCustomerId(UUID customerId) { this.customerId = customerId; }
}
