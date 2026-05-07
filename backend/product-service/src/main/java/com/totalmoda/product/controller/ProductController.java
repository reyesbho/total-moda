package com.totalmoda.product.controller;

import com.totalmoda.product.dto.request.ProductRequest;
import com.totalmoda.product.dto.response.ProductDetailResponse;
import com.totalmoda.product.dto.response.ProductSummaryResponse;
import com.totalmoda.product.service.ProductService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;

    @GetMapping
    public Page<ProductSummaryResponse> listAll(@PageableDefault(size = 20) Pageable pageable) {
        return productService.listAll(pageable);
    }

    @GetMapping("/{id}")
    public ProductDetailResponse getById(@PathVariable UUID id) {
        return productService.getById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public ProductDetailResponse create(
            @Valid @RequestBody ProductRequest request,
            @RequestHeader("X-User-Id") UUID createdBy
    ) {
        return productService.create(request, createdBy);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ProductDetailResponse update(@PathVariable UUID id, @Valid @RequestBody ProductRequest request) {
        return productService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(@PathVariable UUID id) {
        productService.delete(id);
    }
}
