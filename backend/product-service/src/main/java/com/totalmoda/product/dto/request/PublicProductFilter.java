package com.totalmoda.product.dto.request;

import java.math.BigDecimal;
import java.util.List;

/**
 * Filtros del catálogo público. Se enlaza desde query params:
 * {@code ?categoryId=1&sizes=S,M&colors=Rojo&minPrice=100&maxPrice=500&search=blusa}.
 * Talla y color se evalúan sobre la misma variante activa (p. ej. "M en Rojo").
 * El rango de precio se aplica sobre el precio base del producto.
 */
public record PublicProductFilter(
        Integer subcategoryId,
        Integer categoryId,
        Integer brandId,
        String search,
        List<String> sizes,
        List<String> colors,
        BigDecimal minPrice,
        BigDecimal maxPrice
) {
    public PublicProductFilter {
        search = search == null || search.isBlank() ? null : search.strip();
        sizes = clean(sizes);
        colors = clean(colors);
    }

    public static PublicProductFilter empty() {
        return new PublicProductFilter(null, null, null, null, null, null, null, null);
    }

    private static List<String> clean(List<String> values) {
        if (values == null) return List.of();
        return values.stream().filter(v -> v != null && !v.isBlank()).map(String::strip).distinct().toList();
    }
}
