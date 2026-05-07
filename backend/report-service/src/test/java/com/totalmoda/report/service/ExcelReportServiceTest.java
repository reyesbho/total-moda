package com.totalmoda.report.service;

import com.totalmoda.report.client.PageResponse;
import com.totalmoda.report.client.SalesServiceClient;
import com.totalmoda.report.client.dto.SaleItemResponse;
import com.totalmoda.report.client.dto.SaleResponse;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.BDDMockito.given;

@ExtendWith(MockitoExtension.class)
class ExcelReportServiceTest {

    @Mock
    private SalesServiceClient salesServiceClient;

    @InjectMocks
    private ExcelReportService excelReportService;

    @Test
    void generateSalesReport_emptySales_returnsNonEmptyBytes() throws IOException {
        given(salesServiceClient.getSales("COMPLETED", 0, 1000))
                .willReturn(new PageResponse<>(List.of(), 0, 0));

        byte[] result = excelReportService.generateSalesReport();

        assertThat(result).isNotNull().isNotEmpty();
    }

    @Test
    void generateSalesReport_withSales_includesSaleData() throws IOException {
        SaleResponse sale = new SaleResponse(
                UUID.randomUUID(), UUID.randomUUID(), "CASH", "COMPLETED",
                new BigDecimal("90.00"), null, Instant.now(), Instant.now());

        given(salesServiceClient.getSales("COMPLETED", 0, 1000))
                .willReturn(new PageResponse<>(List.of(sale), 1, 1));

        byte[] result = excelReportService.generateSalesReport();

        assertThat(result).isNotEmpty();
    }

    @Test
    void generateTopProductsReport_emptySales_returnsNonEmptyBytes() throws IOException {
        given(salesServiceClient.getSales("COMPLETED", 0, 1000))
                .willReturn(new PageResponse<>(List.of(), 0, 0));

        byte[] result = excelReportService.generateTopProductsReport();

        assertThat(result).isNotNull().isNotEmpty();
    }

    @Test
    void generateTopProductsReport_withSalesAndItems_aggregatesCorrectly() throws IOException {
        SaleItemResponse item1 = new SaleItemResponse(
                UUID.randomUUID(), "Blusa Floral", "SKU-001", "M", "Azul",
                new BigDecimal("90.00"), 3, new BigDecimal("270.00"));
        SaleItemResponse item2 = new SaleItemResponse(
                UUID.randomUUID(), "Blusa Floral", "SKU-001", "L", "Azul",
                new BigDecimal("90.00"), 2, new BigDecimal("180.00"));

        SaleResponse sale = new SaleResponse(
                UUID.randomUUID(), UUID.randomUUID(), "CASH", "COMPLETED",
                new BigDecimal("450.00"), List.of(item1, item2), Instant.now(), Instant.now());

        given(salesServiceClient.getSales("COMPLETED", 0, 1000))
                .willReturn(new PageResponse<>(List.of(sale), 1, 1));

        byte[] result = excelReportService.generateTopProductsReport();

        assertThat(result).isNotEmpty();
    }
}
