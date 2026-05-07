package com.totalmoda.product.repository;

import com.totalmoda.product.entity.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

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

    @Query("""
            SELECT p FROM Product p
            JOIN FETCH p.subcategory sc
            JOIN FETCH sc.category
            LEFT JOIN FETCH p.brand
            WHERE p.active = true
            AND (:subcategoryId IS NULL OR sc.id = :subcategoryId)
            AND (:categoryId IS NULL OR sc.category.id = :categoryId)
            AND (:brandId IS NULL OR p.brand.id = :brandId)
            AND (:search IS NULL OR LOWER(p.name) LIKE :search)
            """)
    Page<Product> findPublicProducts(
            @Param("subcategoryId") Integer subcategoryId,
            @Param("categoryId") Integer categoryId,
            @Param("brandId") Integer brandId,
            @Param("search") String search,
            Pageable pageable
    );

    @Query("""
            SELECT p FROM Product p
            JOIN FETCH p.subcategory
            LEFT JOIN FETCH p.brand
            """)
    Page<Product> findAllWithAssociations(Pageable pageable);

    Page<Product> findAllBySubcategoryId(Integer subcategoryId, Pageable pageable);

    Page<Product> findAll(Pageable pageable);
}
