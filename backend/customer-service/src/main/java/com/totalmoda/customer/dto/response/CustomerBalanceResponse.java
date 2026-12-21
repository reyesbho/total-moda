package com.totalmoda.customer.dto.response;

import java.math.BigDecimal;
import java.util.UUID;

public record CustomerBalanceResponse(
        UUID customerId,
        BigDecimal currentBalance,
        BigDecimal creditLimit,
        BigDecimal availableCredit
) {
}
