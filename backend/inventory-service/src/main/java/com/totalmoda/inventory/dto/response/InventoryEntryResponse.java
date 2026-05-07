package com.totalmoda.inventory.dto.response;

import com.totalmoda.inventory.entity.InventoryEntry;
import com.totalmoda.inventory.entity.MovementType;

import java.time.Instant;
import java.util.UUID;

public record InventoryEntryResponse(
        UUID id,
        UUID variantId,
        MovementType movementType,
        int quantity,
        UUID saleId,
        String notes,
        UUID createdBy,
        Instant createdAt
) {
    public static InventoryEntryResponse from(InventoryEntry e) {
        return new InventoryEntryResponse(
                e.getId(), e.getVariantId(), e.getMovementType(),
                e.getQuantity(), e.getSaleId(), e.getNotes(),
                e.getCreatedBy(), e.getCreatedAt()
        );
    }
}
