package com.totalmoda.inventory.service;

import com.totalmoda.inventory.dto.request.StockDecrementRequest;
import com.totalmoda.inventory.entity.Stock;
import com.totalmoda.inventory.exception.BadRequestException;
import com.totalmoda.inventory.exception.InsufficientStockException;
import com.totalmoda.inventory.exception.ResourceNotFoundException;
import com.totalmoda.inventory.repository.InventoryEntryRepository;
import com.totalmoda.inventory.repository.StockRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class StockServiceTest {

    @Mock
    private StockRepository stockRepository;
    @Mock
    private InventoryEntryRepository entryRepository;

    @InjectMocks
    private StockService stockService;

    @Test
    void decrement_sufficientStock_succeeds() {
        UUID variantId = UUID.randomUUID();
        UUID saleId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        Stock stock = Stock.builder().variantId(variantId).quantity(10).build();

        StockDecrementRequest request = buildDecrement(saleId, variantId, 3);
        when(stockRepository.findAllByVariantIdInForUpdate(anyList())).thenReturn(List.of(stock));
        when(stockRepository.saveAll(anyList())).thenReturn(List.of(stock));
        when(entryRepository.saveAll(anyList())).thenReturn(List.of());

        stockService.decrement(request, userId);

        verify(stockRepository).saveAll(anyList());
        verify(entryRepository).saveAll(anyList());
    }

    @Test
    void decrement_insufficientStock_throwsException() {
        UUID variantId = UUID.randomUUID();
        Stock stock = Stock.builder().variantId(variantId).quantity(2).build();

        StockDecrementRequest request = buildDecrement(UUID.randomUUID(), variantId, 5);
        when(stockRepository.findAllByVariantIdInForUpdate(anyList())).thenReturn(List.of(stock));

        assertThatThrownBy(() -> stockService.decrement(request, UUID.randomUUID()))
                .isInstanceOf(InsufficientStockException.class)
                .hasMessageContaining("requested=5");
    }

    @Test
    void decrement_missingStockRecord_throwsResourceNotFound() {
        UUID variantId = UUID.randomUUID();
        StockDecrementRequest request = buildDecrement(UUID.randomUUID(), variantId, 1);
        when(stockRepository.findAllByVariantIdInForUpdate(anyList())).thenReturn(List.of());

        assertThatThrownBy(() -> stockService.decrement(request, UUID.randomUUID()))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    private StockDecrementRequest buildDecrement(UUID saleId, UUID variantId, int qty) {
        StockDecrementRequest request = new StockDecrementRequest();
        request.setSaleId(saleId);
        StockDecrementRequest.Item item = new StockDecrementRequest.Item();
        item.setVariantId(variantId);
        item.setQuantity(qty);
        request.setItems(List.of(item));
        return request;
    }

    @Test
    void listByVariantIds_rejectsEmptyOrTooManyIds() {
        assertThatThrownBy(() -> stockService.listByVariantIds(List.of()))
                .isInstanceOf(BadRequestException.class);
        List<UUID> tooMany = IntStream.rangeClosed(0, 100)
                .mapToObj(i -> UUID.randomUUID()).toList();
        assertThatThrownBy(() -> stockService.listByVariantIds(tooMany))
                .isInstanceOf(BadRequestException.class);
    }
}
