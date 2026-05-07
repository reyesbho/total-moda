package com.totalmoda.gateway.service;

import com.totalmoda.gateway.config.JwtProperties;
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
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;

class JwtServiceTest {

    private static final String SECRET = "test-secret-key-totalmoda-min-32-chars-ok!";

    private JwtService jwtService;
    private SecretKey key;

    @BeforeEach
    void setUp() {
        jwtService = new JwtService(new JwtProperties(SECRET));
        key = Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8));
    }

    @Test
    void validateAndExtract_withValidToken_returnsClaims() {
        String userId = UUID.randomUUID().toString();
        String jti = UUID.randomUUID().toString();

        String token = Jwts.builder()
                .subject(userId)
                .claim("role", "CAJERO")
                .id(jti)
                .expiration(Date.from(Instant.now().plusSeconds(3600)))
                .signWith(key)
                .compact();

        Claims claims = jwtService.validateAndExtract(token);

        assertThat(claims.getSubject()).isEqualTo(userId);
        assertThat(claims.get("role", String.class)).isEqualTo("CAJERO");
        assertThat(claims.getId()).isEqualTo(jti);
    }

    @Test
    void validateAndExtract_withWrongSecret_throwsJwtException() {
        SecretKey wrongKey = Keys.hmacShaKeyFor(
                "wrong-secret-key-totally-different-key-xyz".getBytes(StandardCharsets.UTF_8));

        String token = Jwts.builder()
                .subject("user-123")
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
                .subject("user-123")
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
}
