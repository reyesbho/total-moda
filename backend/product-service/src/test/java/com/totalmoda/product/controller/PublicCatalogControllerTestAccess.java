package com.totalmoda.product.controller;

import org.springframework.data.domain.Pageable;

/** Expone {@link PublicCatalogController#sanitize} (package-private) a tests de otros paquetes. */
public final class PublicCatalogControllerTestAccess {
    private PublicCatalogControllerTestAccess() {}

    public static Pageable sanitize(Pageable pageable) {
        return PublicCatalogController.sanitize(pageable);
    }
}
