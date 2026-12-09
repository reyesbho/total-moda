package com.totalmoda.product.dto.response;

import com.totalmoda.product.entity.Discount;
import com.totalmoda.product.entity.Product;
import com.totalmoda.product.entity.ProductImage;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

public record ProductSummaryResponse(
        UUID id,
        String name,
        BigDecimal basePrice,
        /** Precio base con el descuento vigente aplicado (igual a basePrice si no hay descuento). */
        BigDecimal finalPrice,
        /** Descuento aplicado, o null. */
        AppliedDiscountResponse discount,
        Integer subcategoryId,
        String subcategoryName,
        Integer brandId,
        String brandName,
        boolean active,
        Instant createdAt,
        String primaryImageUrl,
        List<ProductDetailResponse.ImageResponse> images
) {
    public static ProductSummaryResponse from(Product p) {
        return from(p, null);
    }

    public static ProductSummaryResponse from(Product p, Discount discount) {
        List<ProductImage> sorted = p.getImages().stream()
                .sorted(Comparator.comparingInt(ProductImage::getDisplayOrder))
                .toList();

        String primaryUrl = sorted.stream()
                .filter(ProductImage::isPrimary)
                .findFirst()
                .or(() -> sorted.stream().findFirst())
                .map(ProductImage::getImageUrl)
                .orElse(null);

        List<ProductDetailResponse.ImageResponse> imageResponses = sorted.stream()
                .map(ProductDetailResponse.ImageResponse::from)
                .toList();

        return new ProductSummaryResponse(
                p.getId(),
                p.getName(),
                p.getBasePrice(),
                discount != null
                        ? discount.applyTo(p.getBasePrice())
                        : p.getBasePrice(),
                AppliedDiscountResponse.from(discount),
                p.getSubcategory().getId(),
                p.getSubcategory().getName(),
                p.getBrand() != null ? p.getBrand().getId() : null,
                p.getBrand() != null ? p.getBrand().getName() : null,
                p.isActive(),
                p.getCreatedAt(),
                primaryUrl,
                imageResponses
        );
    }
}
