package com.totalmoda.product.dto.response;

import com.totalmoda.product.entity.Discount;
import com.totalmoda.product.entity.DiscountType;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record DiscountResponse(
        Integer id,
        String name,
        DiscountType discountType,
        BigDecimal value,
        UUID productId,
        Integer subcategoryId,
        Integer categoryId,
        Instant startsAt,
        Instant endsAt,
        boolean active
) {
    public static DiscountResponse from(Discount d) {
        return new DiscountResponse(
                d.getId(),
                d.getName(),
                d.getDiscountType(),
                d.getValue(),
                d.getProduct() != null ? d.getProduct().getId() : null,
                d.getSubcategory() != null ? d.getSubcategory().getId() : null,
                d.getCategory() != null ? d.getCategory().getId() : null,
                d.getStartsAt(),
                d.getEndsAt(),
                d.isActive()
        );
    }
}
