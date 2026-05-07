package com.totalmoda.report.client;

import com.totalmoda.report.client.dto.StockResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.UUID;

@FeignClient(name = "inventory-service", url = "${services.inventory-service.url}")
public interface InventoryServiceClient {

    @GetMapping("/api/v1/inventory/stocks/{variantId}")
    StockResponse getStock(@PathVariable UUID variantId);
}
