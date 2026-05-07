package com.totalmoda.sales.service;

import com.totalmoda.sales.client.InventoryServiceClient;
import com.totalmoda.sales.client.ProductServiceClient;
import com.totalmoda.sales.client.dto.ResolvedPriceResponse;
import com.totalmoda.sales.client.dto.VariantDetailResponse;
import com.totalmoda.sales.dto.request.AddSaleItemRequest;
import com.totalmoda.sales.dto.request.CreateSaleRequest;
import com.totalmoda.sales.dto.response.SaleResponse;
import com.totalmoda.sales.entity.*;
import com.totalmoda.sales.exception.InvalidSaleStateException;
import com.totalmoda.sales.repository.SaleRepository;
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
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SaleServiceTest {

    @Mock
    private SaleRepository saleRepository;
    @Mock
    private ProductServiceClient productServiceClient;
    @Mock
    private InventoryServiceClient inventoryServiceClient;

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
        when(saleRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        SaleResponse response = saleService.create(request, cashierId);

        assertThat(response.status()).isEqualTo(SaleStatus.DRAFT);
        assertThat(response.cashierId()).isEqualTo(cashierId);
    }

    @Test
    void addItem_buildsSaleItemFromProductServiceResponse() {
        UUID variantId = UUID.randomUUID();
        when(saleRepository.findByIdWithItems(saleId)).thenReturn(Optional.of(draftSale));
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
        when(saleRepository.findByIdWithItems(saleId)).thenReturn(Optional.of(draftSale));

        assertThatThrownBy(() -> saleService.complete(saleId))
                .isInstanceOf(InvalidSaleStateException.class)
                .hasMessageContaining("no items");
    }

    @Test
    void cancel_completedSale_throwsInvalidState() {
        draftSale.setStatus(SaleStatus.COMPLETED);
        when(saleRepository.findByIdWithItems(saleId)).thenReturn(Optional.of(draftSale));

        assertThatThrownBy(() -> saleService.cancel(saleId))
                .isInstanceOf(InvalidSaleStateException.class)
                .hasMessageContaining("returned");
    }

    @Test
    void returnSale_notCompleted_throwsInvalidState() {
        when(saleRepository.findByIdWithItems(saleId)).thenReturn(Optional.of(draftSale));

        assertThatThrownBy(() -> saleService.returnSale(saleId))
                .isInstanceOf(InvalidSaleStateException.class);
    }
}
