package com.totalmoda.product.dto.response;

import com.totalmoda.product.entity.Product;
import com.totalmoda.product.entity.ProductImage;
import com.totalmoda.product.entity.Variant;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record ProductDetailResponse(
        UUID id,
        String name,
        String description,
        BigDecimal basePrice,
        Integer subcategoryId,
        String subcategoryName,
        Integer categoryId,
        String categoryName,
        Integer brandId,
        String brandName,
        boolean active,
        List<VariantResponse> variants,
        List<ImageResponse> images,
        Instant createdAt,
        Instant updatedAt
) {
    public record VariantResponse(
            UUID id,
            String size,
            String color,
            String sku,
            BigDecimal priceOverride,
            BigDecimal effectivePrice,
            boolean active
    ) {
        public static VariantResponse from(Variant v) {
            return new VariantResponse(
                    v.getId(), v.getSize(), v.getColor(), v.getSku(),
                    v.getPriceOverride(), v.getEffectivePrice(), v.isActive()
            );
        }
    }

    public record ImageResponse(UUID id, String imageUrl, int displayOrder, boolean primary) {
        public static ImageResponse from(ProductImage i) {
            return new ImageResponse(i.getId(), i.getImageUrl(), i.getDisplayOrder(), i.isPrimary());
        }
    }

    public static ProductDetailResponse from(Product p) {
        return new ProductDetailResponse(
                p.getId(),
                p.getName(),
                p.getDescription(),
                p.getBasePrice(),
                p.getSubcategory().getId(),
                p.getSubcategory().getName(),
                p.getSubcategory().getCategory().getId(),
                p.getSubcategory().getCategory().getName(),
                p.getBrand() != null ? p.getBrand().getId() : null,
                p.getBrand() != null ? p.getBrand().getName() : null,
                p.isActive(),
                p.getVariants().stream().map(VariantResponse::from).toList(),
                p.getImages().stream().map(ImageResponse::from).toList(),
                p.getCreatedAt(),
                p.getUpdatedAt()
        );
    }
}
