package com.totalmoda.customer.service;

import com.totalmoda.customer.dto.request.CreditAdjustmentRequest;
import com.totalmoda.customer.dto.request.CreditChargeRequest;
import com.totalmoda.customer.dto.request.CreditPaymentRequest;
import com.totalmoda.customer.dto.request.CreditReversalRequest;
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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CustomerCreditServiceTest {

    @Mock
    private CustomerRepository customerRepository;
    @Mock
    private CustomerCreditMovementRepository movementRepository;

    @InjectMocks
    private CustomerCreditService creditService;

    private UUID customerId;
    private UUID createdBy;
    private Customer customer;

    @BeforeEach
    void setUp() {
        customerId = UUID.randomUUID();
        createdBy = UUID.randomUUID();
        customer = Customer.builder()
                .id(customerId)
                .fullName("Maria Perez")
                .active(true)
                .creditLimit(new BigDecimal("500.00"))
                .currentBalance(BigDecimal.ZERO)
                .build();
    }

    @Test
    void charge_withinLimit_increasesBalance() {
        UUID saleId = UUID.randomUUID();
        when(customerRepository.findByIdForUpdate(customerId)).thenReturn(Optional.of(customer));
        when(customerRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(movementRepository.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));

        CreditChargeRequest request = new CreditChargeRequest();
        request.setSaleId(saleId);
        request.setAmount(new BigDecimal("150.00"));

        creditService.charge(customerId, request, createdBy);

        assertThat(customer.getCurrentBalance()).isEqualByComparingTo("150.00");
    }

    @Test
    void charge_exceedsCreditLimit_throwsInsufficientCredit() {
        customer.setCurrentBalance(new BigDecimal("450.00"));
        when(customerRepository.findByIdForUpdate(customerId)).thenReturn(Optional.of(customer));

        CreditChargeRequest request = new CreditChargeRequest();
        request.setSaleId(UUID.randomUUID());
        request.setAmount(new BigDecimal("100.00"));

        assertThatThrownBy(() -> creditService.charge(customerId, request, createdBy))
                .isInstanceOf(InsufficientCreditException.class);
    }

    @Test
    void charge_inactiveCustomer_throwsInvalidOperation() {
        customer.setActive(false);
        when(customerRepository.findByIdForUpdate(customerId)).thenReturn(Optional.of(customer));

        CreditChargeRequest request = new CreditChargeRequest();
        request.setSaleId(UUID.randomUUID());
        request.setAmount(new BigDecimal("10.00"));

        assertThatThrownBy(() -> creditService.charge(customerId, request, createdBy))
                .isInstanceOf(InvalidCreditOperationException.class);
    }

    @Test
    void charge_customerNotFound_throwsResourceNotFound() {
        when(customerRepository.findByIdForUpdate(customerId)).thenReturn(Optional.empty());

        CreditChargeRequest request = new CreditChargeRequest();
        request.setSaleId(UUID.randomUUID());
        request.setAmount(new BigDecimal("10.00"));

        assertThatThrownBy(() -> creditService.charge(customerId, request, createdBy))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void registerPayment_reducesBalance() {
        customer.setCurrentBalance(new BigDecimal("200.00"));
        when(customerRepository.findByIdForUpdate(customerId)).thenReturn(Optional.of(customer));
        when(customerRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(movementRepository.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));

        CreditPaymentRequest request = new CreditPaymentRequest();
        request.setAmount(new BigDecimal("80.00"));

        creditService.registerPayment(customerId, request, createdBy);

        assertThat(customer.getCurrentBalance()).isEqualByComparingTo("120.00");
    }

    @Test
    void registerPayment_exceedsBalance_throwsInvalidOperation() {
        customer.setCurrentBalance(new BigDecimal("50.00"));
        when(customerRepository.findByIdForUpdate(customerId)).thenReturn(Optional.of(customer));

        CreditPaymentRequest request = new CreditPaymentRequest();
        request.setAmount(new BigDecimal("80.00"));

        assertThatThrownBy(() -> creditService.registerPayment(customerId, request, createdBy))
                .isInstanceOf(InvalidCreditOperationException.class)
                .hasMessageContaining("exceeds current balance");
    }

    @Test
    void adjust_negativeAmountBeyondBalance_throwsInvalidOperation() {
        customer.setCurrentBalance(new BigDecimal("30.00"));
        when(customerRepository.findByIdForUpdate(customerId)).thenReturn(Optional.of(customer));

        CreditAdjustmentRequest request = new CreditAdjustmentRequest();
        request.setAmount(new BigDecimal("-50.00"));
        request.setReferenceNote("Condonacion parcial");

        assertThatThrownBy(() -> creditService.adjust(customerId, request, createdBy))
                .isInstanceOf(InvalidCreditOperationException.class);
    }

    @Test
    void adjust_validNegativeAmount_reducesBalance() {
        customer.setCurrentBalance(new BigDecimal("100.00"));
        when(customerRepository.findByIdForUpdate(customerId)).thenReturn(Optional.of(customer));
        when(customerRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(movementRepository.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));

        CreditAdjustmentRequest request = new CreditAdjustmentRequest();
        request.setAmount(new BigDecimal("-40.00"));
        request.setReferenceNote("Correccion de error de cobro");

        creditService.adjust(customerId, request, createdBy);

        assertThat(customer.getCurrentBalance()).isEqualByComparingTo("60.00");
    }

    @Test
    void getBalance_computesAvailableCredit() {
        customer.setCurrentBalance(new BigDecimal("120.00"));
        when(customerRepository.findById(customerId)).thenReturn(Optional.of(customer));

        CustomerBalanceResponse response = creditService.getBalance(customerId);

        assertThat(response.currentBalance()).isEqualByComparingTo("120.00");
        assertThat(response.availableCredit()).isEqualByComparingTo("380.00");
    }

    // ---- reverse() — devolución de venta a crédito ----
    // Fórmula: reversedAmount = min(amount, currentBalance); refundAmount = amount - reversedAmount

    @Test
    void reverse_noPriorPayments_reversesFullAmountNoRefund() {
        UUID saleId = UUID.randomUUID();
        customer.setCurrentBalance(new BigDecimal("100.00")); // nada abonado aun
        when(customerRepository.findByIdForUpdate(customerId)).thenReturn(Optional.of(customer));
        when(movementRepository.findFirstByCustomerIdAndSaleIdAndMovementType(
                customerId, saleId, CreditMovementType.REVERSAL)).thenReturn(Optional.empty());
        when(customerRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(movementRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        CreditReversalRequest request = new CreditReversalRequest();
        request.setSaleId(saleId);
        request.setAmount(new BigDecimal("100.00"));

        CreditReversalResponse response = creditService.reverse(customerId, request, createdBy);

        assertThat(response.reversedAmount()).isEqualByComparingTo("100.00");
        assertThat(response.refundAmount()).isEqualByComparingTo("0.00");
        assertThat(response.newBalance()).isEqualByComparingTo("0.00");
        assertThat(customer.getCurrentBalance()).isEqualByComparingTo("0.00");
    }

    @Test
    void reverse_partialPayment_reversesRemainingAndRefundsPaidPortion() {
        UUID saleId = UUID.randomUUID();
        customer.setCurrentBalance(new BigDecimal("40.00")); // abono $60 de $100 -> queda $40
        when(customerRepository.findByIdForUpdate(customerId)).thenReturn(Optional.of(customer));
        when(movementRepository.findFirstByCustomerIdAndSaleIdAndMovementType(
                customerId, saleId, CreditMovementType.REVERSAL)).thenReturn(Optional.empty());
        when(customerRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(movementRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        CreditReversalRequest request = new CreditReversalRequest();
        request.setSaleId(saleId);
        request.setAmount(new BigDecimal("100.00"));

        CreditReversalResponse response = creditService.reverse(customerId, request, createdBy);

        assertThat(response.reversedAmount()).isEqualByComparingTo("40.00");
        assertThat(response.refundAmount()).isEqualByComparingTo("60.00");
        assertThat(response.newBalance()).isEqualByComparingTo("0.00");
        assertThat(customer.getCurrentBalance()).isEqualByComparingTo("0.00");
    }

    @Test
    void reverse_fullyPaid_noLedgerMovementFullRefund() {
        UUID saleId = UUID.randomUUID();
        customer.setCurrentBalance(BigDecimal.ZERO); // ya pago todo antes de la devolucion
        when(customerRepository.findByIdForUpdate(customerId)).thenReturn(Optional.of(customer));
        when(movementRepository.findFirstByCustomerIdAndSaleIdAndMovementType(
                customerId, saleId, CreditMovementType.REVERSAL)).thenReturn(Optional.empty());

        CreditReversalRequest request = new CreditReversalRequest();
        request.setSaleId(saleId);
        request.setAmount(new BigDecimal("100.00"));

        CreditReversalResponse response = creditService.reverse(customerId, request, createdBy);

        assertThat(response.reversedAmount()).isEqualByComparingTo("0.00");
        assertThat(response.refundAmount()).isEqualByComparingTo("100.00");
        assertThat(response.movementId()).isNull();
        verify(movementRepository, never()).save(any());
        verify(customerRepository, never()).save(any());
    }

    @Test
    void reverse_idempotentReplay_doesNotDuplicateMovement() {
        UUID saleId = UUID.randomUUID();
        UUID existingMovementId = UUID.randomUUID();
        customer.setCurrentBalance(new BigDecimal("0.00")); // ya cambio desde la reversa original
        CustomerCreditMovement existingReversal = CustomerCreditMovement.builder()
                .id(existingMovementId)
                .customerId(customerId)
                .movementType(CreditMovementType.REVERSAL)
                .amount(new BigDecimal("40.00"))
                .saleId(saleId)
                .createdBy(createdBy)
                .build();
        when(customerRepository.findByIdForUpdate(customerId)).thenReturn(Optional.of(customer));
        when(movementRepository.findFirstByCustomerIdAndSaleIdAndMovementType(
                customerId, saleId, CreditMovementType.REVERSAL)).thenReturn(Optional.of(existingReversal));

        CreditReversalRequest request = new CreditReversalRequest();
        request.setSaleId(saleId);
        request.setAmount(new BigDecimal("100.00"));

        CreditReversalResponse response = creditService.reverse(customerId, request, createdBy);

        assertThat(response.reversedAmount()).isEqualByComparingTo("40.00");
        assertThat(response.refundAmount()).isEqualByComparingTo("60.00");
        assertThat(response.movementId()).isEqualTo(existingMovementId);
        verify(movementRepository, never()).save(any());
        verify(customerRepository, never()).save(any());
    }
}
