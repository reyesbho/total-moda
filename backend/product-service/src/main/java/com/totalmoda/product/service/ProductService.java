package com.totalmoda.product.service;

import com.totalmoda.product.config.CacheConfig;
import com.totalmoda.product.dto.request.ProductRequest;
import com.totalmoda.product.dto.response.ProductDetailResponse;
import com.totalmoda.product.dto.response.ProductSummaryResponse;
import com.totalmoda.product.entity.Product;
import com.totalmoda.product.exception.ResourceNotFoundException;
import com.totalmoda.product.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final SubcategoryService subcategoryService;
    private final BrandService brandService;

    @Transactional(readOnly = true)
    public Page<ProductSummaryResponse> listAll(Pageable pageable) {
        return productRepository.findAllWithAssociations(pageable).map(ProductSummaryResponse::from);
    }

    @Transactional(readOnly = true)
    public ProductDetailResponse getById(UUID id) {
        return ProductDetailResponse.from(findWithDetailsOrThrow(id));
    }

    @Transactional
    @CacheEvict(value = {CacheConfig.CATALOG_PRODUCTS, CacheConfig.CATALOG_FILTERS}, allEntries = true)
    public ProductDetailResponse create(ProductRequest request, UUID createdBy) {
        var subcategory = subcategoryService.findOrThrow(request.getSubcategoryId());
        var brand = request.getBrandId() != null ? brandService.findOrThrow(request.getBrandId()) : null;
        Product product = Product.builder()
                .subcategory(subcategory)
                .brand(brand)
                .name(request.getName())
                .description(request.getDescription())
                .basePrice(request.getBasePrice())
                .active(request.isActive())
                .createdBy(createdBy)
                .build();
        // saveAndFlush: @CreationTimestamp/@UpdateTimestamp only populate the
        // in-memory entity when Hibernate executes the INSERT, which a plain
        // save() defers until commit — without the flush, createdAt/updatedAt
        // would be null in this response.
        return ProductDetailResponse.from(productRepository.saveAndFlush(product));
    }

    @Transactional
    @CacheEvict(value = {CacheConfig.CATALOG_PRODUCTS, CacheConfig.CATALOG_FILTERS}, allEntries = true)
    public ProductDetailResponse update(UUID id, ProductRequest request) {
        Product product = findOrThrow(id);
        var subcategory = subcategoryService.findOrThrow(request.getSubcategoryId());
        var brand = request.getBrandId() != null ? brandService.findOrThrow(request.getBrandId()) : null;
        product.setSubcategory(subcategory);
        product.setBrand(brand);
        product.setName(request.getName());
        product.setDescription(request.getDescription());
        product.setBasePrice(request.getBasePrice());
        product.setActive(request.isActive());
        return ProductDetailResponse.from(productRepository.saveAndFlush(product));
    }

    @Transactional
    @CacheEvict(value = {CacheConfig.CATALOG_PRODUCTS, CacheConfig.CATALOG_FILTERS}, allEntries = true)
    public void delete(UUID id) {
        findOrThrow(id);
        productRepository.deleteById(id);
    }

    Product findOrThrow(UUID id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
    }

    Product findWithDetailsOrThrow(UUID id) {
        return productRepository.findByIdWithDetails(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
    }
}
