package com.totalmoda.customer.service;

import com.totalmoda.customer.dto.request.CreditAdjustmentRequest;
import com.totalmoda.customer.dto.request.CreditChargeRequest;
import com.totalmoda.customer.dto.request.CreditPaymentRequest;
import com.totalmoda.customer.dto.request.CreditReversalRequest;
import com.totalmoda.customer.dto.response.CreditMovementResponse;
import com.totalmoda.customer.dto.response.CreditReversalResponse;
import com.totalmoda.customer.dto.response.CustomerBalanceResponse;
import com.totalmoda.customer.entity.CreditMovementType;
import com.totalmoda.customer.entity.Customer;
import com.totalmoda.customer.entity.CustomerCreditMovement;
import com.totalmoda.customer.exception.InsufficientCreditException;
import com.totalmoda.customer.exception.InvalidCreditOperationException;
import com.totalmoda.customer.exception.ResourceNotFoundException;
import com.totalmoda.customer.repository.CustomerCreditMovementRepository;
import com.totalmoda.customer.repository.CustomerRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

/**
 * Maneja el ledger inmutable de movimientos de crédito ("fiado") y el saldo
 * derivado cacheado en {@link Customer#getCurrentBalance()}.
 *
 * Locking: cada operación (charge/payment/adjustment) toma un
 * PESSIMISTIC_WRITE sobre la fila del Customer antes de leer el saldo,
 * validar, insertar el movimiento y actualizar el cache — mismo patrón que
 * StockService en inventory-service usa sobre Stock con
 * findByVariantIdForUpdate. Esto evita condiciones de carrera cuando dos
 * cajeros cargan/cobran al mismo cliente simultáneamente.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class CustomerCreditService {

    private final CustomerRepository customerRepository;
    private final CustomerCreditMovementRepository movementRepository;

    @Transactional
    public CreditMovementResponse charge(UUID customerId, CreditChargeRequest request, UUID createdBy) {
        Customer customer = lockCustomerOrThrow(customerId);
        requireActive(customer);

        BigDecimal newBalance = customer.getCurrentBalance().add(request.getAmount());
        if (customer.getCreditLimit() != null && newBalance.compareTo(customer.getCreditLimit()) > 0) {
            throw new InsufficientCreditException(
                    customerId,
                    request.getAmount(),
                    customer.getCreditLimit().subtract(customer.getCurrentBalance()));
        }

        CustomerCreditMovement movement = CustomerCreditMovement.builder()
                .customerId(customerId)
                .movementType(CreditMovementType.CHARGE)
                .amount(request.getAmount())
                .saleId(request.getSaleId())
                .createdBy(createdBy)
                .build();
        // saveAndFlush: @CreationTimestamp only populates the in-memory entity
        // when Hibernate executes the INSERT, which a plain save() defers until
        // commit — without the flush, createdAt would be null in this response.
        movement = movementRepository.saveAndFlush(movement);

        customer.setCurrentBalance(newBalance);
        customerRepository.save(customer);

        log.info("Credit charge: customerId={}, saleId={}, amount={}, newBalance={}",
                customerId, request.getSaleId(), request.getAmount(), newBalance);
        return CreditMovementResponse.from(movement);
    }

    @Transactional
    public CreditMovementResponse registerPayment(UUID customerId, CreditPaymentRequest request, UUID createdBy) {
        Customer customer = lockCustomerOrThrow(customerId);

        if (request.getAmount().compareTo(customer.getCurrentBalance()) > 0) {
            throw new InvalidCreditOperationException(
                    "Payment amount (" + request.getAmount() + ") exceeds current balance ("
                            + customer.getCurrentBalance() + ") for customer " + customerId);
        }

        BigDecimal newBalance = customer.getCurrentBalance().subtract(request.getAmount());

        CustomerCreditMovement movement = CustomerCreditMovement.builder()
                .customerId(customerId)
                .movementType(CreditMovementType.PAYMENT)
                .amount(request.getAmount())
                .referenceNote(request.getReferenceNote())
                .createdBy(createdBy)
                .build();
        movement = movementRepository.saveAndFlush(movement);

        customer.setCurrentBalance(newBalance);
        customerRepository.save(customer);

        log.info("Credit payment: customerId={}, amount={}, newBalance={}",
                customerId, request.getAmount(), newBalance);
        return CreditMovementResponse.from(movement);
    }

    @Transactional
    public CreditMovementResponse adjust(UUID customerId, CreditAdjustmentRequest request, UUID createdBy) {
        Customer customer = lockCustomerOrThrow(customerId);

        BigDecimal newBalance = customer.getCurrentBalance().add(request.getAmount());
        if (newBalance.compareTo(BigDecimal.ZERO) < 0) {
            throw new InvalidCreditOperationException(
                    "Adjustment would result in a negative balance for customer " + customerId);
        }

        CustomerCreditMovement movement = CustomerCreditMovement.builder()
                .customerId(customerId)
                .movementType(CreditMovementType.ADJUSTMENT)
                .amount(request.getAmount())
                .referenceNote(request.getReferenceNote())
                .createdBy(createdBy)
                .build();
        movement = movementRepository.saveAndFlush(movement);

        customer.setCurrentBalance(newBalance);
        customerRepository.save(customer);

        log.info("Credit adjustment: customerId={}, amount={}, newBalance={}",
                customerId, request.getAmount(), newBalance);
        return CreditMovementResponse.from(movement);
    }

    /**
     * Reversa (total o parcial) del cargo de una venta a crédito cuando se
     * devuelve la venta. Fórmula acordada con el usuario:
     *   reversedAmount = min(request.amount, customer.currentBalance)   — se anula del saldo
     *   refundAmount   = request.amount - reversedAmount                — ya pagado, se reembolsa en efectivo
     *
     * Casos límite: si el cliente no había abonado nada, reversedAmount ==
     * request.amount y refundAmount == 0 (comportamiento equivalente a
     * simplemente cancelar el cargo). Si ya había pagado todo
     * (currentBalance == 0), reversedAmount == 0 y refundAmount ==
     * request.amount completo — no se crea movimiento en el ledger porque no
     * queda nada que anular.
     *
     * Idempotencia: si sales-service reintenta la llamada Feign (ej. timeout
     * en la respuesta original pero el cargo ya se procesó), no se duplica el
     * movimiento — se reconstruye la respuesta a partir del REVERSAL ya
     * persistido para ese customerId+saleId. El refundAmount se recalcula
     * contra el monto ya reversado (determinístico), no contra el balance
     * actual, porque el balance puede haber cambiado por operaciones
     * posteriores no relacionadas.
     */
    @Transactional
    public CreditReversalResponse reverse(UUID customerId, CreditReversalRequest request, UUID createdBy) {
        Customer customer = lockCustomerOrThrow(customerId);

        Optional<CustomerCreditMovement> existing = movementRepository
                .findFirstByCustomerIdAndSaleIdAndMovementType(
                        customerId, request.getSaleId(), CreditMovementType.REVERSAL);
        if (existing.isPresent()) {
            CustomerCreditMovement movement = existing.get();
            BigDecimal refundAmount = request.getAmount().subtract(movement.getAmount());
            log.warn("Credit reversal already processed for customerId={}, saleId={} — "
                            + "returning existing result (idempotent replay).",
                    customerId, request.getSaleId());
            return new CreditReversalResponse(
                    customerId, request.getSaleId(), movement.getAmount(), refundAmount,
                    customer.getCurrentBalance(), movement.getId());
        }

        BigDecimal reversedAmount = request.getAmount().min(customer.getCurrentBalance());
        BigDecimal refundAmount = request.getAmount().subtract(reversedAmount);

        UUID movementId = null;
        BigDecimal newBalance = customer.getCurrentBalance();
        if (reversedAmount.compareTo(BigDecimal.ZERO) > 0) {
            CustomerCreditMovement movement = CustomerCreditMovement.builder()
                    .customerId(customerId)
                    .movementType(CreditMovementType.REVERSAL)
                    .amount(reversedAmount)
                    .saleId(request.getSaleId())
                    .createdBy(createdBy)
                    .build();
            movementRepository.save(movement);
            movementId = movement.getId();

            newBalance = customer.getCurrentBalance().subtract(reversedAmount);
            customer.setCurrentBalance(newBalance);
            customerRepository.save(customer);
        }

        log.info("Credit reversal: customerId={}, saleId={}, reversedAmount={}, refundAmount={}, newBalance={}",
                customerId, request.getSaleId(), reversedAmount, refundAmount, newBalance);
        return new CreditReversalResponse(
                customerId, request.getSaleId(), reversedAmount, refundAmount, newBalance, movementId);
    }

    @Transactional(readOnly = true)
    public CustomerBalanceResponse getBalance(UUID customerId) {
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + customerId));
        BigDecimal available = customer.getCreditLimit() != null
                ? customer.getCreditLimit().subtract(customer.getCurrentBalance())
                : null;
        return new CustomerBalanceResponse(
                customer.getId(), customer.getCurrentBalance(), customer.getCreditLimit(), available);
    }

    @Transactional(readOnly = true)
    public Page<CreditMovementResponse> getMovements(UUID customerId, Pageable pageable) {
        return movementRepository.findAllByCustomerIdOrderByCreatedAtDesc(customerId, pageable)
                .map(CreditMovementResponse::from);
    }

    private Customer lockCustomerOrThrow(UUID customerId) {
        return customerRepository.findByIdForUpdate(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found: " + customerId));
    }

    private void requireActive(Customer customer) {
        if (!customer.isActive()) {
            throw new InvalidCreditOperationException("Customer " + customer.getId() + " is not active");
        }
    }
}
