package com.totalmoda.product.service;

import com.totalmoda.product.dto.response.ResolvedPriceResponse;
import com.totalmoda.product.dto.response.VariantDetailResponse;
import com.totalmoda.product.entity.Discount;
import com.totalmoda.product.entity.Variant;
import com.totalmoda.product.repository.DiscountRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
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
        BigDecimal discounted = best.applyTo(basePrice);

        return new ResolvedPriceResponse(
                variantId,
                variant.getSku(),
                basePrice,
                discounted,
                best.getName(),
                best.getDiscountType().name()
        );
    }

    /** Descuentos vigentes ahora mismo (una sola consulta para resolver muchos productos). */
    @Transactional(readOnly = true)
    public List<Discount> findActiveDiscounts() {
        return discountRepository.findActiveAt(Instant.now());
    }

    /**
     * Elige el descuento aplicable de mayor prioridad para un producto:
     * producto > subcategoría > categoría > global (misma regla que {@link DiscountRepository#findApplicableDiscounts}).
     */
    public static Optional<Discount> bestFor(List<Discount> activeDiscounts,
                                             UUID productId, Integer subcategoryId, Integer categoryId) {
        return activeDiscounts.stream()
                .filter(d -> priority(d, productId, subcategoryId, categoryId) > 0)
                .min(Comparator.comparingInt(d -> priority(d, productId, subcategoryId, categoryId)));
    }

    /** 1 = producto, 2 = subcategoría, 3 = categoría, 4 = global, 0 = no aplica. */
    private static int priority(Discount d, UUID productId, Integer subcategoryId, Integer categoryId) {
        if (d.getProduct() != null) return d.getProduct().getId().equals(productId) ? 1 : 0;
        if (d.getSubcategory() != null) return d.getSubcategory().getId().equals(subcategoryId) ? 2 : 0;
        if (d.getCategory() != null) return d.getCategory().getId().equals(categoryId) ? 3 : 0;
        return 4;
    }
}
