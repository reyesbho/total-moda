package com.totalmoda.product.dto.response;

import com.totalmoda.product.entity.Discount;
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
        /** basePrice con el descuento vigente aplicado (igual a basePrice si no hay descuento). */
        BigDecimal finalPrice,
        Integer subcategoryId,
        String subcategoryName,
        Integer categoryId,
        String categoryName,
        Integer brandId,
        String brandName,
        boolean active,
        /** Descuento vigente aplicado a todas las variantes, o null. */
        AppliedDiscountResponse discount,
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
            /** effectivePrice con el descuento vigente aplicado. */
            BigDecimal finalPrice,
            boolean active
    ) {
        public static VariantResponse from(Variant v, Discount discount) {
            BigDecimal effective = v.getEffectivePrice();
            return new VariantResponse(
                    v.getId(), v.getSize(), v.getColor(), v.getSku(),
                    v.getPriceOverride(), effective,
                    discount != null ? discount.applyTo(effective) : effective,
                    v.isActive()
            );
        }
    }

    public record ImageResponse(UUID id, String imageUrl, int displayOrder, boolean primary) {
        public static ImageResponse from(ProductImage i) {
            return new ImageResponse(i.getId(), i.getImageUrl(), i.getDisplayOrder(), i.isPrimary());
        }
    }

    public static ProductDetailResponse from(Product p) {
        return from(p, null);
    }

    public static ProductDetailResponse from(Product p, Discount discount) {
        return new ProductDetailResponse(
                p.getId(),
                p.getName(),
                p.getDescription(),
                p.getBasePrice(),
                discount != null ? discount.applyTo(p.getBasePrice()) : p.getBasePrice(),
                p.getSubcategory().getId(),
                p.getSubcategory().getName(),
                p.getSubcategory().getCategory().getId(),
                p.getSubcategory().getCategory().getName(),
                p.getBrand() != null ? p.getBrand().getId() : null,
                p.getBrand() != null ? p.getBrand().getName() : null,
                p.isActive(),
                AppliedDiscountResponse.from(discount),
                p.getVariants().stream().map(v -> VariantResponse.from(v, discount)).toList(),
                p.getImages().stream().map(ImageResponse::from).toList(),
                p.getCreatedAt(),
                p.getUpdatedAt()
        );
    }
}
