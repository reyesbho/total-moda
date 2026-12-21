package com.totalmoda.sales.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.totalmoda.sales.dto.request.AddSaleItemRequest;
import com.totalmoda.sales.dto.request.CreateSaleRequest;
import com.totalmoda.sales.dto.response.SaleItemResponse;
import com.totalmoda.sales.dto.response.SaleResponse;
import com.totalmoda.sales.entity.PaymentMethod;
import com.totalmoda.sales.entity.SaleStatus;
import com.totalmoda.sales.exception.GlobalExceptionHandler;
import com.totalmoda.sales.exception.InvalidSaleStateException;
import com.totalmoda.sales.exception.ResourceNotFoundException;
import com.totalmoda.sales.service.SaleService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.security.servlet.SecurityAutoConfiguration;
import org.springframework.boot.autoconfigure.security.servlet.SecurityFilterAutoConfiguration;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.willThrow;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(
        value = SaleController.class,
        excludeAutoConfiguration = {
                SecurityAutoConfiguration.class,
                SecurityFilterAutoConfiguration.class
        }
)
@Import(GlobalExceptionHandler.class)
class SaleControllerTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @MockBean private SaleService saleService;

    private UUID cashierId;
    private UUID saleId;
    private SaleResponse draftSaleResponse;

    @BeforeEach
    void setUp() {
        cashierId = UUID.randomUUID();
        saleId = UUID.randomUUID();
        draftSaleResponse = new SaleResponse(
                saleId, cashierId, PaymentMethod.CASH, SaleStatus.DRAFT,
                null, null, null, null, null, List.of(), null, Instant.now());
    }

    @Test
    void create_validRequest_returns201() throws Exception {
        CreateSaleRequest request = new CreateSaleRequest();
        request.setPaymentMethod(PaymentMethod.CARD);

        given(saleService.create(any(), eq(cashierId))).willReturn(draftSaleResponse);

        mockMvc.perform(post("/api/v1/sales")
                        .header("X-User-Id", cashierId.toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andExpect(jsonPath("$.cashierId").value(cashierId.toString()));
    }

    @Test
    void create_missingPaymentMethod_returns400() throws Exception {
        mockMvc.perform(post("/api/v1/sales")
                        .header("X-User-Id", cashierId.toString())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                // Regresión: el handler genérico de Spring Boot respondía sin la lista de errores por campo
                .andExpect(jsonPath("$.detail").value("Validation failed"))
                .andExpect(jsonPath("$.errors.paymentMethod").exists());
    }

    @Test
    void getById_existingSale_returns200() throws Exception {
        given(saleService.getById(saleId)).willReturn(draftSaleResponse);

        mockMvc.perform(get("/api/v1/sales/{id}", saleId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(saleId.toString()));
    }

    @Test
    void getById_notFound_returns404() throws Exception {
        given(saleService.getById(saleId))
                .willThrow(new ResourceNotFoundException("Sale not found: " + saleId));

        mockMvc.perform(get("/api/v1/sales/{id}", saleId))
                .andExpect(status().isNotFound());
    }

    @Test
    void complete_draftSaleWithItems_returns200() throws Exception {
        SaleResponse completedResponse = new SaleResponse(
                saleId, cashierId, PaymentMethod.CASH, SaleStatus.COMPLETED,
                new BigDecimal("180.00"), null, null, null, null,
                List.of(new SaleItemResponse(UUID.randomUUID(), UUID.randomUUID(),
                        "Blusa Floral", "SKU-001", "M", "Azul",
                        new BigDecimal("90.00"), new BigDecimal("100.00"), "10% Off",
                        2, new BigDecimal("180.00"))),
                Instant.now(), Instant.now());

        given(saleService.complete(eq(saleId), any())).willReturn(completedResponse);

        mockMvc.perform(post("/api/v1/sales/{id}/complete", saleId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"))
                .andExpect(jsonPath("$.totalAmount").value(180.00));
    }

    @Test
    void complete_emptySale_returns409() throws Exception {
        given(saleService.complete(eq(saleId), any()))
                .willThrow(new InvalidSaleStateException("Sale has no items"));

        mockMvc.perform(post("/api/v1/sales/{id}/complete", saleId))
                .andExpect(status().isConflict());
    }

    @Test
    void cancel_draftSale_returns200() throws Exception {
        SaleResponse cancelledResponse = new SaleResponse(
                saleId, cashierId, PaymentMethod.CASH, SaleStatus.CANCELLED,
                null, null, null, null, null, List.of(), null, Instant.now());

        given(saleService.cancel(saleId)).willReturn(cancelledResponse);

        mockMvc.perform(post("/api/v1/sales/{id}/cancel", saleId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));
    }

    @Test
    void addItem_validRequest_returns200() throws Exception {
        AddSaleItemRequest request = new AddSaleItemRequest();
        request.setVariantId(UUID.randomUUID());
        request.setQuantity(2);

        SaleResponse withItem = new SaleResponse(
                saleId, cashierId, PaymentMethod.CASH, SaleStatus.DRAFT,
                null, null, null, null, null,
                List.of(new SaleItemResponse(UUID.randomUUID(), request.getVariantId(),
                        "Blusa", "SKU-001", "M", "Rojo",
                        new BigDecimal("90.00"), new BigDecimal("90.00"), null,
                        2, new BigDecimal("180.00"))),
                null, Instant.now());

        given(saleService.addItem(eq(saleId), any())).willReturn(withItem);

        mockMvc.perform(post("/api/v1/sales/{id}/items", saleId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isArray())
                .andExpect(jsonPath("$.items[0].sku").value("SKU-001"));
    }
}
