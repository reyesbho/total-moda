package com.totalmoda.auth.validation;

import java.util.Set;

import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * Contraseñas que quedaron publicadas en el repositorio (código, api-spec, colección de Postman).
 * Se consideran comprometidas: no se aceptan como contraseña nueva y, al arrancar, se detectan
 * cuentas que todavía las usan.
 */
public final class CompromisedPasswords {

    /** Contraseñas que se usaron como credenciales reales de cuentas (admin/cajero sembrados o de ejemplo). */
    static final Set<String> ACCOUNT_PASSWORDS = Set.of(
            "Admin@TM2024",
            "Cajero@TM2024",
            "Cajero@1234");

    /** Todas las contraseñas publicadas, incluidas las de ejemplo de la documentación. */
    static final Set<String> ALL = Set.of(
            "Admin@TM2024",
            "Cajero@TM2024",
            "Cajero@1234",
            "pass123",
            "secreto123",
            "clave_segura",
            "nueva_clave");

    private CompromisedPasswords() {
    }

    public static boolean isCompromised(String rawPassword) {
        return rawPassword != null && ALL.contains(rawPassword);
    }

    /**
     * Indica si un hash almacenado corresponde a alguna contraseña de cuenta publicada.
     * Solo revisa {@link #ACCOUNT_PASSWORDS} para acotar el costo de BCrypt al arrancar.
     */
    public static boolean matchesPublishedAccountPassword(String encodedPassword, PasswordEncoder encoder) {
        return ACCOUNT_PASSWORDS.stream().anyMatch(raw -> encoder.matches(raw, encodedPassword));
    }
}
