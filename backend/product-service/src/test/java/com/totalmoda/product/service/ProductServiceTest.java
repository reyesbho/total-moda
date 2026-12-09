package com.totalmoda.product.service;

import com.totalmoda.product.dto.request.ProductRequest;
import com.totalmoda.product.dto.response.ProductDetailResponse;
import com.totalmoda.product.entity.Category;
import com.totalmoda.product.entity.Product;
import com.totalmoda.product.entity.Subcategory;
import com.totalmoda.product.exception.ResourceNotFoundException;
import com.totalmoda.product.repository.ProductRepository;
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
class ProductServiceTest {

    @Mock private ProductRepository productRepository;
    @Mock private SubcategoryService subcategoryService;
    @Mock private BrandService brandService;

    @InjectMocks
    private ProductService productService;

    private Subcategory subcategory;
    private Product savedProduct;

    @BeforeEach
    void setUp() {
        Category category = Category.builder().id(1).name("Ropa de Mujer").build();
        subcategory = Subcategory.builder().id(1).name("Blusas").category(category).active(true).build();

        savedProduct = Product.builder()
                .id(UUID.randomUUID())
                .name("Blusa Floral")
                .description("Descripción")
                .basePrice(new BigDecimal("89.90"))
                .subcategory(subcategory)
                .brand(null)
                .active(true)
                .createdBy(UUID.randomUUID())
                .build();
    }

    @Test
    void create_withoutBrand_savesAndReturnsDetail() {
        ProductRequest request = new ProductRequest();
        request.setSubcategoryId(1);
        request.setName("Blusa Floral");
        request.setDescription("Descripción");
        request.setBasePrice(new BigDecimal("89.90"));

        given(subcategoryService.findOrThrow(1)).willReturn(subcategory);
        given(productRepository.saveAndFlush(any())).willReturn(savedProduct);

        ProductDetailResponse response = productService.create(request, UUID.randomUUID());

        assertThat(response.name()).isEqualTo("Blusa Floral");
        assertThat(response.basePrice()).isEqualByComparingTo("89.90");
        assertThat(response.subcategoryId()).isEqualTo(1);
        assertThat(response.brandId()).isNull();
    }

    @Test
    void getById_notFound_throwsResourceNotFoundException() {
        UUID id = UUID.randomUUID();
        given(productRepository.findByIdWithDetails(id)).willReturn(Optional.empty());

        assertThatThrownBy(() -> productService.getById(id))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void update_found_returnsUpdatedResponse() {
        UUID id = savedProduct.getId();
        ProductRequest request = new ProductRequest();
        request.setSubcategoryId(1);
        request.setName("Blusa Actualizada");
        request.setBasePrice(new BigDecimal("95.00"));

        given(productRepository.findById(id)).willReturn(Optional.of(savedProduct));
        given(subcategoryService.findOrThrow(1)).willReturn(subcategory);
        given(productRepository.saveAndFlush(any())).willAnswer(inv -> inv.getArgument(0));

        ProductDetailResponse response = productService.update(id, request);

        assertThat(response.name()).isEqualTo("Blusa Actualizada");
        assertThat(response.basePrice()).isEqualByComparingTo("95.00");
    }

    @Test
    void delete_existing_callsRepository() {
        UUID id = savedProduct.getId();
        given(productRepository.findById(id)).willReturn(Optional.of(savedProduct));

        productService.delete(id);

        verify(productRepository).deleteById(id);
    }

    @Test
    void delete_notFound_throwsResourceNotFoundException() {
        UUID id = UUID.randomUUID();
        given(productRepository.findById(id)).willReturn(Optional.empty());

        assertThatThrownBy(() -> productService.delete(id))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
