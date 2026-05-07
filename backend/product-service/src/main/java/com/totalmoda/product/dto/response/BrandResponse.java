package com.totalmoda.product.dto.response;

import com.totalmoda.product.entity.Brand;

import java.time.Instant;

public record BrandResponse(
        Integer id,
        String name,
        Instant createdAt
) {
    public static BrandResponse from(Brand b) {
        return new BrandResponse(b.getId(), b.getName(), b.getCreatedAt());
    }
}
