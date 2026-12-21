package com.totalmoda.auth.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Administrador inicial. La contraseña viene de {@code ADMIN_INITIAL_PASSWORD}; nunca está en el código.
 * Solo se usa para crear el primer usuario con la base vacía, o para rotar la contraseña del admin si
 * todavía tiene una contraseña publicada en el repositorio.
 */
@ConfigurationProperties(prefix = "app.bootstrap.admin")
public record AdminBootstrapProperties(String email, String password) {

    public static final int MIN_PASSWORD_LENGTH = 12;

    public boolean hasPassword() {
        return password != null && !password.isBlank();
    }
}
