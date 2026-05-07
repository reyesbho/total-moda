package com.totalmoda.product.service;

import com.totalmoda.product.dto.request.VariantRequest;
import com.totalmoda.product.dto.response.VariantDetailResponse;
import com.totalmoda.product.entity.Category;
import com.totalmoda.product.entity.Product;
import com.totalmoda.product.entity.Subcategory;
import com.totalmoda.product.entity.Variant;
import com.totalmoda.product.exception.ConflictException;
import com.totalmoda.product.exception.ResourceNotFoundException;
import com.totalmoda.product.repository.VariantRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class VariantServiceTest {

    @Mock private VariantRepository variantRepository;
    @Mock private ProductService productService;

    @InjectMocks
    private VariantService variantService;

    private Product product;

    @BeforeEach
    void setUp() {
        Category category = Category.builder().id(1).name("Ropa de Mujer").build();
        Subcategory subcategory = Subcategory.builder().id(1).name("Blusas").category(category).build();
        product = Product.builder()
                .id(UUID.randomUUID())
                .name("Blusa Floral")
                .basePrice(new BigDecimal("100.00"))
                .subcategory(subcategory)
                .active(true)
                .createdBy(UUID.randomUUID())
                .build();
    }

    @Test
    void create_success_returnsVariantResponse() {
        VariantRequest request = new VariantRequest();
        request.setSize("M");
        request.setColor("Azul");
        request.setSku("SKU-001");

        given(productService.findOrThrow(product.getId())).willReturn(product);
        given(variantRepository.existsBySku("SKU-001")).willReturn(false);
        given(variantRepository.save(any())).willAnswer(inv -> {
            Variant v = inv.getArgument(0);
            return Variant.builder().id(UUID.randomUUID()).product(product)
                    .size(v.getSize()).color(v.getColor()).sku(v.getSku())
                    .active(true).build();
        });

        VariantDetailResponse response = variantService.create(product.getId(), request);

        assertThat(response.sku()).isEqualTo("SKU-001");
        assertThat(response.size()).isEqualTo("M");
        assertThat(response.color()).isEqualTo("Azul");
        assertThat(response.productId()).isEqualTo(product.getId());
    }

    @Test
    void create_duplicateSku_throwsConflict() {
        VariantRequest request = new VariantRequest();
        request.setSku("EXISTING-SKU");
        request.setSize("S");
        request.setColor("Rojo");

        given(productService.findOrThrow(product.getId())).willReturn(product);
        given(variantRepository.existsBySku("EXISTING-SKU")).willReturn(true);

        assertThatThrownBy(() -> variantService.create(product.getId(), request))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void update_changingSku_conflictThrows() {
        UUID variantId = UUID.randomUUID();
        Variant existing = Variant.builder().id(variantId).product(product)
                .size("M").color("Azul").sku("OLD-SKU").active(true).build();
        VariantRequest request = new VariantRequest();
        request.setSku("TAKEN-SKU");
        request.setSize("M");
        request.setColor("Azul");

        given(variantRepository.findById(variantId)).willReturn(Optional.of(existing));
        given(variantRepository.existsBySku("TAKEN-SKU")).willReturn(true);

        assertThatThrownBy(() -> variantService.update(variantId, request))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void update_sameSku_doesNotCheckForConflict() {
        UUID variantId = UUID.randomUUID();
        Variant existing = Variant.builder().id(variantId).product(product)
                .size("M").color("Azul").sku("MY-SKU").active(true).build();
        VariantRequest request = new VariantRequest();
        request.setSku("MY-SKU");
        request.setSize("L");
        request.setColor("Verde");

        given(variantRepository.findById(variantId)).willReturn(Optional.of(existing));
        given(variantRepository.save(any())).willAnswer(inv -> inv.getArgument(0));

        VariantDetailResponse response = variantService.update(variantId, request);

        assertThat(response.size()).isEqualTo("L");
        assertThat(response.color()).isEqualTo("Verde");
    }

    @Test
    void getBySku_notFound_throwsResourceNotFoundException() {
        given(variantRepository.findBySku("NO-SKU")).willReturn(Optional.empty());

        assertThatThrownBy(() -> variantService.getBySku("NO-SKU"))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void delete_existing_callsRepository() {
        UUID variantId = UUID.randomUUID();
        Variant existing = Variant.builder().id(variantId).product(product)
                .sku("SKU-DEL").size("S").color("Negro").build();
        given(variantRepository.findById(variantId)).willReturn(Optional.of(existing));

        variantService.delete(variantId);

        verify(variantRepository).deleteById(variantId);
    }

    @Test
    void create_withPriceOverride_usesOverrideForEffectivePrice() {
        VariantRequest request = new VariantRequest();
        request.setSize("XL");
        request.setColor("Blanco");
        request.setSku("SKU-OVERRIDE");
        request.setPriceOverride(new BigDecimal("75.00"));

        given(productService.findOrThrow(product.getId())).willReturn(product);
        given(variantRepository.existsBySku("SKU-OVERRIDE")).willReturn(false);
        given(variantRepository.save(any())).willAnswer(inv -> {
            Variant v = inv.getArgument(0);
            return Variant.builder().id(UUID.randomUUID()).product(product)
                    .size(v.getSize()).color(v.getColor()).sku(v.getSku())
                    .priceOverride(v.getPriceOverride()).active(true).build();
        });

        VariantDetailResponse response = variantService.create(product.getId(), request);

        assertThat(response.effectivePrice()).isEqualByComparingTo("75.00");
    }
}
