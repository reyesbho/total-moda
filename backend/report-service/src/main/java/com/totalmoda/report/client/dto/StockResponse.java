package com.totalmoda.report.client.dto;

import java.time.Instant;
import java.util.UUID;

public record StockResponse(UUID id, UUID variantId, int quantity, Instant updatedAt) {}
