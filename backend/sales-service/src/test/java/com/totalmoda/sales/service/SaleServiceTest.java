package com.totalmoda.sales.service;

import com.totalmoda.sales.client.CustomerServiceClient;
import com.totalmoda.sales.client.InventoryServiceClient;
import com.totalmoda.sales.client.ProductServiceClient;
import com.totalmoda.sales.client.dto.CreditChargeRequest;
import com.totalmoda.sales.client.dto.CreditReversalRequest;
import com.totalmoda.sales.client.dto.CreditReversalResponse;
import com.totalmoda.sales.client.dto.ResolvedPriceResponse;
import com.totalmoda.sales.client.dto.StockDecrementRequest;
import com.totalmoda.sales.client.dto.StockIncrementRequest;
import com.totalmoda.sales.client.dto.VariantDetailResponse;
import com.totalmoda.sales.dto.request.AddSaleItemRequest;
import com.totalmoda.sales.dto.request.CreateSaleRequest;
import com.totalmoda.sales.dto.response.SaleResponse;
import com.totalmoda.sales.entity.*;
import com.totalmoda.sales.exception.InvalidSaleStateException;
import com.totalmoda.sales.exception.ResourceNotFoundException;
import com.totalmoda.sales.repository.SaleRepository;
import feign.FeignException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SaleServiceTest {

    @Mock
    private SaleRepository saleRepository;
    @Mock
    private ProductServiceClient productServiceClient;
    @Mock
    private InventoryServiceClient inventoryServiceClient;
    @Mock
    private CustomerServiceClient customerServiceClient;

    @InjectMocks
    private SaleService saleService;

    private UUID cashierId;
    private UUID saleId;
    private Sale draftSale;

    @BeforeEach
    void setUp() {
        cashierId = UUID.randomUUID();
        saleId = UUID.randomUUID();
        draftSale = Sale.builder()
                .id(saleId)
                .cashierId(cashierId)
                .paymentMethod(PaymentMethod.CASH)
                .status(SaleStatus.DRAFT)
                .build();
    }

    @Test
    void create_returnsDraftSale() {
        CreateSaleRequest request = new CreateSaleRequest();
        request.setPaymentMethod(PaymentMethod.CASH);
        when(saleRepository.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));

        SaleResponse response = saleService.create(request, cashierId);

        assertThat(response.status()).isEqualTo(SaleStatus.DRAFT);
        assertThat(response.cashierId()).isEqualTo(cashierId);
    }

    @Test
    void addItem_buildsSaleItemFromProductServiceResponse() {
        UUID variantId = UUID.randomUUID();
        when(saleRepository.findByIdForUpdate(saleId)).thenReturn(Optional.of(draftSale));
        when(productServiceClient.getVariant(variantId)).thenReturn(
                new VariantDetailResponse(variantId, UUID.randomUUID(), "Blusa Floral",
                        "M", "Azul", "SKU-001", new BigDecimal("90.00"), true));
        when(productServiceClient.resolvePrice(variantId)).thenReturn(
                new ResolvedPriceResponse(variantId, "SKU-001",
                        new BigDecimal("100.00"), new BigDecimal("90.00"), "10% Off", "PERCENTAGE"));
        when(saleRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        AddSaleItemRequest request = new AddSaleItemRequest();
        request.setVariantId(variantId);
        request.setQuantity(2);

        SaleResponse response = saleService.addItem(saleId, request);

        assertThat(response.items()).hasSize(1);
        assertThat(response.items().get(0).unitPrice()).isEqualByComparingTo("90.00");
        assertThat(response.items().get(0).subtotal()).isEqualByComparingTo("180.00");
        assertThat(response.items().get(0).discountName()).isEqualTo("10% Off");
    }

    @Test
    void complete_emptyItems_throwsInvalidState() {
        when(saleRepository.findByIdForUpdate(saleId)).thenReturn(Optional.of(draftSale));

        assertThatThrownBy(() -> saleService.complete(saleId))
                .isInstanceOf(InvalidSaleStateException.class)
                .hasMessageContaining("no items");
    }

    @Test
    void cancel_completedSale_throwsInvalidState() {
        draftSale.setStatus(SaleStatus.COMPLETED);
        when(saleRepository.findByIdForUpdate(saleId)).thenReturn(Optional.of(draftSale));

        assertThatThrownBy(() -> saleService.cancel(saleId))
                .isInstanceOf(InvalidSaleStateException.class)
                .hasMessageContaining("returned");
    }

    @Test
    void returnSale_notCompleted_throwsInvalidState() {
        when(saleRepository.findByIdForUpdate(saleId)).thenReturn(Optional.of(draftSale));

        assertThatThrownBy(() -> saleService.returnSale(saleId))
                .isInstanceOf(InvalidSaleStateException.class);
    }

    @Test
    void complete_creditSale_chargesCustomerAndSetsCreditAmount() {
        UUID customerId = UUID.randomUUID();
        draftSale.setCustomerId(customerId);
        draftSale.getItems().add(buildItem(new BigDecimal("100.00")));
        when(saleRepository.findByIdForUpdate(saleId)).thenReturn(Optional.of(draftSale));
        when(saleRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        SaleResponse response = saleService.complete(saleId, new BigDecimal("100.00"));

        assertThat(response.creditAmount()).isEqualByComparingTo("100.00");
        verify(inventoryServiceClient).decrement(any());
        verify(customerServiceClient).charge(eq(customerId), any(CreditChargeRequest.class));
    }

    @Test
    void complete_creditSaleWithoutCustomerId_throwsInvalidState() {
        draftSale.getItems().add(buildItem(new BigDecimal("100.00")));
        when(saleRepository.findByIdForUpdate(saleId)).thenReturn(Optional.of(draftSale));

        assertThatThrownBy(() -> saleService.complete(saleId, new BigDecimal("50.00")))
                .isInstanceOf(InvalidSaleStateException.class)
                .hasMessageContaining("customerId");

        verify(inventoryServiceClient, never()).decrement(any());
        verify(customerServiceClient, never()).charge(any(), any());
    }

    @Test
    void complete_creditAmountExceedsTotal_throwsInvalidState() {
        draftSale.setCustomerId(UUID.randomUUID());
        draftSale.getItems().add(buildItem(new BigDecimal("100.00")));
        when(saleRepository.findByIdForUpdate(saleId)).thenReturn(Optional.of(draftSale));

        assertThatThrownBy(() -> saleService.complete(saleId, new BigDecimal("150.00")))
                .isInstanceOf(InvalidSaleStateException.class)
                .hasMessageContaining("exceed");
    }

    @Test
    void complete_creditChargeFails_compensatesStockAndRethrows() {
        UUID customerId = UUID.randomUUID();
        draftSale.setCustomerId(customerId);
        draftSale.getItems().add(buildItem(new BigDecimal("100.00")));
        when(saleRepository.findByIdForUpdate(saleId)).thenReturn(Optional.of(draftSale));
        when(saleRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        FeignException feignException = mock(FeignException.class);
        doThrow(feignException).when(customerServiceClient).charge(eq(customerId), any());

        assertThatThrownBy(() -> saleService.complete(saleId, new BigDecimal("100.00")))
                .isSameAs(feignException);

        verify(inventoryServiceClient).decrement(any());
        verify(inventoryServiceClient).increment(any());
    }

    @Test
    void returnSale_creditSale_reversesCreditAndSetsRefundAmount() {
        UUID customerId = UUID.randomUUID();
        draftSale.setStatus(SaleStatus.COMPLETED);
        draftSale.setCustomerId(customerId);
        draftSale.setCreditAmount(new BigDecimal("100.00"));
        draftSale.getItems().add(buildItem(new BigDecimal("100.00")));
        when(saleRepository.findByIdForUpdate(saleId)).thenReturn(Optional.of(draftSale));
        when(saleRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(customerServiceClient.reverse(eq(customerId), any(CreditReversalRequest.class)))
                .thenReturn(new CreditReversalResponse(customerId, saleId, new BigDecimal("40.00"),
                        new BigDecimal("60.00"), BigDecimal.ZERO, UUID.randomUUID()));

        SaleResponse response = saleService.returnSale(saleId);

        assertThat(response.status()).isEqualTo(SaleStatus.RETURNED);
        assertThat(response.refundAmount()).isEqualByComparingTo("60.00");
        verify(inventoryServiceClient).increment(any());
        verify(customerServiceClient).reverse(eq(customerId), any(CreditReversalRequest.class));
    }

    @Test
    void returnSale_nonCreditSale_refundAmountStaysNull() {
        draftSale.setStatus(SaleStatus.COMPLETED);
        draftSale.getItems().add(buildItem(new BigDecimal("100.00")));
        when(saleRepository.findByIdForUpdate(saleId)).thenReturn(Optional.of(draftSale));
        when(saleRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        SaleResponse response = saleService.returnSale(saleId);

        assertThat(response.refundAmount()).isNull();
        verify(customerServiceClient, never()).reverse(any(), any());
    }

    @Test
    void returnSale_creditReversalFails_compensatesStockAndRethrows() {
        UUID customerId = UUID.randomUUID();
        draftSale.setStatus(SaleStatus.COMPLETED);
        draftSale.setCustomerId(customerId);
        draftSale.setCreditAmount(new BigDecimal("100.00"));
        draftSale.getItems().add(buildItem(new BigDecimal("100.00")));
        when(saleRepository.findByIdForUpdate(saleId)).thenReturn(Optional.of(draftSale));
        when(saleRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        FeignException feignException = mock(FeignException.class);
        doThrow(feignException).when(customerServiceClient).reverse(eq(customerId), any());

        assertThatThrownBy(() -> saleService.returnSale(saleId))
                .isSameAs(feignException);

        verify(inventoryServiceClient).increment(any());
        verify(inventoryServiceClient).decrement(any());
    }

    // ── Saga de completar: totales, stock y fallos ───────────────────────────

    @Test
    void complete_multipleItems_sumsTotal_andDecrementsEveryQuantity() {
        SaleItem first = buildItem(new BigDecimal("100.00"), 2);
        SaleItem second = buildItem(new BigDecimal("49.90"), 1);
        draftSale.getItems().addAll(java.util.List.of(first, second));
        when(saleRepository.findByIdForUpdate(saleId)).thenReturn(Optional.of(draftSale));
        when(saleRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        SaleResponse response = saleService.complete(saleId);

        assertThat(response.status()).isEqualTo(SaleStatus.COMPLETED);
        assertThat(response.totalAmount()).isEqualByComparingTo("149.90");
        assertThat(response.creditAmount()).isNull();
        ArgumentCaptor<StockDecrementRequest> request = ArgumentCaptor.forClass(StockDecrementRequest.class);
        verify(inventoryServiceClient).decrement(request.capture());
        assertThat(request.getValue().saleId()).isEqualTo(saleId);
        assertThat(request.getValue().items()).containsExactly(
                new StockDecrementRequest.Item(first.getVariantId(), 2),
                new StockDecrementRequest.Item(second.getVariantId(), 1));
        verifyNoInteractions(customerServiceClient);
    }

    @Test
    void complete_creditAmountEqualToTotal_isAllowed() {
        draftSale.setCustomerId(UUID.randomUUID());
        draftSale.getItems().add(buildItem(new BigDecimal("100.00")));
        when(saleRepository.findByIdForUpdate(saleId)).thenReturn(Optional.of(draftSale));
        when(saleRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        assertThat(saleService.complete(saleId, new BigDecimal("100.00")).creditAmount())
                .isEqualByComparingTo("100.00");
    }

    @Test
    void complete_zeroCreditAmount_isTreatedAsCashSale() {
        draftSale.getItems().add(buildItem(new BigDecimal("100.00")));
        when(saleRepository.findByIdForUpdate(saleId)).thenReturn(Optional.of(draftSale));
        when(saleRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        SaleResponse response = saleService.complete(saleId, BigDecimal.ZERO);

        assertThat(response.creditAmount()).isNull();
        verifyNoInteractions(customerServiceClient);
    }

    @Test
    void complete_inventoryDecrementFails_propagates_andNeverChargesCredit() {
        draftSale.setCustomerId(UUID.randomUUID());
        draftSale.getItems().add(buildItem(new BigDecimal("100.00")));
        when(saleRepository.findByIdForUpdate(saleId)).thenReturn(Optional.of(draftSale));
        when(saleRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        FeignException outOfStock = mock(FeignException.class);
        doThrow(outOfStock).when(inventoryServiceClient).decrement(any());

        assertThatThrownBy(() -> saleService.complete(saleId, new BigDecimal("100.00")))
                .isSameAs(outOfStock);

        verifyNoInteractions(customerServiceClient);
        verify(inventoryServiceClient, never()).increment(any());
    }

    @Test
    void complete_creditFails_andCompensationFails_rethrowsOriginalError() {
        UUID customerId = UUID.randomUUID();
        draftSale.setCustomerId(customerId);
        draftSale.getItems().add(buildItem(new BigDecimal("100.00")));
        when(saleRepository.findByIdForUpdate(saleId)).thenReturn(Optional.of(draftSale));
        when(saleRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        FeignException chargeError = mock(FeignException.class);
        doThrow(chargeError).when(customerServiceClient).charge(eq(customerId), any());
        doThrow(new RuntimeException("inventory down")).when(inventoryServiceClient).increment(any());

        // El error que ve el cajero es el del cargo, no el de la compensación (que solo se registra en logs)
        assertThatThrownBy(() -> saleService.complete(saleId, new BigDecimal("100.00")))
                .isSameAs(chargeError);
    }

    @Test
    void complete_alreadyCompleted_throwsWithoutTouchingStock() {
        draftSale.setStatus(SaleStatus.COMPLETED);
        draftSale.getItems().add(buildItem(new BigDecimal("100.00")));
        when(saleRepository.findByIdForUpdate(saleId)).thenReturn(Optional.of(draftSale));

        assertThatThrownBy(() -> saleService.complete(saleId))
                .isInstanceOf(InvalidSaleStateException.class)
                .hasMessageContaining("DRAFT");
        verifyNoInteractions(inventoryServiceClient, customerServiceClient);
    }

    // ── Items y ciclo de vida ─────────────────────────────────────────────────

    @Test
    void addItem_onNonDraftSale_throwsWithoutCallingProductService() {
        draftSale.setStatus(SaleStatus.COMPLETED);
        when(saleRepository.findByIdForUpdate(saleId)).thenReturn(Optional.of(draftSale));
        AddSaleItemRequest request = new AddSaleItemRequest();
        request.setVariantId(UUID.randomUUID());
        request.setQuantity(1);

        assertThatThrownBy(() -> saleService.addItem(saleId, request))
                .isInstanceOf(InvalidSaleStateException.class);
        verifyNoInteractions(productServiceClient);
    }

    @Test
    void removeItem_removesOnlyThatItem() {
        SaleItem keep = buildItem(new BigDecimal("10.00"));
        SaleItem remove = buildItem(new BigDecimal("20.00"));
        draftSale.getItems().addAll(java.util.List.of(keep, remove));
        when(saleRepository.findByIdForUpdate(saleId)).thenReturn(Optional.of(draftSale));
        when(saleRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        SaleResponse response = saleService.removeItem(saleId, remove.getId());

        assertThat(response.items()).extracting(i -> i.id()).containsExactly(keep.getId());
    }

    @Test
    void cancel_draft_setsCancelled() {
        when(saleRepository.findByIdForUpdate(saleId)).thenReturn(Optional.of(draftSale));
        when(saleRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        assertThat(saleService.cancel(saleId).status()).isEqualTo(SaleStatus.CANCELLED);
        verifyNoInteractions(inventoryServiceClient);
    }

    @Test
    void cancel_alreadyCancelled_throws() {
        draftSale.setStatus(SaleStatus.CANCELLED);
        when(saleRepository.findByIdForUpdate(saleId)).thenReturn(Optional.of(draftSale));

        assertThatThrownBy(() -> saleService.cancel(saleId))
                .isInstanceOf(InvalidSaleStateException.class)
                .hasMessageContaining("already cancelled");
    }

    @Test
    void returnSale_incrementsEveryItemQuantity() {
        draftSale.setStatus(SaleStatus.COMPLETED);
        SaleItem item = buildItem(new BigDecimal("100.00"), 3);
        draftSale.getItems().add(item);
        when(saleRepository.findByIdForUpdate(saleId)).thenReturn(Optional.of(draftSale));
        when(saleRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        saleService.returnSale(saleId);

        ArgumentCaptor<StockIncrementRequest> request = ArgumentCaptor.forClass(StockIncrementRequest.class);
        verify(inventoryServiceClient).increment(request.capture());
        assertThat(request.getValue().items())
                .containsExactly(new StockIncrementRequest.Item(item.getVariantId(), 3));
    }

    @Test
    void returnSale_alreadyReturned_throwsWithoutTouchingStock() {
        draftSale.setStatus(SaleStatus.RETURNED);
        when(saleRepository.findByIdForUpdate(saleId)).thenReturn(Optional.of(draftSale));

        assertThatThrownBy(() -> saleService.returnSale(saleId))
                .isInstanceOf(InvalidSaleStateException.class);
        verifyNoInteractions(inventoryServiceClient, customerServiceClient);
    }

    @Test
    void getById_unknownSale_throwsNotFound() {
        when(saleRepository.findByIdWithItems(saleId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> saleService.getById(saleId))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    private SaleItem buildItem(BigDecimal subtotal, int quantity) {
        SaleItem item = buildItem(subtotal);
        item.setQuantity(quantity);
        return item;
    }

    private SaleItem buildItem(BigDecimal subtotal) {
        return SaleItem.builder()
                .id(UUID.randomUUID())
                .variantId(UUID.randomUUID())
                .productName("Blusa Floral")
                .sku("SKU-001")
                .size("M")
                .color("Azul")
                .unitPrice(subtotal)
                .originalPrice(subtotal)
                .quantity(1)
                .subtotal(subtotal)
                .build();
    }
}
