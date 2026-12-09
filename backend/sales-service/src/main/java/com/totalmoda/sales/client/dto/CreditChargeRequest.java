package com.totalmoda.sales.client.dto;

import java.math.BigDecimal;
import java.util.UUID;

public record CreditChargeRequest(UUID saleId, BigDecimal amount) {
}
