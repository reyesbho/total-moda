package com.totalmoda.customer.repository;

import com.totalmoda.customer.entity.Customer;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface CustomerRepository extends JpaRepository<Customer, UUID> {

    Optional<Customer> findByDocumentId(String documentId);

    // Locking pesimista — mismo patrón que StockRepository.findByVariantIdForUpdate
    // en inventory-service. Evita condiciones de carrera cuando dos cajeros
    // cargan/cobran al mismo cliente simultáneamente.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM Customer c WHERE c.id = :id")
    Optional<Customer> findByIdForUpdate(@Param("id") UUID id);

    @Query("""
            SELECT c FROM Customer c
            WHERE c.active = true
            AND (:search IS NULL
                 OR LOWER(c.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
                 OR c.documentId = :search)
            ORDER BY c.fullName
            """)
    Page<Customer> search(@Param("search") String search, Pageable pageable);
}
