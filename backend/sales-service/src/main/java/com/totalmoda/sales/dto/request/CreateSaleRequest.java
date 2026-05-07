package com.totalmoda.sales.dto.request;

import com.totalmoda.sales.entity.PaymentMethod;
import jakarta.validation.constraints.NotNull;

public class CreateSaleRequest {

    @NotNull
    private PaymentMethod paymentMethod;

    private String notes;

    public PaymentMethod getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(PaymentMethod paymentMethod) { this.paymentMethod = paymentMethod; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
