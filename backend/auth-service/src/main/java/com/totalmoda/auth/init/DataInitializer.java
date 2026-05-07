package com.totalmoda.auth.init;

import com.totalmoda.auth.entity.Role;
import com.totalmoda.auth.entity.User;
import com.totalmoda.auth.repository.RoleRepository;
import com.totalmoda.auth.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataInitializer implements ApplicationRunner {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userRepository.count() == 0) {
            Role adminRole = roleRepository.findByName("ADMIN")
                    .orElseThrow(() -> new IllegalStateException(
                            "Rol ADMIN no encontrado — verifique las migraciones de Flyway"));

            User admin = User.builder()
                    .email("admin@totalmoda.com")
                    .password(passwordEncoder.encode("Admin@TM2024"))
                    .fullName("Administrador")
                    .role(adminRole)
                    .active(true)
                    .build();

            userRepository.save(admin);
            log.warn("Usuario admin creado: admin@totalmoda.com / Admin@TM2024 — CAMBIAR CONTRASEÑA");
        }
    }
}
