package com.totalmoda.report.service;

import com.totalmoda.report.client.SalesServiceClient;
import com.totalmoda.report.client.dto.SaleItemResponse;
import com.totalmoda.report.client.dto.SaleResponse;
import com.totalmoda.report.dto.DashboardResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final SalesServiceClient salesServiceClient;

    public DashboardResponse getDashboard() {
        List<SaleResponse> sales = salesServiceClient.getSales("COMPLETED", 0, 1000).content();

        Instant todayStart = LocalDate.now(ZoneOffset.UTC).atStartOfDay().toInstant(ZoneOffset.UTC);

        long totalCompletedSales = sales.size();
        BigDecimal totalRevenue = sales.stream()
                .map(s -> s.totalAmount() != null ? s.totalAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<SaleResponse> todaySales = sales.stream()
                .filter(s -> s.completedAt() != null && s.completedAt().isAfter(todayStart))
                .toList();
        long todaySalesCount = todaySales.size();
        BigDecimal todayRevenue = todaySales.stream()
                .map(s -> s.totalAmount() != null ? s.totalAmount() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new DashboardResponse(
                totalCompletedSales,
                totalRevenue,
                todaySalesCount,
                todayRevenue,
                buildTopProducts(sales)
        );
    }

    private List<DashboardResponse.TopProductEntry> buildTopProducts(List<SaleResponse> sales) {
        record Key(String productName, String sku) {}
        Map<Key, long[]> agg = new LinkedHashMap<>();

        for (SaleResponse sale : sales) {
            if (sale.items() == null) continue;
            for (SaleItemResponse item : sale.items()) {
                Key key = new Key(item.productName(), item.sku());
                agg.computeIfAbsent(key, k -> new long[2]);
                agg.get(key)[0] += item.quantity();
                agg.get(key)[1] += item.subtotal() != null ? item.subtotal().longValue() : 0;
            }
        }

        return agg.entrySet().stream()
                .sorted((a, b) -> Long.compare(b.getValue()[0], a.getValue()[0]))
                .limit(5)
                .map(e -> new DashboardResponse.TopProductEntry(
                        e.getKey().productName(),
                        e.getKey().sku(),
                        e.getValue()[0],
                        BigDecimal.valueOf(e.getValue()[1])
                ))
                .toList();
    }
}
