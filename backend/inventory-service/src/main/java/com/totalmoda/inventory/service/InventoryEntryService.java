package com.totalmoda.inventory.service;

import com.totalmoda.inventory.dto.response.InventoryEntryResponse;
import com.totalmoda.inventory.repository.InventoryEntryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class InventoryEntryService {

    private final InventoryEntryRepository entryRepository;

    @Transactional(readOnly = true)
    public Page<InventoryEntryResponse> getByVariant(UUID variantId, Pageable pageable) {
        return entryRepository.findAllByVariantIdOrderByCreatedAtDesc(variantId, pageable)
                .map(InventoryEntryResponse::from);
    }
}
