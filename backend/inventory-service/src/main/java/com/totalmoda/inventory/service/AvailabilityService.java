package com.totalmoda.inventory.service;

import com.totalmoda.inventory.dto.response.VariantAvailabilityResponse;
import com.totalmoda.inventory.entity.Stock;
import com.totalmoda.inventory.exception.BadRequestException;
import com.totalmoda.inventory.repository.StockRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

/** Disponibilidad de variantes para el catálogo público (sin cantidades exactas). */
@Service
public class AvailabilityService {

    public static final int MAX_VARIANTS_PER_REQUEST = 100;

    private final StockRepository stockRepository;
    private final int lowStockThreshold;

    public AvailabilityService(StockRepository stockRepository,
                               @Value("${app.inventory.low-stock-threshold:2}") int lowStockThreshold) {
        this.stockRepository = stockRepository;
        this.lowStockThreshold = lowStockThreshold;
    }

    @Transactional(readOnly = true)
    public List<VariantAvailabilityResponse> availability(Collection<UUID> variantIds) {
        // Deduplica preservando el orden en que se pidieron
        List<UUID> ids = List.copyOf(new LinkedHashSet<>(variantIds));
        if (ids.isEmpty()) {
            throw new BadRequestException("variantIds is required");
        }
        if (ids.size() > MAX_VARIANTS_PER_REQUEST) {
            throw new BadRequestException("At most " + MAX_VARIANTS_PER_REQUEST + " variantIds per request");
        }

        Map<UUID, Integer> quantities = stockRepository.findAllByVariantIdIn(ids).stream()
                .collect(Collectors.toMap(Stock::getVariantId, Stock::getQuantity, (a, b) -> a));

        // Una variante sin registro de stock se considera agotada
        return ids.stream()
                .map(id -> toResponse(id, quantities.getOrDefault(id, 0)))
                .toList();
    }

    private VariantAvailabilityResponse toResponse(UUID variantId, int quantity) {
        boolean available = quantity > 0;
        return new VariantAvailabilityResponse(variantId, available, available && quantity <= lowStockThreshold);
    }
}
