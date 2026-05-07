package com.totalmoda.auth.service;

import com.totalmoda.auth.dto.request.LoginRequest;
import com.totalmoda.auth.dto.response.LoginResponse;
import com.totalmoda.auth.dto.response.TokenValidationResponse;
import com.totalmoda.auth.entity.Role;
import com.totalmoda.auth.entity.Session;
import com.totalmoda.auth.entity.User;
import com.totalmoda.auth.exception.InvalidCredentialsException;
import com.totalmoda.auth.exception.TokenRevokedException;
import com.totalmoda.auth.repository.SessionRepository;
import com.totalmoda.auth.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private SessionRepository sessionRepository;
    @Mock
    private JwtService jwtService;
    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private AuthService authService;

    private Role adminRole;
    private User activeUser;

    @BeforeEach
    void setUp() {
        adminRole = new Role();

        activeUser = User.builder()
                .id(UUID.randomUUID())
                .email("cajero@test.com")
                .password("$2a$10$hashed")
                .fullName("Cajero Test")
                .role(adminRole)
                .active(true)
                .build();
    }

    @Test
    void login_withValidCredentials_returnsToken() {
        LoginRequest request = new LoginRequest("cajero@test.com", "password123");
        UUID jti = UUID.randomUUID();
        Instant expiresAt = Instant.now().plusSeconds(86400);
        JwtService.TokenData tokenData = new JwtService.TokenData("jwt.token.here", jti, expiresAt);

        given(userRepository.findByEmail("cajero@test.com")).willReturn(Optional.of(activeUser));
        given(passwordEncoder.matches("password123", "$2a$10$hashed")).willReturn(true);
        given(jwtService.generateToken(activeUser)).willReturn(tokenData);
        given(sessionRepository.save(any())).willAnswer(inv -> inv.getArgument(0));

        LoginResponse response = authService.login(request);

        assertThat(response.token()).isEqualTo("jwt.token.here");
        assertThat(response.expiresAt()).isEqualTo(expiresAt);
        verify(sessionRepository).save(any(Session.class));
    }

    @Test
    void login_withNonExistentEmail_throwsInvalidCredentials() {
        LoginRequest request = new LoginRequest("noexiste@test.com", "password123");
        given(userRepository.findByEmail("noexiste@test.com")).willReturn(Optional.empty());

        assertThatThrownBy(() -> authService.login(request))
                .isInstanceOf(InvalidCredentialsException.class);
    }

    @Test
    void login_withWrongPassword_throwsInvalidCredentials() {
        LoginRequest request = new LoginRequest("cajero@test.com", "wrongpass");

        given(userRepository.findByEmail("cajero@test.com")).willReturn(Optional.of(activeUser));
        given(passwordEncoder.matches("wrongpass", "$2a$10$hashed")).willReturn(false);

        assertThatThrownBy(() -> authService.login(request))
                .isInstanceOf(InvalidCredentialsException.class);
    }

    @Test
    void login_withInactiveUser_throwsInvalidCredentials() {
        User inactiveUser = User.builder()
                .id(UUID.randomUUID())
                .email("inactive@test.com")
                .password("$2a$10$hashed")
                .fullName("Inactive")
                .role(adminRole)
                .active(false)
                .build();
        LoginRequest request = new LoginRequest("inactive@test.com", "password123");

        given(userRepository.findByEmail("inactive@test.com")).willReturn(Optional.of(inactiveUser));

        assertThatThrownBy(() -> authService.login(request))
                .isInstanceOf(InvalidCredentialsException.class);
    }

    @Test
    void validateJti_withActiveSession_returnsValid() {
        UUID jti = UUID.randomUUID();
        given(sessionRepository.existsByJtiAndRevokedFalseAndExpiresAtAfter(any(UUID.class), any(Instant.class)))
                .willReturn(true);

        TokenValidationResponse response = authService.validateJti(jti);

        assertThat(response.valid()).isTrue();
        assertThat(response.jti()).isEqualTo(jti.toString());
    }

    @Test
    void validateJti_withRevokedSession_returnsInvalid() {
        UUID jti = UUID.randomUUID();
        given(sessionRepository.existsByJtiAndRevokedFalseAndExpiresAtAfter(any(UUID.class), any(Instant.class)))
                .willReturn(false);

        TokenValidationResponse response = authService.validateJti(jti);

        assertThat(response.valid()).isFalse();
    }

    @Test
    void logout_withAlreadyRevokedSession_throwsTokenRevoked() {
        String token = "Bearer some.jwt.token";
        UUID jti = UUID.randomUUID();
        Session revokedSession = Session.builder()
                .jti(jti)
                .revoked(true)
                .revokedAt(Instant.now().minusSeconds(60))
                .build();

        given(jwtService.extractJtiLenient(token)).willReturn(Optional.of(jti));
        given(sessionRepository.findByJti(jti)).willReturn(Optional.of(revokedSession));

        assertThatThrownBy(() -> authService.logout(token))
                .isInstanceOf(TokenRevokedException.class);
    }
}
