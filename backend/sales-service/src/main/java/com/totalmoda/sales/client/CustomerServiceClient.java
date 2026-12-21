package com.totalmoda.sales.client;

import com.totalmoda.sales.client.dto.CreditChargeRequest;
import com.totalmoda.sales.client.dto.CreditReversalRequest;
import com.totalmoda.sales.client.dto.CreditReversalResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.util.UUID;

@FeignClient(name = "customer-service", url = "${services.customer-service.url}")
public interface CustomerServiceClient {

    @PostMapping("/api/v1/customers/{id}/credit-charges")
    void charge(@PathVariable("id") UUID customerId, @RequestBody CreditChargeRequest request);

    @PostMapping("/api/v1/customers/{id}/credit-reversals")
    CreditReversalResponse reverse(@PathVariable("id") UUID customerId, @RequestBody CreditReversalRequest request);
}
