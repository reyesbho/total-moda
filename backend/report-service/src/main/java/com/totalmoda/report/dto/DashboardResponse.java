package com.totalmoda.report.dto;

import java.math.BigDecimal;
import java.util.List;

public record DashboardResponse(
        long totalCompletedSales,
        BigDecimal totalRevenue,
        long todaySalesCount,
        BigDecimal todayRevenue,
        List<TopProductEntry> topProducts
) {
    public record TopProductEntry(
            String productName,
            String sku,
            long unitsSold,
            BigDecimal revenue
    ) {}
}
