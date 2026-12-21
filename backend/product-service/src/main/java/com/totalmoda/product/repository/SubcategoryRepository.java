package com.totalmoda.product.repository;

import com.totalmoda.product.entity.Subcategory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface SubcategoryRepository extends JpaRepository<Subcategory, Integer> {
    List<Subcategory> findAllByCategoryIdAndActiveTrue(Integer categoryId);
    List<Subcategory> findAllByActiveTrue();
    boolean existsByNameIgnoreCaseAndCategoryId(String name, Integer categoryId);

    /** Subcategorías activas (de categorías activas) que tienen al menos un producto activo. */
    @Query("""
            SELECT sc FROM Subcategory sc JOIN FETCH sc.category c
            WHERE sc.active = true AND c.active = true
            AND EXISTS (SELECT 1 FROM Product p WHERE p.subcategory = sc AND p.active = true)
            ORDER BY sc.name
            """)
    List<Subcategory> findPublicWithActiveProducts();
}
