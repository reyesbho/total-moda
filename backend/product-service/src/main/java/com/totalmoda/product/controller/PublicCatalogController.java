package com.totalmoda.product.controller;

import com.totalmoda.product.dto.request.PublicProductFilter;
import com.totalmoda.product.dto.response.CatalogFiltersResponse;
import com.totalmoda.product.dto.response.ProductDetailResponse;
import com.totalmoda.product.dto.response.ProductSummaryResponse;
import com.totalmoda.product.service.PublicCatalogService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.*;

import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/public/products")
@RequiredArgsConstructor
public class PublicCatalogController {

    /** Campos por los que el público puede ordenar; cualquier otro se ignora. */
    private static final Set<String> SORTABLE = Set.of("createdAt", "basePrice", "name");
    private static final Sort DEFAULT_SORT = Sort.by(Sort.Direction.DESC, "createdAt");
    private static final int MAX_PAGE_SIZE = 60;

    private final PublicCatalogService publicCatalogService;

    @GetMapping
    public Page<ProductSummaryResponse> search(
            @ModelAttribute PublicProductFilter filter,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return publicCatalogService.search(filter, sanitize(pageable));
    }

    @GetMapping("/filters")
    public CatalogFiltersResponse filters() {
        return publicCatalogService.filters();
    }

    @GetMapping("/{id}")
    public ProductDetailResponse getProduct(@PathVariable UUID id) {
        return publicCatalogService.getProduct(id);
    }

    /** Limita el tamaño de página y el orden a campos permitidos; desempata por id para paginación estable. */
    static Pageable sanitize(Pageable pageable) {
        Sort sort = Sort.by(pageable.getSort().stream()
                .filter(order -> SORTABLE.contains(order.getProperty()))
                .toList());
        if (sort.isUnsorted()) sort = DEFAULT_SORT;
        return PageRequest.of(
                pageable.getPageNumber(),
                Math.min(pageable.getPageSize(), MAX_PAGE_SIZE),
                sort.and(Sort.by("id")));
    }
}
