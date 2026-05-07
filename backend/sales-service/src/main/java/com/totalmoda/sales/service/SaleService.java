package com.totalmoda.sales.service;

import com.totalmoda.sales.client.InventoryServiceClient;
import com.totalmoda.sales.client.ProductServiceClient;
import com.totalmoda.sales.client.dto.ResolvedPriceResponse;
import com.totalmoda.sales.client.dto.StockDecrementRequest;
import com.totalmoda.sales.client.dto.StockIncrementRequest;
import com.totalmoda.sales.client.dto.VariantDetailResponse;
import com.totalmoda.sales.dto.request.AddSaleItemRequest;
import com.totalmoda.sales.dto.request.CreateSaleRequest;
import com.totalmoda.sales.dto.response.SaleResponse;
import com.totalmoda.sales.entity.Sale;
import com.totalmoda.sales.entity.SaleItem;
import com.totalmoda.sales.entity.SaleStatus;
import com.totalmoda.sales.exception.InvalidSaleStateException;
import com.totalmoda.sales.exception.ResourceNotFoundException;
import com.totalmoda.sales.repository.SaleRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class SaleService {

    private final SaleRepository saleRepository;
    private final ProductServiceClient productServiceClient;
    private final InventoryServiceClient inventoryServiceClient;

    @Transactional
    public SaleResponse create(CreateSaleRequest request, UUID cashierId) {
        Sale sale = Sale.builder()
                .cashierId(cashierId)
                .paymentMethod(request.getPaymentMethod())
                .notes(request.getNotes())
                .build();
        return SaleResponse.from(saleRepository.save(sale));
    }

    @Transactional(readOnly = true)
    public SaleResponse getById(UUID id) {
        return SaleResponse.from(findOrThrow(id));
    }

    @Transactional(readOnly = true)
    public Page<SaleResponse> listMySales(UUID cashierId, Pageable pageable) {
        return saleRepository.findAllByCashierIdOrderByCreatedAtDesc(cashierId, pageable)
                .map(SaleResponse::from);
    }

    @Transactional(readOnly = true)
    public Page<SaleResponse> listAll(SaleStatus status, Pageable pageable) {
        if (status != null) {
            return saleRepository.findAllByStatusOrderByCreatedAtDesc(status, pageable)
                    .map(SaleResponse::from);
        }
        return saleRepository.findAll(pageable).map(SaleResponse::from);
    }

    @Transactional
    public SaleResponse addItem(UUID saleId, AddSaleItemRequest request) {
        Sale sale = findOrThrow(saleId);
        requireDraft(sale);

        VariantDetailResponse variant = productServiceClient.getVariant(request.getVariantId());
        ResolvedPriceResponse price = productServiceClient.resolvePrice(request.getVariantId());

        BigDecimal unitPrice = price.discountedPrice();
        BigDecimal subtotal = unitPrice.multiply(BigDecimal.valueOf(request.getQuantity()));

        SaleItem item = SaleItem.builder()
                .sale(sale)
                .variantId(request.getVariantId())
                .productName(variant.productName())
                .sku(variant.sku())
                .size(variant.size())
                .color(variant.color())
                .unitPrice(unitPrice)
                .originalPrice(price.basePrice())
                .discountName(price.discountName())
                .quantity(request.getQuantity())
                .subtotal(subtotal)
                .build();

        sale.getItems().add(item);
        return SaleResponse.from(saleRepository.save(sale));
    }

    @Transactional
    public SaleResponse removeItem(UUID saleId, UUID itemId) {
        Sale sale = findOrThrow(saleId);
        requireDraft(sale);
        sale.getItems().removeIf(i -> i.getId().equals(itemId));
        return SaleResponse.from(saleRepository.save(sale));
    }

    @Transactional
    public SaleResponse complete(UUID saleId) {
        Sale sale = findOrThrow(saleId);
        requireDraft(sale);
        if (sale.getItems().isEmpty()) {
            throw new InvalidSaleStateException("Cannot complete a sale with no items");
        }

        BigDecimal total = sale.getItems().stream()
                .map(SaleItem::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        sale.setTotalAmount(total);
        sale.setStatus(SaleStatus.COMPLETED);
        sale.setCompletedAt(Instant.now());
        saleRepository.save(sale);

        // Decrement stock — if this fails, @Transactional rolls back the sale update
        List<StockDecrementRequest.Item> decrementItems = sale.getItems().stream()
                .map(i -> new StockDecrementRequest.Item(i.getVariantId(), i.getQuantity()))
                .toList();
        inventoryServiceClient.decrement(new StockDecrementRequest(saleId, decrementItems));

        log.info("Sale completed: id={}, total={}", saleId, total);
        return SaleResponse.from(sale);
    }

    @Transactional
    public SaleResponse cancel(UUID saleId) {
        Sale sale = findOrThrow(saleId);
        if (sale.getStatus() == SaleStatus.CANCELLED) {
            throw new InvalidSaleStateException("Sale is already cancelled");
        }
        if (sale.getStatus() == SaleStatus.COMPLETED) {
            throw new InvalidSaleStateException("Completed sales must be returned, not cancelled");
        }
        sale.setStatus(SaleStatus.CANCELLED);
        return SaleResponse.from(saleRepository.save(sale));
    }

    @Transactional
    public SaleResponse returnSale(UUID saleId) {
        Sale sale = findOrThrow(saleId);
        if (sale.getStatus() != SaleStatus.COMPLETED) {
            throw new InvalidSaleStateException("Only completed sales can be returned");
        }

        sale.setStatus(SaleStatus.RETURNED);
        saleRepository.save(sale);

        // Increment stock — compensation
        List<StockIncrementRequest.Item> returnItems = sale.getItems().stream()
                .map(i -> new StockIncrementRequest.Item(i.getVariantId(), i.getQuantity()))
                .toList();
        inventoryServiceClient.increment(new StockIncrementRequest(saleId, returnItems));

        log.info("Sale returned: id={}", saleId);
        return SaleResponse.from(sale);
    }

    private void requireDraft(Sale sale) {
        if (sale.getStatus() != SaleStatus.DRAFT) {
            throw new InvalidSaleStateException(
                    "Sale " + sale.getId() + " is not in DRAFT status (current: " + sale.getStatus() + ")");
        }
    }

    Sale findOrThrow(UUID id) {
        return saleRepository.findByIdWithItems(id)
                .orElseThrow(() -> new ResourceNotFoundException("Sale not found: " + id));
    }
}
