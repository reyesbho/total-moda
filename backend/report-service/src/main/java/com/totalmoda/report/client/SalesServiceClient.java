package com.totalmoda.report.client;

import com.totalmoda.report.client.dto.SaleResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.time.Instant;
import java.util.List;

@FeignClient(name = "sales-service", url = "${services.sales-service.url}")
public interface SalesServiceClient {

    @GetMapping("/api/v1/sales")
    PageResponse<SaleResponse> getSales(
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "1000") int size
    );
}
