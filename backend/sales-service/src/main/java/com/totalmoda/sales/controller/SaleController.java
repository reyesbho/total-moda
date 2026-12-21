package com.totalmoda.sales.controller;

import com.totalmoda.sales.dto.request.AddSaleItemRequest;
import com.totalmoda.sales.dto.request.CompleteSaleRequest;
import com.totalmoda.sales.dto.request.CreateSaleRequest;
import com.totalmoda.sales.dto.response.SaleResponse;
import com.totalmoda.sales.entity.SaleStatus;
import com.totalmoda.sales.service.SaleService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/sales")
@RequiredArgsConstructor
public class SaleController {

    private final SaleService saleService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SaleResponse create(
            @Valid @RequestBody CreateSaleRequest request,
            @RequestHeader("X-User-Id") UUID cashierId
    ) {
        return saleService.create(request, cashierId);
    }

    @GetMapping("/{id}")
    public SaleResponse getById(@PathVariable UUID id) {
        return saleService.getById(id);
    }

    @GetMapping("/my")
    public Page<SaleResponse> listMySales(
            @RequestHeader("X-User-Id") UUID cashierId,
            @PageableDefault(size = 20) Pageable pageable
    ) {
        return saleService.listMySales(cashierId, pageable);
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public Page<SaleResponse> listAll(
            @RequestParam(required = false) SaleStatus status,
            @PageableDefault(size = 20) Pageable pageable
    ) {
        return saleService.listAll(status, pageable);
    }

    @PostMapping("/{id}/items")
    public SaleResponse addItem(@PathVariable UUID id, @Valid @RequestBody AddSaleItemRequest request) {
        return saleService.addItem(id, request);
    }

    @DeleteMapping("/{saleId}/items/{itemId}")
    public SaleResponse removeItem(@PathVariable UUID saleId, @PathVariable UUID itemId) {
        return saleService.removeItem(saleId, itemId);
    }

    @PostMapping("/{id}/complete")
    public SaleResponse complete(
            @PathVariable UUID id,
            @RequestBody(required = false) CompleteSaleRequest request
    ) {
        BigDecimal creditAmount = request != null ? request.getCreditAmount() : null;
        return saleService.complete(id, creditAmount);
    }

    @PostMapping("/{id}/cancel")
    public SaleResponse cancel(@PathVariable UUID id) {
        return saleService.cancel(id);
    }

    @PostMapping("/{id}/return")
    @PreAuthorize("hasRole('ADMIN')")
    public SaleResponse returnSale(@PathVariable UUID id) {
        return saleService.returnSale(id);
    }
}
