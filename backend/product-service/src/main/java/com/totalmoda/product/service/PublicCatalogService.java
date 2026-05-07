package com.totalmoda.product.service;

import com.totalmoda.product.config.CacheConfig;
import com.totalmoda.product.dto.response.ProductDetailResponse;
import com.totalmoda.product.dto.response.ProductSummaryResponse;
import com.totalmoda.product.entity.Product;
import com.totalmoda.product.exception.ResourceNotFoundException;
import com.totalmoda.product.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PublicCatalogService {

    private final ProductRepository productRepository;

    @Cacheable(CacheConfig.CATALOG_PRODUCTS)
    @Transactional(readOnly = true)
    public Page<ProductSummaryResponse> search(
            Integer subcategoryId,
            Integer categoryId,
            Integer brandId,
            String search,
            Pageable pageable
    ) {
        String searchPattern = search != null ? "%" + search.toLowerCase() + "%" : null;
        return productRepository
                .findPublicProducts(subcategoryId, categoryId, brandId, searchPattern, pageable)
                .map(ProductSummaryResponse::from);
    }

    @Transactional(readOnly = true)
    public ProductDetailResponse getProduct(UUID id) {
        return ProductDetailResponse.from(
                productRepository.findByIdWithDetails(id)
                        .filter(Product::isActive)
                        .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id))
        );
    }
}
