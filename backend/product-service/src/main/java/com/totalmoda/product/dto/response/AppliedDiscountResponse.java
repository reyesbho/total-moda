package com.totalmoda.product.dto.response;

import com.totalmoda.product.entity.Discount;

import java.math.BigDecimal;

/** Descuento vigente aplicado a un producto en el catálogo público. */
public record AppliedDiscountResponse(
        String name,
        String type,
        BigDecimal value
) {
    public static AppliedDiscountResponse from(Discount d) {
        return d == null ? null : new AppliedDiscountResponse(d.getName(), d.getDiscountType().name(), d.getValue());
    }
}
