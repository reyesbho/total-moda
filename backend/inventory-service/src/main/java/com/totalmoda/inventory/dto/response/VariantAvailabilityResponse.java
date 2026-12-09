package com.totalmoda.inventory.dto.response;

import java.util.UUID;

/**
 * Disponibilidad pública de una variante. No expone la cantidad exacta de stock,
 * solo si hay piezas y si quedan pocas.
 */
public record VariantAvailabilityResponse(
        UUID variantId,
        boolean available,
        boolean lowStock
) {}
