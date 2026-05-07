package com.totalmoda.sales.client;

import com.totalmoda.sales.client.dto.StockDecrementRequest;
import com.totalmoda.sales.client.dto.StockIncrementRequest;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(name = "inventory-service", url = "${services.inventory-service.url}")
public interface InventoryServiceClient {

    @PostMapping("/api/v1/inventory/stocks/decrement")
    void decrement(@RequestBody StockDecrementRequest request);

    @PostMapping("/api/v1/inventory/stocks/increment")
    void increment(@RequestBody StockIncrementRequest request);
}
