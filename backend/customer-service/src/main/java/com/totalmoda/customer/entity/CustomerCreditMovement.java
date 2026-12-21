package com.totalmoda.customer.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/**
 * Ledger inmutable de movimientos de crédito de un cliente — mismo patrón de
 * auditoría que {@code inventory.inventory_entries}: nunca se actualiza ni
 * borra una fila, solo se insertan nuevos movimientos. El saldo actual del
 * cliente ({@link Customer#getCurrentBalance()}) es un cache derivado de
 * este ledger, no la fuente de verdad.
 */
@Entity
@Table(schema = "customers", name = "customer_credit_movements")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CustomerCreditMovement {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    // FK lógica — sin FK física (mismo patrón cross-schema del proyecto)
    @Column(name = "customer_id", nullable = false, updatable = false)
    private UUID customerId;

    @Enumerated(EnumType.STRING)
    @Column(name = "movement_type", nullable = false, updatable = false, length = 10)
    private CreditMovementType movementType;

    // Siempre positivo; el signo efectivo sobre el saldo lo determina movementType
    @Column(nullable = false, updatable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    // UUID de la venta en sales-service que originó el cargo (nullable para PAYMENT/ADJUSTMENT)
    @Column(name = "sale_id", updatable = false)
    private UUID saleId;

    @Column(name = "reference_note", updatable = false, length = 500)
    private String referenceNote;

    @Column(name = "created_by", nullable = false, updatable = false)
    private UUID createdBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    @CreationTimestamp
    private Instant createdAt;
}
