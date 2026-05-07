package com.totalmoda.product.service;

import com.totalmoda.product.dto.response.ResolvedPriceResponse;
import com.totalmoda.product.dto.response.VariantDetailResponse;
import com.totalmoda.product.entity.Discount;
import com.totalmoda.product.entity.DiscountType;
import com.totalmoda.product.entity.Variant;
import com.totalmoda.product.repository.DiscountRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class DiscountResolutionService {

    private final DiscountRepository discountRepository;
    private final VariantService variantService;

    @Transactional(readOnly = true)
    public ResolvedPriceResponse resolve(UUID variantId) {
        Variant variant = variantService.findOrThrow(variantId);
        BigDecimal basePrice = variant.getEffectivePrice();
        var product = variant.getProduct();
        var subcategory = product.getSubcategory();

        List<Discount> applicable = discountRepository.findApplicableDiscounts(
                product.getId(),
                subcategory.getId(),
                subcategory.getCategory().getId(),
                Instant.now()
        );

        // first entry wins: product > subcategory > category > global (ordered by repository)
        if (applicable.isEmpty()) {
            return new ResolvedPriceResponse(variantId, variant.getSku(), basePrice, basePrice, null, null);
        }

        Discount best = applicable.get(0);
        BigDecimal discounted = applyDiscount(basePrice, best);

        return new ResolvedPriceResponse(
                variantId,
                variant.getSku(),
                basePrice,
                discounted,
                best.getName(),
                best.getDiscountType().name()
        );
    }

    private BigDecimal applyDiscount(BigDecimal price, Discount discount) {
        if (discount.getDiscountType() == DiscountType.PERCENTAGE) {
            BigDecimal factor = BigDecimal.ONE.subtract(
                    discount.getValue().divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP));
            return price.multiply(factor).setScale(2, RoundingMode.HALF_UP);
        } else {
            BigDecimal result = price.subtract(discount.getValue());
            return result.compareTo(BigDecimal.ZERO) < 0 ? BigDecimal.ZERO : result.setScale(2, RoundingMode.HALF_UP);
        }
    }
}
