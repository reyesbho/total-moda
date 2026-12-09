package com.totalmoda.inventory.service;

import com.totalmoda.inventory.dto.request.StockAdjustRequest;
import com.totalmoda.inventory.dto.request.StockDecrementRequest;
import com.totalmoda.inventory.dto.request.StockIncrementRequest;
import com.totalmoda.inventory.dto.response.StockResponse;
import com.totalmoda.inventory.entity.InventoryEntry;
import com.totalmoda.inventory.entity.MovementType;
import com.totalmoda.inventory.entity.Stock;
import com.totalmoda.inventory.exception.BadRequestException;
import com.totalmoda.inventory.exception.InsufficientStockException;
import com.totalmoda.inventory.exception.ResourceNotFoundException;
import com.totalmoda.inventory.repository.InventoryEntryRepository;
import com.totalmoda.inventory.repository.StockRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class StockService {

    private final StockRepository stockRepository;
    private final InventoryEntryRepository entryRepository;

    @Transactional(readOnly = true)
    public Page<StockResponse> listAll(Pageable pageable) {
        return stockRepository.findAll(pageable).map(StockResponse::from);
    }

    @Transactional(readOnly = true)
    public List<StockResponse> listByVariantIds(List<UUID> variantIds) {
        List<UUID> ids = variantIds.stream().distinct().toList();
        if (ids.isEmpty() || ids.size() > AvailabilityService.MAX_VARIANTS_PER_REQUEST) {
            throw new BadRequestException("Between 1 and " + AvailabilityService.MAX_VARIANTS_PER_REQUEST + " variantIds are required");
        }
        return stockRepository.findAllByVariantIdIn(ids).stream().map(StockResponse::from).toList();
    }

    public StockResponse getByVariantId(UUID variantId) {
        return StockResponse.from(findStockOrThrow(variantId));
    }

    @Transactional
    public StockResponse adjust(StockAdjustRequest request, UUID createdBy) {
        Stock stock = stockRepository.findByVariantId(request.getVariantId())
                .orElseGet(() -> Stock.builder().variantId(request.getVariantId()).quantity(0).build());

        MovementType type = request.getQuantity() >= stock.getQuantity()
                ? MovementType.IN : MovementType.ADJUST;
        int delta = Math.abs(request.getQuantity() - stock.getQuantity());

        stock.setQuantity(request.getQuantity());
        // saveAndFlush: @UpdateTimestamp only populates the in-memory entity
        // when Hibernate executes the INSERT/UPDATE, which a plain save()
        // defers until commit — without the flush, updatedAt would be null
        // (new stock row) or stale (existing row) in this response. Use the
        // returned entity, not the original reference, since save() returns a
        // different managed instance for the merge (existing row) case.
        Stock savedStock = stockRepository.saveAndFlush(stock);

        entryRepository.save(InventoryEntry.builder()
                .variantId(request.getVariantId())
                .movementType(MovementType.ADJUST)
                .quantity(request.getQuantity())
                .notes(request.getNotes())
                .createdBy(createdBy)
                .build());

        return StockResponse.from(savedStock);
    }

    @Transactional
    public void decrement(StockDecrementRequest request, UUID createdBy) {
        List<UUID> variantIds = request.getItems().stream()
                .map(StockDecrementRequest.Item::getVariantId)
                .toList();

        // Lock all rows in a deterministic order to prevent deadlocks
        List<UUID> sortedIds = variantIds.stream().sorted().toList();
        List<Stock> stocks = stockRepository.findAllByVariantIdInForUpdate(sortedIds);

        Map<UUID, Stock> stockMap = stocks.stream()
                .collect(Collectors.toMap(Stock::getVariantId, s -> s));

        List<InventoryEntry> entries = new ArrayList<>();
        for (StockDecrementRequest.Item item : request.getItems()) {
            Stock stock = stockMap.get(item.getVariantId());
            if (stock == null) {
                throw new ResourceNotFoundException("No stock record for variant: " + item.getVariantId());
            }
            if (stock.getQuantity() < item.getQuantity()) {
                throw new InsufficientStockException(item.getVariantId(), item.getQuantity(), stock.getQuantity());
            }
            stock.setQuantity(stock.getQuantity() - item.getQuantity());
            entries.add(InventoryEntry.builder()
                    .variantId(item.getVariantId())
                    .movementType(MovementType.OUT)
                    .quantity(item.getQuantity())
                    .saleId(request.getSaleId())
                    .createdBy(createdBy)
                    .build());
        }

        stockRepository.saveAll(stocks);
        entryRepository.saveAll(entries);
        log.info("Decremented stock for saleId={}, items={}", request.getSaleId(), variantIds.size());
    }

    @Transactional
    public void increment(StockIncrementRequest request, UUID createdBy) {
        List<UUID> variantIds = request.getItems().stream()
                .map(StockIncrementRequest.Item::getVariantId)
                .toList();

        List<UUID> sortedIds = variantIds.stream().sorted().toList();
        List<Stock> stocks = stockRepository.findAllByVariantIdInForUpdate(sortedIds);
        Map<UUID, Stock> stockMap = stocks.stream()
                .collect(Collectors.toMap(Stock::getVariantId, s -> s));

        List<InventoryEntry> entries = new ArrayList<>();
        for (StockIncrementRequest.Item item : request.getItems()) {
            Stock stock = stockMap.computeIfAbsent(item.getVariantId(),
                    id -> Stock.builder().variantId(id).quantity(0).build());
            stock.setQuantity(stock.getQuantity() + item.getQuantity());
            entries.add(InventoryEntry.builder()
                    .variantId(item.getVariantId())
                    .movementType(MovementType.RETURN)
                    .quantity(item.getQuantity())
                    .saleId(request.getSaleId())
                    .createdBy(createdBy)
                    .build());
        }

        stockRepository.saveAll(new ArrayList<>(stockMap.values()));
        entryRepository.saveAll(entries);
        log.info("Incremented stock for saleId={} (return)", request.getSaleId());
    }

    private Stock findStockOrThrow(UUID variantId) {
        return stockRepository.findByVariantId(variantId)
                .orElseThrow(() -> new ResourceNotFoundException("No stock found for variant: " + variantId));
    }
}
