package com.totalmoda.product.controller;

import com.totalmoda.product.dto.request.VariantRequest;
import com.totalmoda.product.dto.response.VariantDetailResponse;
import com.totalmoda.product.dto.response.VariantSearchResponse;
import com.totalmoda.product.service.VariantService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
@Validated
public class VariantController {

    private final VariantService variantService;

    @GetMapping("/api/v1/products/variants/search")
    public Page<VariantSearchResponse> search(
            @RequestParam @NotBlank(message = "productName must not be blank") String productName,
            @PageableDefault(size = 20, sort = "sku") Pageable pageable) {
        return variantService.searchByProductName(productName, pageable);
    }

    @GetMapping("/api/v1/products/{productId}/variants")
    public List<VariantDetailResponse> listByProduct(@PathVariable UUID productId) {
        return variantService.listByProduct(productId);
    }

    @GetMapping("/api/v1/variants/{id}")
    public VariantDetailResponse getById(@PathVariable UUID id) {
        return variantService.getById(id);
    }

    @GetMapping("/api/v1/variants/sku/{sku}")
    public VariantDetailResponse getBySku(@PathVariable String sku) {
        return variantService.getBySku(sku);
    }

    @PostMapping("/api/v1/products/{productId}/variants")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public VariantDetailResponse create(@PathVariable UUID productId, @Valid @RequestBody VariantRequest request) {
        return variantService.create(productId, request);
    }

    @PutMapping("/api/v1/variants/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public VariantDetailResponse update(@PathVariable UUID id, @Valid @RequestBody VariantRequest request) {
        return variantService.update(id, request);
    }

    @DeleteMapping("/api/v1/variants/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(@PathVariable UUID id) {
        variantService.delete(id);
    }
}
