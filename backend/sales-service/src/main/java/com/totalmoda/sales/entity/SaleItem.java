package com.totalmoda.sales.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(schema = "sales", name = "sale_items")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SaleItem {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sale_id", nullable = false)
    private Sale sale;

    // Cross-service refs — no FK
    @Column(name = "variant_id", nullable = false, updatable = false)
    private UUID variantId;

    // Immutable snapshot fields
    @Column(name = "product_name", nullable = false, updatable = false, length = 200)
    private String productName;

    @Column(nullable = false, updatable = false, length = 100)
    private String sku;

    @Column(nullable = false, updatable = false, length = 20)
    private String size;

    @Column(nullable = false, updatable = false, length = 50)
    private String color;

    @Column(name = "unit_price", nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal unitPrice;

    @Column(name = "original_price", nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal originalPrice;

    @Column(name = "discount_name", updatable = false, length = 200)
    private String discountName;

    @Column(nullable = false)
    private int quantity;

    @Column(name = "subtotal", nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal subtotal;
}
