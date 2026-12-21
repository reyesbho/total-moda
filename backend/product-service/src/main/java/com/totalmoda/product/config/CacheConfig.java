package com.totalmoda.product.config;

import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.cache.CacheManager;
import org.springframework.cache.caffeine.CaffeineCacheManager;
import org.springframework.cache.transaction.TransactionAwareCacheManagerProxy;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.concurrent.TimeUnit;

@Configuration
public class CacheConfig {

    public static final String CATALOG_PRODUCTS = "catalog-products";
    public static final String CATALOG_CATEGORIES = "catalog-categories";
    public static final String CATALOG_FILTERS = "catalog-filters";

    @Bean
    public CacheManager cacheManager() {
        CaffeineCacheManager manager = new CaffeineCacheManager(CATALOG_PRODUCTS, CATALOG_CATEGORIES, CATALOG_FILTERS);
        manager.setCaffeine(Caffeine.newBuilder()
                .expireAfterWrite(5, TimeUnit.MINUTES)
                .maximumSize(500));
        // Las invalidaciones (@EvictPublicCatalog) se aplican después del commit: si se hicieran antes,
        // una lectura concurrente podría volver a cachear los datos viejos hasta que expire el TTL.
        return new TransactionAwareCacheManagerProxy(manager);
    }
}
