package com.totalmoda.auth.service;

import com.totalmoda.auth.dto.request.LoginRequest;
import com.totalmoda.auth.dto.response.LoginResponse;
import com.totalmoda.auth.dto.response.TokenValidationResponse;
import com.totalmoda.auth.entity.Session;
import com.totalmoda.auth.entity.User;
import com.totalmoda.auth.exception.InvalidCredentialsException;
import com.totalmoda.auth.exception.TokenRevokedException;
import com.totalmoda.auth.repository.SessionRepository;
import com.totalmoda.auth.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    private final UserRepository userRepository;
    private final SessionRepository sessionRepository;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public LoginResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail().toLowerCase())
                .orElseThrow(InvalidCredentialsException::new);

        if (!user.isActive()) {
            throw new InvalidCredentialsException();
        }

        if (!passwordEncoder.matches(request.getPassword(), user.getPassword())) {
            throw new InvalidCredentialsException();
        }

        JwtService.TokenData tokenData = jwtService.generateToken(user);

        sessionRepository.save(Session.builder()
                .userId(user.getId())
                .jti(tokenData.jti())
                .issuedAt(Instant.now())
                .expiresAt(tokenData.expiresAt())
                .revoked(false)
                .build());

        log.info("Login exitoso: userId={}, role={}, jti={}",
                user.getId(), user.getRole().getName(), tokenData.jti());

        return new LoginResponse(
                tokenData.token(),
                tokenData.expiresAt(),
                user.getId().toString(),
                user.getRole().getName()
        );
    }

    @Transactional
    public void logout(String token) {
        UUID jti = jwtService.extractJtiLenient(token)
                .orElseThrow(() -> new TokenRevokedException("Token inválido"));

        sessionRepository.findByJti(jti)
                .filter(s -> !s.isRevoked())
                .ifPresentOrElse(s -> {
                    s.setRevoked(true);
                    s.setRevokedAt(Instant.now());
                    sessionRepository.save(s);
                    log.info("Token revocado: jti={}", jti);
                }, () -> {
                    throw new TokenRevokedException("Sesión ya revocada o no encontrada");
                });
    }

    @Transactional(readOnly = true)
    public TokenValidationResponse validateJti(UUID jti) {
        boolean valid = sessionRepository.existsByJtiAndRevokedFalseAndExpiresAtAfter(
                jti, Instant.now());
        return new TokenValidationResponse(valid, jti.toString());
    }
}
