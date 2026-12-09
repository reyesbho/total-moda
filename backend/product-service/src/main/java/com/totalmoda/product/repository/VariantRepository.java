package com.totalmoda.product.repository;

import com.totalmoda.product.entity.Variant;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface VariantRepository extends JpaRepository<Variant, UUID> {
    @EntityGraph(attributePaths = "product")
    List<Variant> findAllByProductIdAndActiveTrue(UUID productId);

    @EntityGraph(attributePaths = "product")
    List<Variant> findAllByProductId(UUID productId);

    @EntityGraph(attributePaths = "product")
    Optional<Variant> findBySku(String sku);

    @EntityGraph(attributePaths = "product")
    Optional<Variant> findById(UUID id);

    boolean existsBySku(String sku);

    @EntityGraph(attributePaths = "product")
    Optional<Variant> findByBarcode(String barcode);

    boolean existsByBarcode(String barcode);

    // JOIN explícito necesario para filtrar por campos de Product dentro de Pageable;
    // @EntityGraph no es compatible con paginación cuando hay colecciones en el grafo.
    @Query("""
            SELECT v FROM Variant v
            JOIN FETCH v.product p
            WHERE v.active = true
              AND p.active = true
              AND LOWER(p.name) LIKE LOWER(CONCAT('%', :productName, '%'))
            """)
    Page<Variant> searchActiveByProductName(@Param("productName") String productName, Pageable pageable);

    @Query("SELECT DISTINCT v.size FROM Variant v WHERE v.active = true AND v.product.active = true")
    List<String> findDistinctPublicSizes();

    @Query("SELECT DISTINCT v.color FROM Variant v WHERE v.active = true AND v.product.active = true ORDER BY v.color")
    List<String> findDistinctPublicColors();

    /**
     * Búsqueda para la consulta de inventario: nombre de producto o SKU (contiene, sin distinguir
     * mayúsculas) o código de barras exacto. Incluye variantes y productos inactivos porque el
     * inventario también los lista. {@code pattern} debe venir con comodines LIKE ya escapados.
     */
    @Query(value = """
            SELECT v FROM Variant v JOIN FETCH v.product p
            WHERE LOWER(p.name) LIKE :pattern ESCAPE '\\'
               OR LOWER(v.sku) LIKE :pattern ESCAPE '\\'
               OR v.barcode = :exact
            ORDER BY p.name, v.sku
            """,
            countQuery = """
            SELECT COUNT(v) FROM Variant v JOIN v.product p
            WHERE LOWER(p.name) LIKE :pattern ESCAPE '\\'
               OR LOWER(v.sku) LIKE :pattern ESCAPE '\\'
               OR v.barcode = :exact
            """)
    Page<Variant> searchForInventory(@Param("pattern") String pattern, @Param("exact") String exact, Pageable pageable);
}
