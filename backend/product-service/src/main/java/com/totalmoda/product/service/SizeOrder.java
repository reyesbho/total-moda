package com.totalmoda.product.service;

import java.util.Comparator;
import java.util.List;
import java.util.Locale;

/** Orden natural de tallas: XXS…XXXL, luego tallas numéricas (2, 4, 28, 30…), luego el resto alfabético. */
final class SizeOrder {

    private static final List<String> LETTER_SIZES = List.of(
            "XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "XXXL", "3XL", "4XL");

    static final Comparator<String> COMPARATOR = Comparator
            .comparingInt(SizeOrder::group)
            .thenComparingDouble(SizeOrder::numericValue)
            .thenComparing(s -> s.toUpperCase(Locale.ROOT));

    private SizeOrder() {}

    private static int group(String size) {
        String upper = size.toUpperCase(Locale.ROOT);
        if (LETTER_SIZES.contains(upper)) return 0;
        return isNumeric(size) ? 1 : 2;
    }

    private static double numericValue(String size) {
        String upper = size.toUpperCase(Locale.ROOT);
        int letterIndex = LETTER_SIZES.indexOf(upper);
        if (letterIndex >= 0) return letterIndex;
        return isNumeric(size) ? Double.parseDouble(size.replace(',', '.')) : 0;
    }

    private static boolean isNumeric(String size) {
        return size.matches("\\d+([.,]\\d+)?");
    }
}
