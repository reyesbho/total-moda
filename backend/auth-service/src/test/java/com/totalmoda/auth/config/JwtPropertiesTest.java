package com.totalmoda.auth.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

class JwtPropertiesTest {

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"   "})
    void rechazaSecretoAusente(String secret) {
        assertThatThrownBy(() -> new JwtProperties(secret, 86400000L))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("JWT_SECRET");
    }

    @Test
    void rechazaSecretoCorto() {
        assertThatThrownBy(() -> new JwtProperties("corto-de-31-bytes-xxxxxxxxxxxxx", 86400000L))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("32 bytes");
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "dev-secret-key-totalmoda-min-32-chars!!",
            "your-secret-key-must-be-at-least-32-characters-long",
            "ci-placeholder-secret-at-least-32-chars"})
    void rechazaPlaceholdersPublicos(String secret) {
        assertThatThrownBy(() -> new JwtProperties(secret, 86400000L))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("valor de ejemplo");
    }

    @Test
    void aceptaSecretoValido() {
        String secret = "un-secreto-propio-de-al-menos-32-bytes!";
        assertThat(new JwtProperties(secret, 86400000L).secret()).isEqualTo(secret);
    }
}
