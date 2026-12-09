package com.totalmoda.sales.dto.response;

import com.totalmoda.sales.entity.PaymentMethod;
import com.totalmoda.sales.entity.Sale;
import com.totalmoda.sales.entity.SaleItem;
import com.totalmoda.sales.entity.SaleStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record SaleResponse(
        UUID id,
        UUID cashierId,
        PaymentMethod paymentMethod,
        SaleStatus status,
        BigDecimal totalAmount,
        UUID customerId,
        BigDecimal creditAmount,
        BigDecimal refundAmount,
        String notes,
        List<SaleItemResponse> items,
        Instant completedAt,
        Instant createdAt
) {
    public static SaleResponse from(Sale sale) {
        BigDecimal total = sale.getTotalAmount() != null
                ? sale.getTotalAmount()
                : sale.getItems().stream()
                        .map(SaleItem::getSubtotal)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new SaleResponse(
                sale.getId(),
                sale.getCashierId(),
                sale.getPaymentMethod(),
                sale.getStatus(),
                total,
                sale.getCustomerId(),
                sale.getCreditAmount(),
                sale.getRefundAmount(),
                sale.getNotes(),
                sale.getItems().stream().map(SaleItemResponse::from).toList(),
                sale.getCompletedAt(),
                sale.getCreatedAt()
        );
    }
}
