package com.totalmoda.auth.init;

import com.totalmoda.auth.config.AdminBootstrapProperties;
import com.totalmoda.auth.entity.Role;
import com.totalmoda.auth.entity.User;
import com.totalmoda.auth.repository.RoleRepository;
import com.totalmoda.auth.repository.SessionRepository;
import com.totalmoda.auth.repository.UserRepository;
import com.totalmoda.auth.validation.CompromisedPasswords;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

/**
 * Al arrancar:
 * <ul>
 *   <li>Base vacía: crea el administrador inicial con {@code ADMIN_EMAIL} / {@code ADMIN_INITIAL_PASSWORD}.
 *       Sin contraseña configurada (o insegura) el servicio no arranca.</li>
 *   <li>Base con usuarios: busca cuentas activas que sigan usando una contraseña publicada en el repositorio.
 *       Si es el administrador inicial y hay {@code ADMIN_INITIAL_PASSWORD}, la rota y revoca sus sesiones;
 *       si no hay con qué rotarla, el servicio no arranca. Otras cuentas afectadas se reportan en el log.</li>
 * </ul>
 * La contraseña nunca se escribe en el log.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements ApplicationRunner {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final SessionRepository sessionRepository;
    private final PasswordEncoder passwordEncoder;
    private final AdminBootstrapProperties adminProperties;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userRepository.count() == 0) {
            createInitialAdmin();
        } else {
            auditPublishedPasswords();
        }
    }

    private void createInitialAdmin() {
        String password = requireSafeAdminPassword(
                "La base de datos no tiene usuarios y no se puede crear el administrador inicial");
        Role adminRole = roleRepository.findByName("ADMIN")
                .orElseThrow(() -> new IllegalStateException(
                        "Rol ADMIN no encontrado — verifique las migraciones de Flyway"));

        userRepository.save(User.builder()
                .email(adminEmail())
                .password(passwordEncoder.encode(password))
                .fullName("Administrador")
                .role(adminRole)
                .active(true)
                .build());
        log.warn("Usuario administrador inicial creado: {}. Quita ADMIN_INITIAL_PASSWORD del entorno "
                + "y cambia la contraseña desde el panel.", adminEmail());
    }

    private void auditPublishedPasswords() {
        for (User user : userRepository.findAll()) {
            if (!user.isActive()
                    || !CompromisedPasswords.matchesPublishedAccountPassword(user.getPassword(), passwordEncoder)) {
                continue;
            }
            if (user.getEmail().equalsIgnoreCase(adminEmail())) {
                String password = requireSafeAdminPassword("La cuenta " + user.getEmail()
                        + " usa una contraseña publicada en el repositorio y hay que rotarla");
                user.setPassword(passwordEncoder.encode(password));
                userRepository.save(user);
                int revoked = sessionRepository.revokeAllActiveByUserId(user.getId(), Instant.now());
                log.warn("Contraseña publicada del administrador {} rotada con ADMIN_INITIAL_PASSWORD; "
                        + "{} sesiones revocadas. Quita la variable del entorno y cambia la contraseña desde el panel.",
                        user.getEmail(), revoked);
            } else {
                log.error("SEGURIDAD: la cuenta {} usa una contraseña publicada en el repositorio. "
                        + "Cámbiala de inmediato desde Usuarios en el panel de administración.", user.getEmail());
            }
        }
    }

    private String requireSafeAdminPassword(String context) {
        if (!adminProperties.hasPassword()) {
            throw new IllegalStateException(context
                    + ": define ADMIN_INITIAL_PASSWORD (mínimo "
                    + AdminBootstrapProperties.MIN_PASSWORD_LENGTH + " caracteres).");
        }
        String password = adminProperties.password();
        if (password.length() < AdminBootstrapProperties.MIN_PASSWORD_LENGTH) {
            throw new IllegalStateException(context + ": ADMIN_INITIAL_PASSWORD debe tener al menos "
                    + AdminBootstrapProperties.MIN_PASSWORD_LENGTH + " caracteres.");
        }
        if (CompromisedPasswords.isCompromised(password)) {
            throw new IllegalStateException(context
                    + ": ADMIN_INITIAL_PASSWORD es una contraseña publicada en el repositorio; elige otra.");
        }
        return password;
    }

    private String adminEmail() {
        String email = adminProperties.email();
        return (email == null || email.isBlank()) ? "admin@totalmoda.com" : email.trim().toLowerCase();
    }
}
