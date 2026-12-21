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
import com.totalmoda.sales.entity.Sale;
import com.totalmoda.sales.entity.SaleItem;
import com.totalmoda.sales.entity.SaleStatus;
import com.totalmoda.sales.exception.InvalidSaleStateException;
import com.totalmoda.sales.exception.ResourceNotFoundException;
import com.totalmoda.sales.repository.SaleRepository;
import feign.FeignException;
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
    private final CustomerServiceClient customerServiceClient;

    @Transactional
    public SaleResponse create(CreateSaleRequest request, UUID cashierId) {
        Sale sale = Sale.builder()
                .cashierId(cashierId)
                .paymentMethod(request.getPaymentMethod())
                .notes(request.getNotes())
                .customerId(request.getCustomerId())
                .build();
        // saveAndFlush: @CreationTimestamp only populates the in-memory entity
        // when Hibernate executes the INSERT, which a plain save() defers until
        // commit — without the flush, createdAt would be null in this response.
        return SaleResponse.from(saleRepository.saveAndFlush(sale));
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
        Sale sale = lockOrThrow(saleId);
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
        Sale sale = lockOrThrow(saleId);
        requireDraft(sale);
        sale.getItems().removeIf(i -> i.getId().equals(itemId));
        return SaleResponse.from(saleRepository.save(sale));
    }

    @Transactional
    public SaleResponse complete(UUID saleId) {
        return complete(saleId, null);
    }

    @Transactional
    public SaleResponse complete(UUID saleId, BigDecimal creditAmount) {
        Sale sale = lockOrThrow(saleId);
        requireDraft(sale);
        if (sale.getItems().isEmpty()) {
            throw new InvalidSaleStateException("Cannot complete a sale with no items");
        }

        BigDecimal total = sale.getItems().stream()
                .map(SaleItem::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        boolean isCreditSale = creditAmount != null && creditAmount.compareTo(BigDecimal.ZERO) > 0;
        if (isCreditSale) {
            if (sale.getCustomerId() == null) {
                throw new InvalidSaleStateException(
                        "Sale " + saleId + " has no customerId — cannot register a credit charge");
            }
            if (creditAmount.compareTo(total) > 0) {
                throw new InvalidSaleStateException(
                        "creditAmount (" + creditAmount + ") cannot exceed the sale total (" + total + ")");
            }
        }

        sale.setTotalAmount(total);
        sale.setCreditAmount(isCreditSale ? creditAmount : null);
        sale.setStatus(SaleStatus.COMPLETED);
        sale.setCompletedAt(Instant.now());
        saleRepository.save(sale);

        // Decrement stock — if this fails, @Transactional rolls back the sale update
        List<StockDecrementRequest.Item> decrementItems = sale.getItems().stream()
                .map(i -> new StockDecrementRequest.Item(i.getVariantId(), i.getQuantity()))
                .toList();
        inventoryServiceClient.decrement(new StockDecrementRequest(saleId, decrementItems));

        // Venta a credito ("fiado") — cargar la deuda al cliente dentro de la
        // misma transaccion local, extendiendo la saga con un tercer
        // participante. Si el cargo falla, se compensa el stock ya
        // decrementado (mismo patron que returnSale) y se relanza para que
        // Spring haga rollback del estado de la venta.
        if (isCreditSale) {
            try {
                customerServiceClient.charge(sale.getCustomerId(), new CreditChargeRequest(saleId, creditAmount));
            } catch (FeignException ex) {
                log.error("Credit charge failed for saleId={}, customerId={}. Revirtiendo decrementos de stock.",
                        saleId, sale.getCustomerId(), ex);
                try {
                    List<StockIncrementRequest.Item> compensationItems = sale.getItems().stream()
                            .map(i -> new StockIncrementRequest.Item(i.getVariantId(), i.getQuantity()))
                            .toList();
                    inventoryServiceClient.increment(new StockIncrementRequest(saleId, compensationItems));
                } catch (Exception compensationEx) {
                    log.error("COMPENSACIÓN FALLIDA: no se pudo revertir el stock para saleId={}. "
                            + "Requiere corrección manual vía el endpoint de ajuste de inventario.",
                            saleId, compensationEx);
                }
                throw ex;
            }
        }

        log.info("Sale completed: id={}, total={}, creditAmount={}", saleId, total, sale.getCreditAmount());
        return SaleResponse.from(sale);
    }

    @Transactional
    public SaleResponse cancel(UUID saleId) {
        Sale sale = lockOrThrow(saleId);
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
        Sale sale = lockOrThrow(saleId);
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

        // Venta a credito ("fiado") — revertir el cargo en customer-service.
        // reversedAmount (lo que aun se debia) se anula del saldo del
        // cliente; refundAmount (lo que ya habia pagado) se reporta para que
        // caja lo reembolse en efectivo. Si la reversa falla, se compensa
        // revirtiendo el incremento de stock (mismo patron que complete())
        // y se relanza para que Spring haga rollback del estado de la venta.
        boolean isCreditSale = sale.getCreditAmount() != null && sale.getCreditAmount().compareTo(BigDecimal.ZERO) > 0;
        if (isCreditSale) {
            try {
                CreditReversalResponse response = customerServiceClient.reverse(
                        sale.getCustomerId(), new CreditReversalRequest(saleId, sale.getCreditAmount()));
                sale.setRefundAmount(response.refundAmount());
            } catch (FeignException ex) {
                log.error("Credit reversal failed for saleId={}, customerId={}. Revirtiendo incremento de stock.",
                        saleId, sale.getCustomerId(), ex);
                try {
                    List<StockDecrementRequest.Item> compensationItems = sale.getItems().stream()
                            .map(i -> new StockDecrementRequest.Item(i.getVariantId(), i.getQuantity()))
                            .toList();
                    inventoryServiceClient.decrement(new StockDecrementRequest(saleId, compensationItems));
                } catch (Exception compensationEx) {
                    log.error("COMPENSACIÓN FALLIDA: no se pudo revertir el incremento de stock para saleId={}. "
                            + "Requiere corrección manual vía el endpoint de ajuste de inventario.",
                            saleId, compensationEx);
                }
                throw ex;
            }
        } else {
            sale.setRefundAmount(null);
        }

        saleRepository.save(sale);

        log.info("Sale returned: id={}, creditReversed={}, refundAmount={}",
                saleId, isCreditSale, sale.getRefundAmount());
        return SaleResponse.from(sale);
    }

    private void requireDraft(Sale sale) {
        if (sale.getStatus() != SaleStatus.DRAFT) {
            throw new InvalidSaleStateException(
                    "Sale " + sale.getId() + " is not in DRAFT status (current: " + sale.getStatus() + ")");
        }
    }

    /** Carga la venta con bloqueo de fila; usar en toda operación que cambie su estado o sus items. */
    Sale lockOrThrow(UUID id) {
        return saleRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Sale not found: " + id));
    }

    Sale findOrThrow(UUID id) {
        return saleRepository.findByIdWithItems(id)
                .orElseThrow(() -> new ResourceNotFoundException("Sale not found: " + id));
    }
}
