package com.totalmoda.product.repository;

import com.totalmoda.product.entity.Discount;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface DiscountRepository extends JpaRepository<Discount, Integer> {

    /** Todos los descuentos vigentes en {@code now}; se resuelven en memoria para listados del catálogo público. */
    @Query("""
            SELECT d FROM Discount d
            WHERE d.active = true
            AND (d.startsAt IS NULL OR d.startsAt <= :now)
            AND (d.endsAt IS NULL OR d.endsAt >= :now)
            """)
    List<Discount> findActiveAt(@Param("now") Instant now);

    @Query("""
            SELECT d FROM Discount d
            WHERE d.active = true
            AND (d.startsAt IS NULL OR d.startsAt <= :now)
            AND (d.endsAt IS NULL OR d.endsAt >= :now)
            AND (
                d.product.id = :productId
                OR d.subcategory.id = :subcategoryId
                OR d.category.id = :categoryId
                OR (d.product IS NULL AND d.subcategory IS NULL AND d.category IS NULL)
            )
            ORDER BY CASE
                WHEN d.product IS NOT NULL THEN 1
                WHEN d.subcategory IS NOT NULL THEN 2
                WHEN d.category IS NOT NULL THEN 3
                ELSE 4
            END
            """)
    List<Discount> findApplicableDiscounts(
            @Param("productId") UUID productId,
            @Param("subcategoryId") Integer subcategoryId,
            @Param("categoryId") Integer categoryId,
            @Param("now") Instant now
    );
}
