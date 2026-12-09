package com.totalmoda.product.service;

import com.totalmoda.product.config.CacheConfig;
import com.totalmoda.product.dto.response.ProductDetailResponse;
import com.totalmoda.product.dto.response.ProductSummaryResponse;
import com.totalmoda.product.entity.Discount;
import com.totalmoda.product.entity.Product;
import com.totalmoda.product.exception.ResourceNotFoundException;
import com.totalmoda.product.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PublicCatalogService {

    private final ProductRepository productRepository;
    private final DiscountResolutionService discountResolutionService;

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
        List<Discount> activeDiscounts = discountResolutionService.findActiveDiscounts();
        return productRepository
                .findPublicProducts(subcategoryId, categoryId, brandId, searchPattern, pageable)
                .map(p -> ProductSummaryResponse.from(p, bestDiscount(activeDiscounts, p)));
    }

    @Transactional(readOnly = true)
    public ProductDetailResponse getProduct(UUID id) {
        Product product = productRepository.findByIdWithDetails(id)
                .filter(Product::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
        return ProductDetailResponse.from(
                product, bestDiscount(discountResolutionService.findActiveDiscounts(), product));
    }

    private static Discount bestDiscount(List<Discount> activeDiscounts, Product p) {
        var subcategory = p.getSubcategory();
        return DiscountResolutionService.bestFor(
                activeDiscounts, p.getId(), subcategory.getId(), subcategory.getCategory().getId()
        ).orElse(null);
    }
}
