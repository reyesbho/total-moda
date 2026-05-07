package com.totalmoda.report.client.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record SaleResponse(
        UUID id,
        UUID cashierId,
        String paymentMethod,
        String status,
        BigDecimal totalAmount,
        List<SaleItemResponse> items,
        Instant completedAt,
        Instant createdAt
) {}
