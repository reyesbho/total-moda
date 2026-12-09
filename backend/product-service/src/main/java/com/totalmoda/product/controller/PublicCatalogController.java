package com.totalmoda.product.controller;

import com.totalmoda.product.dto.response.ProductDetailResponse;
import com.totalmoda.product.dto.response.ProductSummaryResponse;
import com.totalmoda.product.service.PublicCatalogService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/public/products")
@RequiredArgsConstructor
public class PublicCatalogController {

    private final PublicCatalogService publicCatalogService;

    @GetMapping
    public Page<ProductSummaryResponse> search(
            @RequestParam(required = false) Integer subcategoryId,
            @RequestParam(required = false) Integer categoryId,
            @RequestParam(required = false) Integer brandId,
            @RequestParam(required = false) String search,
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable
    ) {
        return publicCatalogService.search(subcategoryId, categoryId, brandId, search, pageable);
    }

    @GetMapping("/{id}")
    public ProductDetailResponse getProduct(@PathVariable UUID id) {
        return publicCatalogService.getProduct(id);
    }
}
