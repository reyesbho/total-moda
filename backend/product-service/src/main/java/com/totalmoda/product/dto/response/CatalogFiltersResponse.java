package com.totalmoda.product.dto.response;

import java.math.BigDecimal;
import java.util.List;

/** Opciones disponibles para los filtros del catálogo público (solo productos y variantes activos). */
public record CatalogFiltersResponse(
        List<String> sizes,
        List<String> colors,
        BigDecimal minPrice,
        BigDecimal maxPrice,
        List<SubcategoryOption> subcategories
) {
    public record SubcategoryOption(Integer id, String name, Integer categoryId) {}
}
