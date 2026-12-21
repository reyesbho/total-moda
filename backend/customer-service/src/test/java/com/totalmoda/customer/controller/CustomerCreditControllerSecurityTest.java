package com.totalmoda.customer.controller;

import com.totalmoda.customer.config.SecurityConfig;
import com.totalmoda.customer.exception.GlobalExceptionHandler;
import com.totalmoda.customer.filter.GatewayHeaderAuthFilter;
import com.totalmoda.customer.service.CustomerCreditService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Cargos y reversas de crédito: solo desde sales-service; los pagos siguen abiertos a ADMIN y CAJERO. */
@WebMvcTest(CustomerCreditController.class)
@Import({SecurityConfig.class, GatewayHeaderAuthFilter.class, GlobalExceptionHandler.class})
class CustomerCreditControllerSecurityTest {

    @Autowired private MockMvc mockMvc;
    @MockBean private CustomerCreditService creditService;

    private final UUID customerId = UUID.randomUUID();
    private final String chargeBody = """
            {"saleId": "%s", "amount": 100.00}
            """.formatted(UUID.randomUUID());

    private MockHttpServletRequestBuilder asCajero(MockHttpServletRequestBuilder request) {
        return request.header("X-User-Id", UUID.randomUUID()).header("X-User-Role", "CAJERO")
                .contentType(MediaType.APPLICATION_JSON);
    }

    @Test
    void cajero_cannotChargeCreditDirectly() throws Exception {
        mockMvc.perform(asCajero(post("/api/v1/customers/{id}/credit-charges", customerId)).content(chargeBody))
                .andExpect(status().isForbidden());
        verify(creditService, never()).charge(any(), any(), any());
    }

    @Test
    void cajero_cannotReverseCreditDirectly() throws Exception {
        mockMvc.perform(asCajero(post("/api/v1/customers/{id}/credit-reversals", customerId)).content(chargeBody))
                .andExpect(status().isForbidden());
        verify(creditService, never()).reverse(any(), any(), any());
    }

    @Test
    void salesService_canCharge_withInternalHeader() throws Exception {
        mockMvc.perform(asCajero(post("/api/v1/customers/{id}/credit-charges", customerId))
                        .header("X-Internal-Call", "true").content(chargeBody))
                .andExpect(status().isCreated());
        verify(creditService).charge(any(), any(), any());
    }

    @Test
    void internalHeaderAlone_withoutIdentity_isRejected() throws Exception {
        mockMvc.perform(post("/api/v1/customers/{id}/credit-charges", customerId)
                        .header("X-Internal-Call", "true")
                        .contentType(MediaType.APPLICATION_JSON).content(chargeBody))
                .andExpect(status().is4xxClientError());
        verify(creditService, never()).charge(any(), any(), any());
    }

    @Test
    void cajero_canStillRegisterPayments() throws Exception {
        mockMvc.perform(asCajero(post("/api/v1/customers/{id}/payments", customerId)).content("""
                        {"amount": 50.00, "referenceNote": "abono"}
                        """))
                .andExpect(status().isCreated());
    }
}
