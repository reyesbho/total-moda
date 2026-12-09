package com.totalmoda.report.controller;

import com.totalmoda.report.service.DashboardService;
import com.totalmoda.report.service.ExcelReportService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.security.servlet.SecurityAutoConfiguration;
import org.springframework.boot.autoconfigure.security.servlet.SecurityFilterAutoConfiguration;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(
        value = ReportController.class,
        excludeAutoConfiguration = {
                SecurityAutoConfiguration.class,
                SecurityFilterAutoConfiguration.class
        }
)
class ReportControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ExcelReportService excelReportService;

    @MockBean
    private DashboardService dashboardService;

    @Test
    void salesReport_returns200WithXlsxContentType() throws Exception {
        byte[] fakeXlsx = new byte[]{0x50, 0x4B, 0x03, 0x04};
        given(excelReportService.generateSalesReport()).willReturn(fakeXlsx);

        mockMvc.perform(get("/api/v1/reports/sales"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", "attachment; filename=sales-report.xlsx"))
                .andExpect(content().contentType(
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
    }

    @Test
    void topProductsReport_returns200WithXlsxContentType() throws Exception {
        byte[] fakeXlsx = new byte[]{0x50, 0x4B, 0x03, 0x04};
        given(excelReportService.generateTopProductsReport()).willReturn(fakeXlsx);

        mockMvc.perform(get("/api/v1/reports/top-products"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", "attachment; filename=top-products.xlsx"))
                .andExpect(content().contentType(
                        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
    }
}
