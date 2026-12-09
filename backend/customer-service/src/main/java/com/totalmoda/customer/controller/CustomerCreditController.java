package com.totalmoda.customer.controller;

import com.totalmoda.customer.dto.request.CreditAdjustmentRequest;
import com.totalmoda.customer.dto.request.CreditChargeRequest;
import com.totalmoda.customer.dto.request.CreditPaymentRequest;
import com.totalmoda.customer.dto.request.CreditReversalRequest;
import com.totalmoda.customer.dto.response.CreditMovementResponse;
import com.totalmoda.customer.dto.response.CreditReversalResponse;
import com.totalmoda.customer.dto.response.CustomerBalanceResponse;
import com.totalmoda.customer.service.CustomerCreditService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/customers/{id}")
@RequiredArgsConstructor
public class CustomerCreditController {

    private final CustomerCreditService creditService;

    // Solo interno: lo invoca sales-service (Feign) dentro de la saga de SaleService.complete().
    // Bloqueado en el gateway y exige X-Internal-Call (ver SecurityConfig) para que no se pueda
    // generar deuda sin una venta. Correcciones manuales: /adjustments (solo ADMIN, queda en el ledger).
    @PostMapping("/credit-charges")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'CAJERO')")
    public CreditMovementResponse charge(
            @PathVariable UUID id,
            @Valid @RequestBody CreditChargeRequest request,
            @RequestHeader("X-User-Id") UUID userId
    ) {
        return creditService.charge(id, request, userId);
    }

    // Solo interno: lo invoca sales-service (Feign) dentro de la saga de SaleService.returnSale().
    // Mismas restricciones que /credit-charges.
    @PostMapping("/credit-reversals")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'CAJERO')")
    public CreditReversalResponse reverse(
            @PathVariable UUID id,
            @Valid @RequestBody CreditReversalRequest request,
            @RequestHeader("X-User-Id") UUID userId
    ) {
        return creditService.reverse(id, request, userId);
    }

    @PostMapping("/payments")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'CAJERO')")
    public CreditMovementResponse registerPayment(
            @PathVariable UUID id,
            @Valid @RequestBody CreditPaymentRequest request,
            @RequestHeader("X-User-Id") UUID userId
    ) {
        return creditService.registerPayment(id, request, userId);
    }

    @PostMapping("/adjustments")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public CreditMovementResponse adjust(
            @PathVariable UUID id,
            @Valid @RequestBody CreditAdjustmentRequest request,
            @RequestHeader("X-User-Id") UUID userId
    ) {
        return creditService.adjust(id, request, userId);
    }

    @GetMapping("/balance")
    @PreAuthorize("hasAnyRole('ADMIN', 'CAJERO')")
    public CustomerBalanceResponse getBalance(@PathVariable UUID id) {
        return creditService.getBalance(id);
    }

    @GetMapping("/movements")
    @PreAuthorize("hasAnyRole('ADMIN', 'CAJERO')")
    public Page<CreditMovementResponse> getMovements(
            @PathVariable UUID id,
            @PageableDefault(size = 20) Pageable pageable
    ) {
        return creditService.getMovements(id, pageable);
    }
}
