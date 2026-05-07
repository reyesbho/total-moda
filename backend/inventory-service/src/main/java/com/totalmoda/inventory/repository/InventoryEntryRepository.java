package com.totalmoda.inventory.repository;

import com.totalmoda.inventory.entity.InventoryEntry;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface InventoryEntryRepository extends JpaRepository<InventoryEntry, UUID> {
    Page<InventoryEntry> findAllByVariantIdOrderByCreatedAtDesc(UUID variantId, Pageable pageable);
    List<InventoryEntry> findAllBySaleId(UUID saleId);
}
