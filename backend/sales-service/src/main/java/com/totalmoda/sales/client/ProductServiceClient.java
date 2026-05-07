package com.totalmoda.sales.client;

import com.totalmoda.sales.client.dto.ResolvedPriceResponse;
import com.totalmoda.sales.client.dto.VariantDetailResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.UUID;

@FeignClient(name = "product-service", url = "${services.product-service.url}")
public interface ProductServiceClient {

    @GetMapping("/api/v1/variants/{id}")
    VariantDetailResponse getVariant(@PathVariable UUID id);

    @GetMapping("/api/v1/discounts/resolve/{variantId}")
    ResolvedPriceResponse resolvePrice(@PathVariable UUID variantId);
}
