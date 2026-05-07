package com.totalmoda.product.service;

import com.totalmoda.product.dto.response.ResolvedPriceResponse;
import com.totalmoda.product.entity.*;
import com.totalmoda.product.repository.DiscountRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DiscountResolutionServiceTest {

    @Mock
    private DiscountRepository discountRepository;
    @Mock
    private VariantService variantService;

    @InjectMocks
    private DiscountResolutionService service;

    private Variant variant;
    private UUID variantId;

    @BeforeEach
    void setUp() {
        variantId = UUID.randomUUID();
        Category category = Category.builder().id(1).name("Ropa de Mujer").build();
        Subcategory subcategory = Subcategory.builder().id(1).name("Blusas").category(category).build();
        Product product = Product.builder()
                .id(UUID.randomUUID())
                .name("Blusa Floral")
                .basePrice(new BigDecimal("100.00"))
                .subcategory(subcategory)
                .build();
        variant = Variant.builder()
                .id(variantId)
                .product(product)
                .sku("SKU-001")
                .size("M")
                .color("Azul")
                .active(true)
                .build();
        when(variantService.findOrThrow(variantId)).thenReturn(variant);
    }

    @Test
    void resolve_noDiscounts_returnsBasePrice() {
        when(discountRepository.findApplicableDiscounts(any(), anyInt(), anyInt(), any()))
                .thenReturn(List.of());

        ResolvedPriceResponse result = service.resolve(variantId);

        assertThat(result.discountedPrice()).isEqualByComparingTo("100.00");
        assertThat(result.discountName()).isNull();
    }

    @Test
    void resolve_percentageDiscount_appliesCorrectly() {
        Discount discount = Discount.builder()
                .name("10% Off")
                .discountType(DiscountType.PERCENTAGE)
                .value(new BigDecimal("10"))
                .active(true)
                .build();
        when(discountRepository.findApplicableDiscounts(any(), anyInt(), anyInt(), any()))
                .thenReturn(List.of(discount));

        ResolvedPriceResponse result = service.resolve(variantId);

        assertThat(result.discountedPrice()).isEqualByComparingTo("90.00");
        assertThat(result.discountName()).isEqualTo("10% Off");
    }

    @Test
    void resolve_fixedDiscount_appliesCorrectly() {
        Discount discount = Discount.builder()
                .name("S/.15 Off")
                .discountType(DiscountType.FIXED)
                .value(new BigDecimal("15"))
                .active(true)
                .build();
        when(discountRepository.findApplicableDiscounts(any(), anyInt(), anyInt(), any()))
                .thenReturn(List.of(discount));

        ResolvedPriceResponse result = service.resolve(variantId);

        assertThat(result.discountedPrice()).isEqualByComparingTo("85.00");
    }

    @Test
    void resolve_fixedDiscountExceedsPrice_returnsZero() {
        Discount discount = Discount.builder()
                .name("S/.200 Off")
                .discountType(DiscountType.FIXED)
                .value(new BigDecimal("200"))
                .active(true)
                .build();
        when(discountRepository.findApplicableDiscounts(any(), anyInt(), anyInt(), any()))
                .thenReturn(List.of(discount));

        ResolvedPriceResponse result = service.resolve(variantId);

        assertThat(result.discountedPrice()).isEqualByComparingTo("0.00");
    }

    @Test
    void resolve_priceOverride_usesOverrideAsBase() {
        variant.setPriceOverride(new BigDecimal("80.00"));
        Discount discount = Discount.builder()
                .name("20% Off")
                .discountType(DiscountType.PERCENTAGE)
                .value(new BigDecimal("20"))
                .active(true)
                .build();
        when(discountRepository.findApplicableDiscounts(any(), anyInt(), anyInt(), any()))
                .thenReturn(List.of(discount));

        ResolvedPriceResponse result = service.resolve(variantId);

        assertThat(result.basePrice()).isEqualByComparingTo("80.00");
        assertThat(result.discountedPrice()).isEqualByComparingTo("64.00");
    }
}
