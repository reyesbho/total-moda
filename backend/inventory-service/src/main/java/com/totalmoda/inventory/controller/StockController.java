package com.totalmoda.inventory.controller;

import com.totalmoda.inventory.dto.request.StockAdjustRequest;
import com.totalmoda.inventory.dto.request.StockDecrementRequest;
import com.totalmoda.inventory.dto.request.StockIncrementRequest;
import com.totalmoda.inventory.dto.response.InventoryEntryResponse;
import com.totalmoda.inventory.dto.response.StockResponse;
import com.totalmoda.inventory.service.InventoryEntryService;
import com.totalmoda.inventory.service.StockService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/inventory/stocks")
@RequiredArgsConstructor
public class StockController {

    private final StockService stockService;
    private final InventoryEntryService entryService;

    /** Consulta de stock: ADMIN y CAJERO (para responder "¿hay talla M?"). Ajustar sigue siendo solo ADMIN. */
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'CAJERO')")
    public Page<StockResponse> listAll(@PageableDefault(size = 20) Pageable pageable) {
        return stockService.listAll(pageable);
    }

    /** Stock de varias variantes a la vez (búsqueda del inventario). Variantes sin registro no se incluyen. */
    @GetMapping("/by-variants")
    @PreAuthorize("hasAnyRole('ADMIN', 'CAJERO')")
    public List<StockResponse> listByVariants(@RequestParam List<UUID> variantIds) {
        return stockService.listByVariantIds(variantIds);
    }

    @GetMapping("/{variantId}")
    public StockResponse getByVariantId(@PathVariable UUID variantId) {
        return stockService.getByVariantId(variantId);
    }

    @PutMapping("/adjust")
    @PreAuthorize("hasRole('ADMIN')")
    public StockResponse adjust(
            @Valid @RequestBody StockAdjustRequest request,
            @RequestHeader("X-User-Id") UUID userId
    ) {
        return stockService.adjust(request, userId);
    }

    @PostMapping("/decrement")
    public void decrement(
            @Valid @RequestBody StockDecrementRequest request,
            @RequestHeader("X-User-Id") UUID userId
    ) {
        stockService.decrement(request, userId);
    }

    @PostMapping("/increment")
    public void increment(
            @Valid @RequestBody StockIncrementRequest request,
            @RequestHeader("X-User-Id") UUID userId
    ) {
        stockService.increment(request, userId);
    }

    @GetMapping("/{variantId}/history")
    @PreAuthorize("hasRole('ADMIN')")
    public Page<InventoryEntryResponse> history(
            @PathVariable UUID variantId,
            @PageableDefault(size = 20) Pageable pageable
    ) {
        return entryService.getByVariant(variantId, pageable);
    }
}
