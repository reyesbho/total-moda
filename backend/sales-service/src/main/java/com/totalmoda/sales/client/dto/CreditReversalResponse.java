package com.totalmoda.sales.client.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record CreditReversalResponse(
        UUID customerId,
        UUID saleId,
        BigDecimal reversedAmount,
        BigDecimal refundAmount,
        BigDecimal newBalance,
        UUID movementId
) {
}
