package com.totalmoda.sales.client.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record CreditReversalRequest(UUID saleId, BigDecimal amount) {
}
