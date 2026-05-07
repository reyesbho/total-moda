package com.totalmoda.product.controller;

import com.totalmoda.product.dto.request.DiscountRequest;
import com.totalmoda.product.dto.response.DiscountResponse;
import com.totalmoda.product.dto.response.ResolvedPriceResponse;
import com.totalmoda.product.service.DiscountResolutionService;
import com.totalmoda.product.service.DiscountService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/discounts")
@RequiredArgsConstructor
public class DiscountController {

    private final DiscountService discountService;
    private final DiscountResolutionService discountResolutionService;

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<DiscountResponse> listAll() {
        return discountService.listAll();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public DiscountResponse getById(@PathVariable Integer id) {
        return discountService.getById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public DiscountResponse create(@Valid @RequestBody DiscountRequest request) {
        return discountService.create(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public DiscountResponse update(@PathVariable Integer id, @Valid @RequestBody DiscountRequest request) {
        return discountService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(@PathVariable Integer id) {
        discountService.delete(id);
    }

    /** Internal endpoint used by sales-service via gateway */
    @GetMapping("/resolve/{variantId}")
    public ResolvedPriceResponse resolve(@PathVariable UUID variantId) {
        return discountResolutionService.resolve(variantId);
    }
}
