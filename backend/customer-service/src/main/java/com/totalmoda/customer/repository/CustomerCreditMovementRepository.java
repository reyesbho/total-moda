package com.totalmoda.customer.repository;

import com.totalmoda.customer.entity.CreditMovementType;
import com.totalmoda.customer.entity.CustomerCreditMovement;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CustomerCreditMovementRepository extends JpaRepository<CustomerCreditMovement, UUID> {
    Page<CustomerCreditMovement> findAllByCustomerIdOrderByCreatedAtDesc(UUID customerId, Pageable pageable);
    List<CustomerCreditMovement> findAllBySaleId(UUID saleId);

    // Idempotencia: permite a CustomerCreditService.reverse() detectar si una
    // reversa para esta venta ya fue procesada (ej. reintento de Feign desde
    // sales-service) y evitar duplicar el movimiento.
    Optional<CustomerCreditMovement> findFirstByCustomerIdAndSaleIdAndMovementType(
            UUID customerId, UUID saleId, CreditMovementType movementType);
}
