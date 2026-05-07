package com.totalmoda.report.service;

import com.totalmoda.report.client.SalesServiceClient;
import com.totalmoda.report.client.dto.SaleItemResponse;
import com.totalmoda.report.client.dto.SaleResponse;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.streaming.SXSSFWorkbook;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.util.*;

@Service
@RequiredArgsConstructor
public class ExcelReportService {

    private final SalesServiceClient salesServiceClient;

    public byte[] generateSalesReport() throws IOException {
        var page = salesServiceClient.getSales("COMPLETED", 0, 1000);
        List<SaleResponse> sales = page.content();

        try (SXSSFWorkbook wb = new SXSSFWorkbook(100)) {
            Sheet sheet = wb.createSheet("Ventas");
            CellStyle headerStyle = createHeaderStyle(wb);

            Row header = sheet.createRow(0);
            String[] cols = {"ID", "Cajero", "Método Pago", "Total", "Completado"};
            for (int i = 0; i < cols.length; i++) {
                Cell cell = header.createCell(i);
                cell.setCellValue(cols[i]);
                cell.setCellStyle(headerStyle);
            }

            int rowNum = 1;
            for (SaleResponse sale : sales) {
                Row row = sheet.createRow(rowNum++);
                row.createCell(0).setCellValue(sale.id().toString());
                row.createCell(1).setCellValue(sale.cashierId().toString());
                row.createCell(2).setCellValue(sale.paymentMethod());
                row.createCell(3).setCellValue(sale.totalAmount() != null ? sale.totalAmount().doubleValue() : 0);
                row.createCell(4).setCellValue(sale.completedAt() != null ? sale.completedAt().toString() : "");
            }

            return toBytes(wb);
        }
    }

    public byte[] generateTopProductsReport() throws IOException {
        var page = salesServiceClient.getSales("COMPLETED", 0, 1000);
        List<SaleResponse> sales = page.content();

        Map<String, long[]> skuSales = new LinkedHashMap<>();
        for (SaleResponse sale : sales) {
            if (sale.items() == null) continue;
            for (SaleItemResponse item : sale.items()) {
                skuSales.computeIfAbsent(item.sku() + " - " + item.productName(), k -> new long[]{0, 0});
                skuSales.get(item.sku() + " - " + item.productName())[0] += item.quantity();
                skuSales.get(item.sku() + " - " + item.productName())[1] +=
                        item.subtotal() != null ? item.subtotal().longValue() : 0;
            }
        }

        try (SXSSFWorkbook wb = new SXSSFWorkbook(100)) {
            Sheet sheet = wb.createSheet("Top Productos");
            CellStyle headerStyle = createHeaderStyle(wb);

            Row header = sheet.createRow(0);
            String[] cols = {"Producto / SKU", "Unidades Vendidas", "Total Recaudado"};
            for (int i = 0; i < cols.length; i++) {
                Cell cell = header.createCell(i);
                cell.setCellValue(cols[i]);
                cell.setCellStyle(headerStyle);
            }

            int rowNum = 1;
            var sorted = skuSales.entrySet().stream()
                    .sorted((a, b) -> Long.compare(b.getValue()[0], a.getValue()[0]))
                    .toList();

            for (var entry : sorted) {
                Row row = sheet.createRow(rowNum++);
                row.createCell(0).setCellValue(entry.getKey());
                row.createCell(1).setCellValue(entry.getValue()[0]);
                row.createCell(2).setCellValue(entry.getValue()[1]);
            }

            return toBytes(wb);
        }
    }

    private CellStyle createHeaderStyle(Workbook wb) {
        CellStyle style = wb.createCellStyle();
        Font font = wb.createFont();
        font.setBold(true);
        style.setFont(font);
        style.setFillForegroundColor(IndexedColors.GREY_25_PERCENT.getIndex());
        style.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        return style;
    }

    private byte[] toBytes(SXSSFWorkbook wb) throws IOException {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        wb.write(baos);
        return baos.toByteArray();
    }
}
