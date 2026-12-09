package com.totalmoda.product.service;

import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class SizeOrderTest {

    @Test
    void lettersThenNumbersThenOthers() {
        List<String> sizes = List.of("Unitalla", "32", "XL", "s", "28", "M", "XS", "6.5", "L");

        assertThat(sizes.stream().sorted(SizeOrder.COMPARATOR).toList())
                .containsExactly("XS", "s", "M", "L", "XL", "6.5", "28", "32", "Unitalla");
    }
}
