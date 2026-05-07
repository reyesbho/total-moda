package com.totalmoda.product.repository;

import com.totalmoda.product.entity.Brand;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BrandRepository extends JpaRepository<Brand, Integer> {
    List<Brand> findAllByOrderByNameAsc();
    boolean existsByNameIgnoreCase(String name);
}
