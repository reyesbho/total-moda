package com.totalmoda.product.controller;

import com.totalmoda.product.dto.response.BarcodeResponse;
import com.totalmoda.product.dto.response.VariantDetailResponse;
import com.totalmoda.product.exception.GlobalExceptionHandler;
import com.totalmoda.product.exception.ResourceNotFoundException;
import com.totalmoda.product.service.VariantService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.security.servlet.SecurityAutoConfiguration;
import org.springframework.boot.autoconfigure.security.servlet.SecurityFilterAutoConfiguration;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.UUID;

import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(
        value = VariantController.class,
        excludeAutoConfiguration = {
                SecurityAutoConfiguration.class,
                SecurityFilterAutoConfiguration.class
        }
)
@Import(GlobalExceptionHandler.class)
class VariantControllerTest {

    @Autowired private MockMvc mockMvc;
    @MockBean  private VariantService variantService;

    private UUID variantId;
    private UUID productId;
    private VariantDetailResponse variantResponse;

    @BeforeEach
    void setUp() {
        variantId = UUID.randomUUID();
        productId = UUID.randomUUID();
        variantResponse = new VariantDetailResponse(
                variantId, productId, "Blusa Floral",
                "M", "Azul", "SKU-001", "2001234567893",
                new BigDecimal("90.00"), true
        );
    }

    // =========================================================================
    // GET /api/v1/variants/barcode/{code}
    // =========================================================================

    @Test
    void getByBarcode_existingCode_returns200WithVariant() throws Exception {
        given(variantService.getByBarcode("2001234567893")).willReturn(variantResponse);

        mockMvc.perform(get("/api/v1/variants/barcode/{code}", "2001234567893"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.variantId").value(variantId.toString()))
                .andExpect(jsonPath("$.sku").value("SKU-001"))
                .andExpect(jsonPath("$.barcode").value("2001234567893"))
                .andExpect(jsonPath("$.effectivePrice").value(90.00))
                .andExpect(jsonPath("$.active").value(true));
    }

    @Test
    void getByBarcode_unknownCode_returns404() throws Exception {
        given(variantService.getByBarcode("9999999999999"))
                .willThrow(new ResourceNotFoundException("Variant not found for barcode: 9999999999999"));

        mockMvc.perform(get("/api/v1/variants/barcode/{code}", "9999999999999"))
                .andExpect(status().isNotFound());
    }

    @Test
    void getByBarcode_variantWithoutBarcode_returnsNullBarcodeField() throws Exception {
        VariantDetailResponse withoutBarcode = new VariantDetailResponse(
                variantId, productId, "Blusa Floral",
                "M", "Azul", "SKU-001", null,
                new BigDecimal("90.00"), true
        );
        given(variantService.getByBarcode("SKU-001")).willReturn(withoutBarcode);

        mockMvc.perform(get("/api/v1/variants/barcode/{code}", "SKU-001"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.barcode").doesNotExist());
    }

    // =========================================================================
    // GET /api/v1/barcodes/generate
    // =========================================================================

    @Test
    void generateBarcode_returns200WithEan13() throws Exception {
        given(variantService.generateRandomBarcode()).willReturn(new BarcodeResponse("2009876543210"));

        mockMvc.perform(get("/api/v1/barcodes/generate"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.barcode").value("2009876543210"));
    }

    @Test
    void generateBarcode_responseHasNoBarcodeField_returns200() throws Exception {
        given(variantService.generateRandomBarcode()).willReturn(new BarcodeResponse("2001111111116"));

        mockMvc.perform(get("/api/v1/barcodes/generate"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.variantId").doesNotExist())
                .andExpect(jsonPath("$.barcode").isString());
    }
}
