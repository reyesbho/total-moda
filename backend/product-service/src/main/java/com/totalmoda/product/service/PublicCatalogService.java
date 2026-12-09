package com.totalmoda.product.service;

import com.totalmoda.product.config.CacheConfig;
import com.totalmoda.product.dto.request.PublicProductFilter;
import com.totalmoda.product.dto.response.CatalogFiltersResponse;
import com.totalmoda.product.dto.response.ProductDetailResponse;
import com.totalmoda.product.dto.response.ProductSummaryResponse;
import com.totalmoda.product.entity.Discount;
import com.totalmoda.product.entity.Product;
import com.totalmoda.product.exception.ResourceNotFoundException;
import com.totalmoda.product.repository.ProductRepository;
import com.totalmoda.product.repository.SubcategoryRepository;
import com.totalmoda.product.repository.VariantRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PublicCatalogService {

    private final ProductRepository productRepository;
    private final DiscountResolutionService discountResolutionService;
    private final VariantRepository variantRepository;
    private final SubcategoryRepository subcategoryRepository;

    @Cacheable(CacheConfig.CATALOG_PRODUCTS)
    @Transactional(readOnly = true)
    public Page<ProductSummaryResponse> search(PublicProductFilter filter, Pageable pageable) {
        String searchPattern = filter.search() != null
                ? "%" + escapeLike(filter.search().toLowerCase(Locale.ROOT)) + "%"
                : null;
        boolean filterSizes = !filter.sizes().isEmpty();
        boolean filterColors = !filter.colors().isEmpty();
        // JPQL no admite listas vacías en IN: se pasa un valor dummy y el flag correspondiente en false
        List<String> sizes = filterSizes ? filter.sizes() : List.of("");
        List<String> colors = filterColors ? filter.colors() : List.of("");

        List<Discount> activeDiscounts = discountResolutionService.findActiveDiscounts();
        return productRepository
                .findPublicProducts(
                        filter.subcategoryId(), filter.categoryId(), filter.brandId(), searchPattern,
                        filter.minPrice(), filter.maxPrice(),
                        filterSizes || filterColors, filterSizes, sizes, filterColors, colors,
                        pageable)
                .map(p -> ProductSummaryResponse.from(p, bestDiscount(activeDiscounts, p)));
    }

    @Cacheable(CacheConfig.CATALOG_FILTERS)
    @Transactional(readOnly = true)
    public CatalogFiltersResponse filters() {
        List<String> sizes = variantRepository.findDistinctPublicSizes().stream()
                .sorted(SizeOrder.COMPARATOR)
                .toList();
        Object[] range = productRepository.findActivePriceRange().stream().findFirst().orElse(new Object[2]);
        List<CatalogFiltersResponse.SubcategoryOption> subcategories = subcategoryRepository
                .findPublicWithActiveProducts().stream()
                .map(sc -> new CatalogFiltersResponse.SubcategoryOption(sc.getId(), sc.getName(), sc.getCategory().getId()))
                .toList();
        return new CatalogFiltersResponse(
                sizes,
                variantRepository.findDistinctPublicColors(),
                (BigDecimal) range[0],
                (BigDecimal) range[1],
                subcategories
        );
    }

    /** Escapa comodines de LIKE para que "%" o "_" en la búsqueda se traten como texto. */
    private static String escapeLike(String value) {
        return value.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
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
