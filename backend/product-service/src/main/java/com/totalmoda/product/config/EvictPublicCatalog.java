package com.totalmoda.product.config;

import org.springframework.cache.annotation.CacheEvict;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Invalida todos los cachés del catálogo público. Usar en toda escritura que cambie lo que ve el público:
 * productos, variantes (tallas/colores/precios), imágenes, descuentos, categorías, subcategorías y marcas.
 * Las escrituras de admin son poco frecuentes, así que se prefiere invalidar todo antes que razonar qué
 * caché depende de qué. Con {@link CacheConfig} la invalidación ocurre después del commit.
 */
@Target({ElementType.METHOD, ElementType.TYPE})
@Retention(RetentionPolicy.RUNTIME)
@Documented
@CacheEvict(
        cacheNames = {CacheConfig.CATALOG_PRODUCTS, CacheConfig.CATALOG_FILTERS, CacheConfig.CATALOG_CATEGORIES},
        allEntries = true)
public @interface EvictPublicCatalog {
}
