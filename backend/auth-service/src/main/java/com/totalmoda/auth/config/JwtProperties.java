package com.totalmoda.auth.config;

import java.nio.charset.StandardCharsets;
import java.util.Set;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Configuración del JWT. El secreto es obligatorio y no tiene valor por defecto:
 * si falta, es corto o es uno de los placeholders publicados en el repositorio,
 * el servicio no arranca (evita firmar tokens con un secreto conocido).
 */
@ConfigurationProperties(prefix = "app.jwt")
public record JwtProperties(String secret, long expirationMs) {

    /** HS256 requiere una clave de al menos 256 bits. */
    static final int MIN_SECRET_BYTES = 32;

    /** Valores que aparecen en el repositorio público y nunca deben usarse. */
    static final Set<String> PUBLIC_PLACEHOLDERS = Set.of(
            "dev-secret-key-totalmoda-min-32-chars!!",
            "your-secret-key-must-be-at-least-32-characters-long",
            "ci-placeholder-secret-at-least-32-chars");

    public JwtProperties {
        if (secret == null || secret.isBlank()) {
            throw new IllegalStateException(
                    "Falta la variable de entorno JWT_SECRET (app.jwt.secret). Defínela en el .env.");
        }
        if (secret.getBytes(StandardCharsets.UTF_8).length < MIN_SECRET_BYTES) {
            throw new IllegalStateException(
                    "JWT_SECRET debe tener al menos " + MIN_SECRET_BYTES + " bytes.");
        }
        if (PUBLIC_PLACEHOLDERS.contains(secret)) {
            throw new IllegalStateException(
                    "JWT_SECRET usa un valor de ejemplo publicado en el repositorio; genera uno propio "
                            + "(por ejemplo: openssl rand -base64 48).");
        }
    }
}
