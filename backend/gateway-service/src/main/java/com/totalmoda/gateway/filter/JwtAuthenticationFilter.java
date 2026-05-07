package com.totalmoda.gateway.filter;

import com.totalmoda.gateway.client.AuthServiceClient;
import com.totalmoda.gateway.service.JwtService;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cloud.gateway.filter.GatewayFilter;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.core.Ordered;
import org.springframework.core.io.buffer.DataBuffer;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;

/**
 * GatewayFilter aplicado a rutas protegidas.
 * Valida la firma JWT, verifica revocación con auth-service,
 * e inyecta X-User-Id y X-User-Role en la petición downstream.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class JwtAuthenticationFilter implements GatewayFilter, Ordered {

    private final JwtService jwtService;
    private final AuthServiceClient authServiceClient;

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        String token = extractBearerToken(exchange.getRequest());

        if (token == null) {
            return rejectWith(exchange, HttpStatus.UNAUTHORIZED, "Token de autorización ausente");
        }

        Claims claims;
        try {
            claims = jwtService.validateAndExtract(token);
        } catch (JwtException ex) {
            log.debug("JWT inválido: {}", ex.getMessage());
            return rejectWith(exchange, HttpStatus.UNAUTHORIZED, "Token inválido o expirado");
        }

        UUID jti = UUID.fromString(claims.getId());

        return authServiceClient.validateJti(jti)
                .flatMap(valid -> {
                    if (!valid) {
                        log.debug("JTI revocado o inválido: {}", jti);
                        return rejectWith(exchange, HttpStatus.UNAUTHORIZED, "Token revocado");
                    }

                    String userId = claims.getSubject();
                    String role = claims.get("role", String.class);

                    // Reemplaza Authorization por los headers de identidad (los downstream no re-validan JWT)
                    ServerHttpRequest enrichedRequest = exchange.getRequest().mutate()
                            .headers(h -> {
                                h.remove(HttpHeaders.AUTHORIZATION);
                                h.set("X-User-Id", userId);
                                h.set("X-User-Role", role);
                            })
                            .build();

                    return chain.filter(exchange.mutate().request(enrichedRequest).build());
                });
    }

    private String extractBearerToken(ServerHttpRequest request) {
        List<String> authHeaders = request.getHeaders().get(HttpHeaders.AUTHORIZATION);
        if (authHeaders == null || authHeaders.isEmpty()) return null;
        String header = authHeaders.get(0);
        return header.startsWith("Bearer ") ? header.substring(7).trim() : null;
    }

    private Mono<Void> rejectWith(ServerWebExchange exchange, HttpStatus status, String detail) {
        ServerHttpResponse response = exchange.getResponse();
        response.setStatusCode(status);
        response.getHeaders().setContentType(MediaType.APPLICATION_JSON);

        String body = String.format(
                "{\"status\":%d,\"title\":\"%s\",\"detail\":\"%s\"}",
                status.value(), status.getReasonPhrase(), detail);

        DataBuffer buffer = response.bufferFactory()
                .wrap(body.getBytes(StandardCharsets.UTF_8));
        return response.writeWith(Mono.just(buffer));
    }

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE + 10;
    }
}
