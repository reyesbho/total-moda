package com.totalmoda.auth.init;

import com.totalmoda.auth.config.AdminBootstrapProperties;
import com.totalmoda.auth.entity.Role;
import com.totalmoda.auth.entity.User;
import com.totalmoda.auth.repository.RoleRepository;
import com.totalmoda.auth.repository.SessionRepository;
import com.totalmoda.auth.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class DataInitializerTest {

    private static final String ADMIN_EMAIL = "admin@totalmoda.com";
    private static final String SAFE_PASSWORD = "una-contraseña-larga-y-propia";

    @Mock private UserRepository userRepository;
    @Mock private RoleRepository roleRepository;
    @Mock private SessionRepository sessionRepository;

    // Coste mínimo de BCrypt para que el test sea rápido.
    private final PasswordEncoder encoder = new BCryptPasswordEncoder(4);

    private DataInitializer initializer(String password) {
        return new DataInitializer(userRepository, roleRepository, sessionRepository, encoder,
                new AdminBootstrapProperties(ADMIN_EMAIL, password));
    }

    private User user(String email, String rawPassword) {
        return User.builder().id(UUID.randomUUID()).email(email)
                .password(encoder.encode(rawPassword)).fullName("x").active(true).build();
    }

    // ── Base vacía ─────────────────────────────────────────────────

    @Test
    void baseVacia_creaAdminConLaContrasenaDelEntorno() {
        given(userRepository.count()).willReturn(0L);
        given(roleRepository.findByName("ADMIN")).willReturn(Optional.of(mock(Role.class)));

        initializer(SAFE_PASSWORD).run(null);

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(saved.capture());
        assertThat(saved.getValue().getEmail()).isEqualTo(ADMIN_EMAIL);
        assertThat(encoder.matches(SAFE_PASSWORD, saved.getValue().getPassword())).isTrue();
        assertThat(encoder.matches("Admin@TM2024", saved.getValue().getPassword())).isFalse();
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"corta-11chr", "Admin@TM2024"})
    void baseVacia_sinContrasenaSegura_noArranca(String password) {
        given(userRepository.count()).willReturn(0L);

        assertThatThrownBy(() -> initializer(password).run(null))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("ADMIN_INITIAL_PASSWORD");
        verify(userRepository, never()).save(any());
    }

    // ── Base con usuarios: contraseñas publicadas ──────────────────

    @Test
    void adminConContrasenaPublicada_seRotaYSeRevocanSusSesiones() {
        User admin = user(ADMIN_EMAIL, "Admin@TM2024");
        given(userRepository.count()).willReturn(1L);
        given(userRepository.findAll()).willReturn(List.of(admin));

        initializer(SAFE_PASSWORD).run(null);

        assertThat(encoder.matches(SAFE_PASSWORD, admin.getPassword())).isTrue();
        verify(userRepository).save(admin);
        verify(sessionRepository).revokeAllActiveByUserId(eq(admin.getId()), any());
    }

    @Test
    void adminConContrasenaPublicada_sinContrasenaParaRotar_noArranca() {
        given(userRepository.count()).willReturn(1L);
        given(userRepository.findAll()).willReturn(List.of(user(ADMIN_EMAIL, "Admin@TM2024")));

        assertThatThrownBy(() -> initializer(null).run(null))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("contraseña publicada");
    }

    @Test
    void otraCuentaConContrasenaPublicada_soloSeReporta() {
        User cajero = user("cajero@totalmoda.com", "Cajero@TM2024");
        given(userRepository.count()).willReturn(1L);
        given(userRepository.findAll()).willReturn(List.of(cajero));

        initializer(null).run(null);

        verify(userRepository, never()).save(any());
        verify(sessionRepository, never()).revokeAllActiveByUserId(any(), any());
    }

    @Test
    void cuentasConContrasenasPropias_noSeTocan() {
        given(userRepository.count()).willReturn(1L);
        given(userRepository.findAll()).willReturn(List.of(user(ADMIN_EMAIL, "otra-contraseña-segura")));

        initializer(null).run(null);

        verify(userRepository, never()).save(any());
    }
}
