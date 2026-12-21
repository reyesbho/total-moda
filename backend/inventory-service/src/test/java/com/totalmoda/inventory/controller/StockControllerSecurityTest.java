package com.totalmoda.inventory.controller;

import com.totalmoda.inventory.config.SecurityConfig;
import com.totalmoda.inventory.exception.GlobalExceptionHandler;
import com.totalmoda.inventory.filter.GatewayHeaderAuthFilter;
import com.totalmoda.inventory.service.InventoryEntryService;
import com.totalmoda.inventory.service.StockService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Page;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Permisos por rol con la configuración de seguridad real (headers X-User-* que inyecta el gateway). */
@WebMvcTest(StockController.class)
@Import({SecurityConfig.class, GatewayHeaderAuthFilter.class, GlobalExceptionHandler.class})
class StockControllerSecurityTest {

    @Autowired private MockMvc mockMvc;
    @MockBean private StockService stockService;
    @MockBean private InventoryEntryService entryService;

    private static final String ADJUST_BODY = """
            {"variantId": "%s", "quantity": 5, "notes": "conteo"}
            """.formatted(UUID.randomUUID());

    @Test
    void cajero_canListStock() throws Exception {
        given(stockService.listAll(any())).willReturn(Page.empty());

        mockMvc.perform(get("/api/v1/inventory/stocks").header("X-User-Id", UUID.randomUUID()).header("X-User-Role", "CAJERO"))
                .andExpect(status().isOk());
    }

    @Test
    void admin_canListStock() throws Exception {
        given(stockService.listAll(any())).willReturn(Page.empty());

        mockMvc.perform(get("/api/v1/inventory/stocks").header("X-User-Id", UUID.randomUUID()).header("X-User-Role", "ADMIN"))
                .andExpect(status().isOk());
    }

    @Test
    void cajero_cannotAdjustStock() throws Exception {
        mockMvc.perform(put("/api/v1/inventory/stocks/adjust")
                        .header("X-User-Id", UUID.randomUUID()).header("X-User-Role", "CAJERO")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(ADJUST_BODY))
                .andExpect(status().isForbidden());
    }

    @Test
    void cajero_cannotSeeMovementHistory() throws Exception {
        mockMvc.perform(get("/api/v1/inventory/stocks/{id}/history", UUID.randomUUID())
                        .header("X-User-Id", UUID.randomUUID()).header("X-User-Role", "CAJERO"))
                .andExpect(status().isForbidden());
    }

    @Test
    void withoutGatewayIdentity_isRejected() throws Exception {
        mockMvc.perform(get("/api/v1/inventory/stocks"))
                .andExpect(status().is4xxClientError());
    }

    // ── Movimientos de stock: solo sales-service (X-Internal-Call), nunca un usuario directo ──

    private static final String MOVE_BODY = """
            {"saleId": "%s", "items": [{"variantId": "%s", "quantity": 1}]}
            """.formatted(UUID.randomUUID(), UUID.randomUUID());

    @Test
    void cajero_cannotIncrementOrDecrementDirectly() throws Exception {
        for (String op : new String[]{"increment", "decrement"}) {
            mockMvc.perform(post("/api/v1/inventory/stocks/" + op)
                            .header("X-User-Id", UUID.randomUUID()).header("X-User-Role", "CAJERO")
                            .contentType(MediaType.APPLICATION_JSON).content(MOVE_BODY))
                    .andExpect(status().isForbidden());
        }
        verify(stockService, never()).increment(any(), any());
        verify(stockService, never()).decrement(any(), any());
    }

    @Test
    void admin_cannotDecrementDirectlyEither() throws Exception {
        mockMvc.perform(post("/api/v1/inventory/stocks/decrement")
                        .header("X-User-Id", UUID.randomUUID()).header("X-User-Role", "ADMIN")
                        .contentType(MediaType.APPLICATION_JSON).content(MOVE_BODY))
                .andExpect(status().isForbidden());
    }

    @Test
    void salesService_canDecrement_withInternalHeader() throws Exception {
        mockMvc.perform(post("/api/v1/inventory/stocks/decrement")
                        .header("X-User-Id", UUID.randomUUID()).header("X-User-Role", "CAJERO")
                        .header("X-Internal-Call", "true")
                        .contentType(MediaType.APPLICATION_JSON).content(MOVE_BODY))
                .andExpect(status().is2xxSuccessful());
        verify(stockService).decrement(any(), any());
    }

    @Test
    void cajero_canLookUpStockOfSeveralVariants() throws Exception {
        given(stockService.listByVariantIds(any())).willReturn(List.of());

        mockMvc.perform(get("/api/v1/inventory/stocks/by-variants")
                        .param("variantIds", UUID.randomUUID() + "," + UUID.randomUUID())
                        .header("X-User-Id", UUID.randomUUID()).header("X-User-Role", "CAJERO"))
                .andExpect(status().isOk());
    }
}
