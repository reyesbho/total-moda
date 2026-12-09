package com.totalmoda.sales.integration;

import com.totalmoda.sales.client.CustomerServiceClient;
import com.totalmoda.sales.client.InventoryServiceClient;
import com.totalmoda.sales.client.ProductServiceClient;
import com.totalmoda.sales.entity.PaymentMethod;
import com.totalmoda.sales.entity.Sale;
import com.totalmoda.sales.entity.SaleItem;
import com.totalmoda.sales.entity.SaleStatus;
import com.totalmoda.sales.exception.InvalidSaleStateException;
import com.totalmoda.sales.repository.SaleRepository;
import com.totalmoda.sales.service.SaleService;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

/**
 * Dos cajas (o un doble envío) completan la misma venta al mismo tiempo: solo una debe descontar stock
 * y cargar crédito; la otra debe recibir InvalidSaleStateException. Requiere PostgreSQL real
 * porque depende del SELECT … FOR UPDATE de {@link SaleRepository#findByIdForUpdate}.
 */
@Tag("integration")
@Testcontainers
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(SaleService.class)
@Transactional(propagation = Propagation.NOT_SUPPORTED) // cada llamada al servicio usa su propia transacción
class SaleConcurrencyTest {

    @Container
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    @DynamicPropertySource
    static void datasource(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
    }

    @Autowired private SaleService saleService;
    @Autowired private SaleRepository saleRepository;

    @MockBean private ProductServiceClient productServiceClient;
    @MockBean private InventoryServiceClient inventoryServiceClient;
    @MockBean private CustomerServiceClient customerServiceClient;

    @Test
    void concurrentCompletes_decrementStockAndChargeCreditOnlyOnce() throws Exception {
        UUID customerId = UUID.randomUUID();
        UUID saleId = draftSaleWithOneItem(customerId);
        // Simula la latencia real de inventory-service: amplía la ventana de carrera
        doAnswer(inv -> { Thread.sleep(300); return null; }).when(inventoryServiceClient).decrement(any());

        List<Throwable> outcomes = runConcurrently(2, () -> saleService.complete(saleId, new BigDecimal("150.00")));

        assertThat(outcomes).filteredOn(o -> o == null).hasSize(1);
        assertThat(outcomes).filteredOn(o -> o instanceof InvalidSaleStateException).hasSize(1);
        verify(inventoryServiceClient, times(1)).decrement(any());
        verify(customerServiceClient, times(1)).charge(eq(customerId), any());
        assertThat(saleRepository.findById(saleId).orElseThrow().getStatus()).isEqualTo(SaleStatus.COMPLETED);
    }

    @Test
    void concurrentReturns_incrementStockOnlyOnce() throws Exception {
        UUID saleId = draftSaleWithOneItem(null);
        saleService.complete(saleId);
        doAnswer(inv -> { Thread.sleep(300); return null; }).when(inventoryServiceClient).increment(any());

        List<Throwable> outcomes = runConcurrently(2, () -> saleService.returnSale(saleId));

        assertThat(outcomes).filteredOn(o -> o == null).hasSize(1);
        assertThat(outcomes).filteredOn(o -> o instanceof InvalidSaleStateException).hasSize(1);
        verify(inventoryServiceClient, times(1)).increment(any());
    }

    // ── helpers ──────────────────────────────────────────────────────────────

    private UUID draftSaleWithOneItem(UUID customerId) {
        Sale sale = Sale.builder()
                .cashierId(UUID.randomUUID())
                .paymentMethod(PaymentMethod.CASH)
                .customerId(customerId)
                .build();
        sale.getItems().add(SaleItem.builder()
                .sale(sale)
                .variantId(UUID.randomUUID())
                .productName("Blusa Floral")
                .sku("SKU-001")
                .size("M")
                .color("Azul")
                .unitPrice(new BigDecimal("150.00"))
                .originalPrice(new BigDecimal("150.00"))
                .quantity(1)
                .subtotal(new BigDecimal("150.00"))
                .build());
        return saleRepository.saveAndFlush(sale).getId();
    }

    /** Ejecuta la acción en N hilos que arrancan a la vez; devuelve null por éxito o la excepción lanzada. */
    private static List<Throwable> runConcurrently(int threads, Callable<?> action) throws InterruptedException {
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<?>> futures = new ArrayList<>();
        for (int i = 0; i < threads; i++) {
            futures.add(pool.submit(() -> {
                start.await();
                return action.call();
            }));
        }
        start.countDown();
        List<Throwable> outcomes = new ArrayList<>();
        for (Future<?> future : futures) {
            try {
                future.get();
                outcomes.add(null);
            } catch (ExecutionException ex) {
                outcomes.add(ex.getCause());
            }
        }
        pool.shutdown();
        return outcomes;
    }
}
