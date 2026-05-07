package com.totalmoda.sales.repository;

import com.totalmoda.sales.entity.Sale;
import com.totalmoda.sales.entity.SaleStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface SaleRepository extends JpaRepository<Sale, UUID> {

    @Query("SELECT s FROM Sale s LEFT JOIN FETCH s.items WHERE s.id = :id")
    Optional<Sale> findByIdWithItems(@Param("id") UUID id);

    Page<Sale> findAllByCashierIdOrderByCreatedAtDesc(UUID cashierId, Pageable pageable);

    Page<Sale> findAllByStatusOrderByCreatedAtDesc(SaleStatus status, Pageable pageable);

    @Query("""
            SELECT s FROM Sale s
            WHERE s.status = :status
            AND s.createdAt BETWEEN :from AND :to
            ORDER BY s.createdAt DESC
            """)
    Page<Sale> findByStatusAndDateRange(
            @Param("status") SaleStatus status,
            @Param("from") Instant from,
            @Param("to") Instant to,
            Pageable pageable
    );
}
