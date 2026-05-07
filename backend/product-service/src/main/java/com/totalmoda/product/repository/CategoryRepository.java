package com.totalmoda.product.repository;

import com.totalmoda.product.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CategoryRepository extends JpaRepository<Category, Integer> {
    List<Category> findAllByActiveTrue();
    boolean existsByNameIgnoreCase(String name);
}
