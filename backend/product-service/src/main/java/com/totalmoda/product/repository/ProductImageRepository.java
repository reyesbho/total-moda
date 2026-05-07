package com.totalmoda.product.repository;

import com.totalmoda.product.entity.ProductImage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.UUID;

public interface ProductImageRepository extends JpaRepository<ProductImage, UUID> {
    List<ProductImage> findAllByProductIdOrderByDisplayOrderAsc(UUID productId);

    @Modifying
    @Query("UPDATE ProductImage i SET i.primary = false WHERE i.product.id = :productId")
    void clearPrimaryForProduct(UUID productId);
}
