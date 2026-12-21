package com.totalmoda.customer.dto.response;

import com.totalmoda.customer.entity.Customer;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record CustomerResponse(
        UUID id,
        String fullName,
        String documentId,
        String phone,
        String email,
        boolean active,
        BigDecimal creditLimit,
        BigDecimal currentBalance,
        Instant createdAt,
        Instant updatedAt
) {
    public static CustomerResponse from(Customer c) {
        return new CustomerResponse(
                c.getId(), c.getFullName(), c.getDocumentId(), c.getPhone(), c.getEmail(),
                c.isActive(), c.getCreditLimit(), c.getCurrentBalance(),
                c.getCreatedAt(), c.getUpdatedAt()
        );
    }
}
