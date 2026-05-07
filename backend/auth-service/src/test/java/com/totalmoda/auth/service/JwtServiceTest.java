package com.totalmoda.auth.service;

import com.totalmoda.auth.config.JwtProperties;
import com.totalmoda.auth.entity.Role;
import com.totalmoda.auth.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class JwtServiceTest {

    private static final String SECRET = "test-secret-key-totalmoda-min-32-chars-ok!";
    private static final long EXPIRATION_MS = 86_400_000L;

    private JwtService jwtService;
    private SecretKey key;
    private User testUser;

    @BeforeEach
    void setUp() {
        jwtService = new JwtService(new JwtProperties(SECRET, EXPIRATION_MS));
        key = Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8));

        Role role = mock(Role.class);
        when(role.getName()).thenReturn("CAJERO");

        testUser = User.builder()
                .id(UUID.randomUUID())
                .email("cajero@test.com")
                .password("$2a$10$hashed")
                .fullName("Cajero Test")
                .role(role)
                .active(true)
                .build();
    }

    @Test
    void generateToken_returnsValidTokenWithExpectedClaims() {
        JwtService.TokenData data = jwtService.generateToken(testUser);

        assertThat(data.token()).isNotBlank();
        assertThat(data.jti()).isNotNull();
        assertThat(data.expiresAt()).isAfter(Instant.now());

        Claims claims = jwtService.validateAndExtract(data.token());
        assertThat(claims.getSubject()).isEqualTo(testUser.getId().toString());
        assertThat(claims.get("role", String.class)).isEqualTo("CAJERO");
        assertThat(claims.get("email", String.class)).isEqualTo("cajero@test.com");
        assertThat(claims.getId()).isEqualTo(data.jti().toString());
    }

    @Test
    void validateAndExtract_withValidToken_returnsClaims() {
        String userId = UUID.randomUUID().toString();
        String jti = UUID.randomUUID().toString();

        String token = Jwts.builder()
                .subject(userId)
                .claim("role", "ADMIN")
                .id(jti)
                .expiration(Date.from(Instant.now().plusSeconds(3600)))
                .signWith(key)
                .compact();

        Claims claims = jwtService.validateAndExtract(token);

        assertThat(claims.getSubject()).isEqualTo(userId);
        assertThat(claims.get("role", String.class)).isEqualTo("ADMIN");
        assertThat(claims.getId()).isEqualTo(jti);
    }

    @Test
    void validateAndExtract_withWrongSecret_throwsJwtException() {
        SecretKey wrongKey = Keys.hmacShaKeyFor(
                "wrong-secret-key-totally-different-key-xyz!".getBytes(StandardCharsets.UTF_8));

        String token = Jwts.builder()
                .subject("user-id")
                .id(UUID.randomUUID().toString())
                .expiration(Date.from(Instant.now().plusSeconds(3600)))
                .signWith(wrongKey)
                .compact();

        assertThatThrownBy(() -> jwtService.validateAndExtract(token))
                .isInstanceOf(JwtException.class);
    }

    @Test
    void validateAndExtract_withExpiredToken_throwsExpiredJwtException() {
        String token = Jwts.builder()
                .subject("user-id")
                .id(UUID.randomUUID().toString())
                .expiration(Date.from(Instant.now().minusSeconds(1)))
                .signWith(key)
                .compact();

        assertThatThrownBy(() -> jwtService.validateAndExtract(token))
                .isInstanceOf(ExpiredJwtException.class);
    }

    @Test
    void validateAndExtract_withMalformedToken_throwsJwtException() {
        assertThatThrownBy(() -> jwtService.validateAndExtract("not.a.valid.token"))
                .isInstanceOf(JwtException.class);
    }

    @Test
    void extractJtiLenient_withValidToken_returnsJti() {
        JwtService.TokenData data = jwtService.generateToken(testUser);

        Optional<UUID> result = jwtService.extractJtiLenient(data.token());

        assertThat(result).isPresent();
        assertThat(result.get()).isEqualTo(data.jti());
    }

    @Test
    void extractJtiLenient_withExpiredToken_stillReturnsJti() {
        UUID jti = UUID.randomUUID();
        String expiredToken = Jwts.builder()
                .subject(testUser.getId().toString())
                .id(jti.toString())
                .expiration(Date.from(Instant.now().minusSeconds(10)))
                .signWith(key)
                .compact();

        Optional<UUID> result = jwtService.extractJtiLenient(expiredToken);

        assertThat(result).isPresent();
        assertThat(result.get()).isEqualTo(jti);
    }

    @Test
    void extractJtiLenient_withInvalidToken_returnsEmpty() {
        Optional<UUID> result = jwtService.extractJtiLenient("totally.invalid.token");

        assertThat(result).isEmpty();
    }
}
