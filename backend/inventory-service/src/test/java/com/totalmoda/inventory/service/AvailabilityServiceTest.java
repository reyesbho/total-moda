package com.totalmoda.inventory.service;

import com.totalmoda.inventory.dto.response.VariantAvailabilityResponse;
import com.totalmoda.inventory.entity.Stock;
import com.totalmoda.inventory.exception.BadRequestException;
import com.totalmoda.inventory.repository.StockRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verifyNoInteractions;

@ExtendWith(MockitoExtension.class)
class AvailabilityServiceTest {

    @Mock private StockRepository stockRepository;

    private AvailabilityService availabilityService;

    @BeforeEach
    void setUp() {
        availabilityService = new AvailabilityService(stockRepository, 2);
    }

    private static Stock stock(UUID variantId, int quantity) {
        return Stock.builder().variantId(variantId).quantity(quantity).build();
    }

    @Test
    void classifiesAvailableLowStockAndSoldOut_inRequestedOrder() {
        UUID plenty = UUID.randomUUID();
        UUID few = UUID.randomUUID();
        UUID soldOut = UUID.randomUUID();
        UUID noStockRow = UUID.randomUUID();
        given(stockRepository.findAllByVariantIdIn(anyCollection()))
                .willReturn(List.of(stock(few, 2), stock(plenty, 10), stock(soldOut, 0)));

        List<VariantAvailabilityResponse> result =
                availabilityService.availability(List.of(plenty, few, soldOut, noStockRow));

        assertThat(result).containsExactly(
                new VariantAvailabilityResponse(plenty, true, false),
                new VariantAvailabilityResponse(few, true, true),
                new VariantAvailabilityResponse(soldOut, false, false),
                new VariantAvailabilityResponse(noStockRow, false, false)
        );
    }

    @Test
    void duplicatedIds_areReturnedOnce() {
        UUID id = UUID.randomUUID();
        given(stockRepository.findAllByVariantIdIn(anyCollection())).willReturn(List.of(stock(id, 5)));

        assertThat(availabilityService.availability(List.of(id, id))).hasSize(1);
    }

    @Test
    void emptyRequest_isRejected() {
        assertThatThrownBy(() -> availabilityService.availability(List.of()))
                .isInstanceOf(BadRequestException.class);
        verifyNoInteractions(stockRepository);
    }

    @Test
    void tooManyIds_isRejected() {
        List<UUID> ids = IntStream.rangeClosed(0, AvailabilityService.MAX_VARIANTS_PER_REQUEST)
                .mapToObj(i -> UUID.randomUUID()).toList();

        assertThatThrownBy(() -> availabilityService.availability(ids))
                .isInstanceOf(BadRequestException.class);
        verifyNoInteractions(stockRepository);
    }
}
