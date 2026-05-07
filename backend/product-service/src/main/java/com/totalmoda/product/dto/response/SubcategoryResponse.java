package com.totalmoda.product.dto.response;

import com.totalmoda.product.entity.Subcategory;

import java.time.Instant;

public record SubcategoryResponse(
        Integer id,
        Integer categoryId,
        String categoryName,
        String name,
        String description,
        boolean active,
        Instant createdAt
) {
    public static SubcategoryResponse from(Subcategory s) {
        return new SubcategoryResponse(
                s.getId(),
                s.getCategory().getId(),
                s.getCategory().getName(),
                s.getName(),
                s.getDescription(),
                s.isActive(),
                s.getCreatedAt()
        );
    }
}
