package com.totalmoda.customer.dto.response;

import com.totalmoda.customer.entity.CreditMovementType;
import com.totalmoda.customer.entity.CustomerCreditMovement;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record CreditMovementResponse(
        UUID id,
        UUID customerId,
        CreditMovementType movementType,
        BigDecimal amount,
        UUID saleId,
        String referenceNote,
        UUID createdBy,
        Instant createdAt
) {
    public static CreditMovementResponse from(CustomerCreditMovement m) {
        return new CreditMovementResponse(
                m.getId(), m.getCustomerId(), m.getMovementType(), m.getAmount(),
                m.getSaleId(), m.getReferenceNote(), m.getCreatedBy(), m.getCreatedAt()
        );
    }
}
