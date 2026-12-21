package com.totalmoda.product.service;

import com.totalmoda.product.dto.request.PublicProductFilter;
import com.totalmoda.product.dto.response.ProductDetailResponse;
import com.totalmoda.product.dto.response.ProductSummaryResponse;
import com.totalmoda.product.entity.Category;
import com.totalmoda.product.entity.Discount;
import com.totalmoda.product.entity.DiscountType;
import com.totalmoda.product.entity.Product;
import com.totalmoda.product.entity.Subcategory;
import com.totalmoda.product.entity.Variant;
import com.totalmoda.product.exception.ResourceNotFoundException;
import com.totalmoda.product.repository.ProductRepository;
import com.totalmoda.product.repository.SubcategoryRepository;
import com.totalmoda.product.repository.VariantRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class PublicCatalogServiceTest {

    @Mock private ProductRepository productRepository;
    @Mock private DiscountResolutionService discountResolutionService;
    @Mock private VariantRepository variantRepository;
    @Mock private SubcategoryRepository subcategoryRepository;

    @InjectMocks
    private PublicCatalogService publicCatalogService;

    private Category category;
    private Subcategory subcategory;
    private Product product;

    @BeforeEach
    void setUp() {
        category = Category.builder().id(1).name("Ropa de Mujer").build();
        subcategory = Subcategory.builder().id(10).name("Blusas").category(category).active(true).build();
        product = Product.builder()
                .id(UUID.randomUUID())
                .name("Blusa Floral")
                .basePrice(new BigDecimal("400.00"))
                .subcategory(subcategory)
                .active(true)
                .createdBy(UUID.randomUUID())
                .build();
    }

    private static Discount percentage(String name, String value) {
        return Discount.builder().name(name).discountType(DiscountType.PERCENTAGE)
                .value(new BigDecimal(value)).active(true).build();
    }

    @Nested
    class Search {

        @Test
        void appliesActiveDiscountToFinalPrice_andLoadsDiscountsOnce() {
            Product other = Product.builder().id(UUID.randomUUID()).name("Otra").basePrice(new BigDecimal("100.00"))
                    .subcategory(subcategory).active(true).createdBy(UUID.randomUUID()).build();
            Pageable pageable = PageRequest.of(0, 20);
            given(productRepository.findPublicProducts(isNull(), isNull(), isNull(), isNull(), isNull(), isNull(),
                    anyBoolean(), anyBoolean(), anyCollection(), anyBoolean(), anyCollection(), any()))
                    .willReturn(new PageImpl<>(List.of(product, other), pageable, 2));
            Discount categorySale = percentage("Temporada", "25");
            categorySale.setCategory(category);
            given(discountResolutionService.findActiveDiscounts()).willReturn(List.of(categorySale));

            Page<ProductSummaryResponse> page = publicCatalogService.search(PublicProductFilter.empty(), pageable);

            ProductSummaryResponse first = page.getContent().get(0);
            assertThat(first.basePrice()).isEqualByComparingTo("400.00");
            assertThat(first.finalPrice()).isEqualByComparingTo("300.00");
            assertThat(first.discount().name()).isEqualTo("Temporada");
            assertThat(first.discount().type()).isEqualTo("PERCENTAGE");
            assertThat(page.getContent().get(1).finalPrice()).isEqualByComparingTo("75.00");
            verify(discountResolutionService, times(1)).findActiveDiscounts();
        }

        @Test
        void escapesLikeWildcards_andPassesVariantFlags() {
            Pageable pageable = PageRequest.of(0, 20);
            given(discountResolutionService.findActiveDiscounts()).willReturn(List.of());
            given(productRepository.findPublicProducts(any(), any(), any(), any(), any(), any(),
                    anyBoolean(), anyBoolean(), anyCollection(), anyBoolean(), anyCollection(), any()))
                    .willReturn(Page.empty());

            publicCatalogService.search(new PublicProductFilter(null, null, null, " 50%_Off ",
                    List.of("M"), null, null, null), pageable);

            verify(productRepository).findPublicProducts(isNull(), isNull(), isNull(), eq("%50\\%\\_off%"),
                    isNull(), isNull(), eq(true), eq(true), eq(List.of("M")), eq(false), eq(List.of("")), eq(pageable));
        }

        @Test
        void withoutDiscount_finalPriceEqualsBasePrice() {
            Pageable pageable = PageRequest.of(0, 20);
            given(productRepository.findPublicProducts(isNull(), isNull(), isNull(), isNull(), isNull(), isNull(),
                    anyBoolean(), anyBoolean(), anyCollection(), anyBoolean(), anyCollection(), any()))
                    .willReturn(new PageImpl<>(List.of(product), pageable, 1));
            given(discountResolutionService.findActiveDiscounts()).willReturn(List.of());

            ProductSummaryResponse result = publicCatalogService.search(PublicProductFilter.empty(), pageable)
                    .getContent().get(0);

            assertThat(result.finalPrice()).isEqualByComparingTo(result.basePrice());
            assertThat(result.discount()).isNull();
        }
    }

    @Nested
    class GetProduct {

        @Test
        void appliesDiscountOnTopOfVariantPriceOverride() {
            Variant regular = Variant.builder().id(UUID.randomUUID()).size("M").color("Rojo").sku("B-M-R")
                    .product(product).active(true).build();
            Variant premium = Variant.builder().id(UUID.randomUUID()).size("XL").color("Rojo").sku("B-XL-R")
                    .priceOverride(new BigDecimal("500.00")).product(product).active(true).build();
            product.getVariants().addAll(List.of(regular, premium));
            given(productRepository.findByIdWithDetails(product.getId())).willReturn(Optional.of(product));
            Discount fixed = Discount.builder().name("Liquidación").discountType(DiscountType.FIXED)
                    .value(new BigDecimal("50.00")).active(true).product(product).build();
            given(discountResolutionService.findActiveDiscounts()).willReturn(List.of(fixed));

            ProductDetailResponse detail = publicCatalogService.getProduct(product.getId());

            assertThat(detail.discount().name()).isEqualTo("Liquidación");
            assertThat(detail.finalPrice()).isEqualByComparingTo("350.00");
            assertThat(detail.variants()).extracting(ProductDetailResponse.VariantResponse::finalPrice)
                    .usingComparatorForType(BigDecimal::compareTo, BigDecimal.class)
                    .containsExactly(new BigDecimal("350.00"), new BigDecimal("450.00"));
        }

        @Test
        void inactiveProduct_throwsNotFound() {
            product.setActive(false);
            given(productRepository.findByIdWithDetails(product.getId())).willReturn(Optional.of(product));

            assertThatThrownBy(() -> publicCatalogService.getProduct(product.getId()))
                    .isInstanceOf(ResourceNotFoundException.class);
        }
    }

    @Nested
    class DiscountPriority {

        @Test
        void productBeatsSubcategoryBeatsCategoryBeatsGlobal() {
            Discount global = percentage("Global", "5");
            Discount byCategory = percentage("Categoría", "10");
            byCategory.setCategory(category);
            Discount bySubcategory = percentage("Subcategoría", "15");
            bySubcategory.setSubcategory(subcategory);
            Discount byProduct = percentage("Producto", "20");
            byProduct.setProduct(product);

            assertThat(best(List.of(global, byCategory, bySubcategory, byProduct))).contains(byProduct);
            assertThat(best(List.of(global, byCategory, bySubcategory))).contains(bySubcategory);
            assertThat(best(List.of(global, byCategory))).contains(byCategory);
            assertThat(best(List.of(global))).contains(global);
        }

        @Test
        void ignoresDiscountsForOtherProductsOrCategories() {
            Product otherProduct = Product.builder().id(UUID.randomUUID()).build();
            Discount forOtherProduct = percentage("Otro producto", "50");
            forOtherProduct.setProduct(otherProduct);
            Discount forOtherCategory = percentage("Otra categoría", "50");
            forOtherCategory.setCategory(Category.builder().id(99).build());

            assertThat(best(List.of(forOtherProduct, forOtherCategory))).isEmpty();
        }

        private Optional<Discount> best(List<Discount> discounts) {
            return DiscountResolutionService.bestFor(discounts, product.getId(), subcategory.getId(), category.getId());
        }
    }

    @Nested
    class DiscountMath {

        @Test
        void fixedDiscountNeverGoesBelowZero() {
            Discount fixed = Discount.builder().discountType(DiscountType.FIXED).value(new BigDecimal("999")).build();
            assertThat(fixed.applyTo(new BigDecimal("100.00"))).isEqualByComparingTo("0");
        }

        @Test
        void percentageRoundsToTwoDecimals() {
            Discount pct = Discount.builder().discountType(DiscountType.PERCENTAGE).value(new BigDecimal("33")).build();
            assertThat(pct.applyTo(new BigDecimal("99.99"))).isEqualByComparingTo("66.99");
        }
    }
}
