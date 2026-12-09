package com.totalmoda.product.repository;

import com.totalmoda.product.entity.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProductRepository extends JpaRepository<Product, UUID> {

    @Query("""
            SELECT p FROM Product p
            JOIN FETCH p.subcategory sc
            JOIN FETCH sc.category
            LEFT JOIN FETCH p.brand
            WHERE p.id = :id
            """)
    Optional<Product> findByIdWithDetails(@Param("id") UUID id);

    /**
     * Catálogo público. {@code filterVariants=false} omite el filtro de talla/color; cuando es true,
     * debe existir una variante activa que cumpla ambos (sizes/colors vacíos se pasan como lista dummy
     * junto con su flag en false, porque JPQL no admite "lista IS NULL").
     */
    @Query(value = """
            SELECT p FROM Product p
            JOIN FETCH p.subcategory sc
            JOIN FETCH sc.category c
            LEFT JOIN FETCH p.brand b
            WHERE p.active = true
            AND (:subcategoryId IS NULL OR sc.id = :subcategoryId)
            AND (:categoryId IS NULL OR c.id = :categoryId)
            AND (:brandId IS NULL OR b.id = :brandId)
            AND (:search IS NULL OR LOWER(p.name) LIKE :search ESCAPE '\\' OR LOWER(b.name) LIKE :search ESCAPE '\\' OR LOWER(sc.name) LIKE :search ESCAPE '\\')
            AND (:minPrice IS NULL OR p.basePrice >= :minPrice)
            AND (:maxPrice IS NULL OR p.basePrice <= :maxPrice)
            AND (:filterVariants = false OR EXISTS (
                SELECT 1 FROM Variant v
                WHERE v.product = p AND v.active = true
                AND (:filterSizes = false OR v.size IN :sizes)
                AND (:filterColors = false OR v.color IN :colors)
            ))
            """,
            countQuery = """
            SELECT COUNT(p) FROM Product p
            JOIN p.subcategory sc
            JOIN sc.category c
            LEFT JOIN p.brand b
            WHERE p.active = true
            AND (:subcategoryId IS NULL OR sc.id = :subcategoryId)
            AND (:categoryId IS NULL OR c.id = :categoryId)
            AND (:brandId IS NULL OR b.id = :brandId)
            AND (:search IS NULL OR LOWER(p.name) LIKE :search ESCAPE '\\' OR LOWER(b.name) LIKE :search ESCAPE '\\' OR LOWER(sc.name) LIKE :search ESCAPE '\\')
            AND (:minPrice IS NULL OR p.basePrice >= :minPrice)
            AND (:maxPrice IS NULL OR p.basePrice <= :maxPrice)
            AND (:filterVariants = false OR EXISTS (
                SELECT 1 FROM Variant v
                WHERE v.product = p AND v.active = true
                AND (:filterSizes = false OR v.size IN :sizes)
                AND (:filterColors = false OR v.color IN :colors)
            ))
            """)
    Page<Product> findPublicProducts(
            @Param("subcategoryId") Integer subcategoryId,
            @Param("categoryId") Integer categoryId,
            @Param("brandId") Integer brandId,
            @Param("search") String search,
            @Param("minPrice") BigDecimal minPrice,
            @Param("maxPrice") BigDecimal maxPrice,
            @Param("filterVariants") boolean filterVariants,
            @Param("filterSizes") boolean filterSizes,
            @Param("sizes") Collection<String> sizes,
            @Param("filterColors") boolean filterColors,
            @Param("colors") Collection<String> colors,
            Pageable pageable
    );

    /** [min, max] de basePrice entre productos activos. */
    @Query("SELECT MIN(p.basePrice), MAX(p.basePrice) FROM Product p WHERE p.active = true")
    List<Object[]> findActivePriceRange();

    @Query("""
            SELECT p FROM Product p
            JOIN FETCH p.subcategory
            LEFT JOIN FETCH p.brand
            """)
    Page<Product> findAllWithAssociations(Pageable pageable);

    Page<Product> findAllBySubcategoryId(Integer subcategoryId, Pageable pageable);

    Page<Product> findAll(Pageable pageable);
}
