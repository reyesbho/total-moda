package com.totalmoda.product.config;

import com.totalmoda.product.service.BrandService;
import com.totalmoda.product.service.CategoryService;
import com.totalmoda.product.service.DiscountService;
import com.totalmoda.product.service.ProductImageService;
import com.totalmoda.product.service.ProductService;
import com.totalmoda.product.service.SubcategoryService;
import com.totalmoda.product.service.VariantService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.EnableTransactionManagement;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.AbstractPlatformTransactionManager;
import org.springframework.transaction.support.DefaultTransactionStatus;
import org.springframework.transaction.support.TransactionTemplate;

import java.lang.reflect.Method;
import java.lang.reflect.Modifier;
import java.util.Arrays;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

@SpringJUnitConfig(EvictPublicCatalogTest.TestConfig.class)
class EvictPublicCatalogTest {

    private static final List<String> CACHES = List.of(
            CacheConfig.CATALOG_PRODUCTS, CacheConfig.CATALOG_FILTERS, CacheConfig.CATALOG_CATEGORIES);

    @Configuration
    @EnableCaching
    @EnableTransactionManagement
    @Import(CacheConfig.class)
    static class TestConfig {
        @Bean
        PlatformTransactionManager transactionManager() {
            return new NoOpTransactionManager();
        }

        @Bean
        CatalogWriter catalogWriter() {
            return new CatalogWriter();
        }
    }

    /** Simula un servicio de escritura del catálogo. */
    static class CatalogWriter {
        @Transactional
        @EvictPublicCatalog
        public void write(Runnable insideTransaction) {
            insideTransaction.run();
        }
    }

    /** Transacciones sin recurso real: basta para que se ejecuten las sincronizaciones de commit. */
    static class NoOpTransactionManager extends AbstractPlatformTransactionManager {
        @Override protected Object doGetTransaction() { return new Object(); }
        @Override protected void doBegin(Object tx, org.springframework.transaction.TransactionDefinition def) {}
        @Override protected void doCommit(DefaultTransactionStatus status) {}
        @Override protected void doRollback(DefaultTransactionStatus status) {}
    }

    @Autowired private CacheManager cacheManager;
    @Autowired private CatalogWriter catalogWriter;
    @Autowired private PlatformTransactionManager transactionManager;

    @BeforeEach
    void fillCaches() {
        CACHES.forEach(name -> cacheManager.getCache(name).put("key", "stale"));
    }

    @Test
    void annotation_evictsEveryPublicCache() {
        catalogWriter.write(() -> {});

        assertThat(CACHES).allSatisfy(name -> assertThat(cacheManager.getCache(name).get("key")).isNull());
    }

    @Test
    void evictionInsideTransaction_isDeferredUntilCommit() {
        // El orden entre el interceptor de caché y el transaccional no está garantizado; el proxy
        // transaccional del CacheManager asegura que, aunque la invalidación ocurra dentro de la
        // transacción, se aplique hasta el commit (si no, una lectura concurrente re-cachearía datos viejos).
        AtomicBoolean presentBeforeCommit = new AtomicBoolean();

        new TransactionTemplate(transactionManager).executeWithoutResult(status -> {
            CACHES.forEach(name -> cacheManager.getCache(name).clear());
            presentBeforeCommit.set(CACHES.stream().allMatch(name -> cacheManager.getCache(name).get("key") != null));
        });

        assertThat(presentBeforeCommit).as("no debe invalidar antes del commit").isTrue();
        assertThat(CACHES).allSatisfy(name -> assertThat(cacheManager.getCache(name).get("key")).isNull());
    }

    @Test
    void everyCatalogWriteMethod_evictsThePublicCatalog() {
        List<String> missing = Stream.of(ProductService.class, VariantService.class, ProductImageService.class,
                        DiscountService.class, CategoryService.class, SubcategoryService.class, BrandService.class)
                .flatMap(type -> Arrays.stream(type.getDeclaredMethods()))
                .filter(m -> Modifier.isPublic(m.getModifiers()))
                .filter(EvictPublicCatalogTest::isWriteTransaction)
                .filter(m -> !m.isAnnotationPresent(EvictPublicCatalog.class))
                .map(m -> m.getDeclaringClass().getSimpleName() + "." + m.getName())
                .toList();

        assertThat(missing).as("escrituras que no invalidan el catálogo público").isEmpty();
    }

    private static boolean isWriteTransaction(Method method) {
        Transactional tx = method.getAnnotation(Transactional.class);
        return tx != null && !tx.readOnly();
    }
}
