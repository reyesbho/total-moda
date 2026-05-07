package com.totalmoda.product.repository;

import com.totalmoda.product.entity.Subcategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SubcategoryRepository extends JpaRepository<Subcategory, Integer> {
    List<Subcategory> findAllByCategoryIdAndActiveTrue(Integer categoryId);
    List<Subcategory> findAllByActiveTrue();
    boolean existsByNameIgnoreCaseAndCategoryId(String name, Integer categoryId);
}
