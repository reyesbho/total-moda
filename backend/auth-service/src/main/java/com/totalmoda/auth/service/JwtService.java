package com.totalmoda.auth.service;

import com.totalmoda.auth.config.JwtProperties;
import com.totalmoda.auth.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.Optional;
import java.util.UUID;

@Service
public class JwtService {

    public record TokenData(String token, UUID jti, Instant expiresAt) {
    }

    private final SecretKey signingKey;
    private final long expirationMs;

    public JwtService(JwtProperties properties) {
        this.signingKey = Keys.hmacShaKeyFor(
                properties.secret().getBytes(StandardCharsets.UTF_8));
        this.expirationMs = properties.expirationMs();
    }

    public TokenData generateToken(User user) {
        UUID jti = UUID.randomUUID();
        Instant issuedAt = Instant.now();
        Instant expiresAt = issuedAt.plusMillis(expirationMs);

        String token = Jwts.builder()
                .subject(user.getId().toString())
                .claim("role", user.getRole().getName())
                .claim("email", user.getEmail())
                .id(jti.toString())
                .issuedAt(Date.from(issuedAt))
                .expiration(Date.from(expiresAt))
                .signWith(signingKey)
                .compact();

        return new TokenData(token, jti, expiresAt);
    }

    public Claims validateAndExtract(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    /**
     * Extracts JTI even from expired tokens — needed for logout.
     */
    public Optional<UUID> extractJtiLenient(String token) {
        try {
            return Optional.of(UUID.fromString(validateAndExtract(token).getId()));
        } catch (ExpiredJwtException ex) {
            return Optional.of(UUID.fromString(ex.getClaims().getId()));
        } catch (JwtException | IllegalArgumentException ex) {
            return Optional.empty();
        }
    }
}
