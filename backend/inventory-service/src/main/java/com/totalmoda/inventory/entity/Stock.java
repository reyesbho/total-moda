package com.totalmoda.inventory.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(schema = "inventory", name = "stocks")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Stock {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    // No FK — cross-service reference
    @Column(name = "variant_id", nullable = false, unique = true)
    private UUID variantId;

    @Column(nullable = false)
    @Builder.Default
    private int quantity = 0;

    @Column(name = "updated_at", nullable = false)
    @UpdateTimestamp
    private Instant updatedAt;

    @Version
    private Long version;
}
