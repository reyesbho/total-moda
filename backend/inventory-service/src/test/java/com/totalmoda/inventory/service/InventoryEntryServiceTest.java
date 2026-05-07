package com.totalmoda.inventory.service;

import com.totalmoda.inventory.dto.response.InventoryEntryResponse;
import com.totalmoda.inventory.entity.InventoryEntry;
import com.totalmoda.inventory.entity.MovementType;
import com.totalmoda.inventory.repository.InventoryEntryRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;

@ExtendWith(MockitoExtension.class)
class InventoryEntryServiceTest {

    @Mock
    private InventoryEntryRepository entryRepository;

    @InjectMocks
    private InventoryEntryService inventoryEntryService;

    @Test
    void getByVariant_returnsPageOfEntries() {
        UUID variantId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        Pageable pageable = PageRequest.of(0, 10);

        InventoryEntry entry = InventoryEntry.builder()
                .id(UUID.randomUUID())
                .variantId(variantId)
                .movementType(MovementType.IN)
                .quantity(50)
                .createdBy(userId)
                .build();

        given(entryRepository.findAllByVariantIdOrderByCreatedAtDesc(variantId, pageable))
                .willReturn(new PageImpl<>(List.of(entry)));

        Page<InventoryEntryResponse> result = inventoryEntryService.getByVariant(variantId, pageable);

        assertThat(result.getTotalElements()).isEqualTo(1);
        assertThat(result.getContent().get(0).variantId()).isEqualTo(variantId);
        assertThat(result.getContent().get(0).movementType()).isEqualTo(MovementType.IN);
        assertThat(result.getContent().get(0).quantity()).isEqualTo(50);
    }

    @Test
    void getByVariant_emptyResult_returnsEmptyPage() {
        UUID variantId = UUID.randomUUID();
        Pageable pageable = PageRequest.of(0, 10);

        given(entryRepository.findAllByVariantIdOrderByCreatedAtDesc(variantId, pageable))
                .willReturn(new PageImpl<>(List.of()));

        Page<InventoryEntryResponse> result = inventoryEntryService.getByVariant(variantId, pageable);

        assertThat(result.getContent()).isEmpty();
        assertThat(result.getTotalElements()).isZero();
    }
}
