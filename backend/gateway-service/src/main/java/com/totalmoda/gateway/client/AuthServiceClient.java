package com.totalmoda.gateway.client;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthServiceClient {

    private final WebClient authServiceWebClient;

    /**
     * Consulta auth-service para verificar que el JTI no esté revocado.
     * Si auth-service no responde, devuelve false (fail-secure).
     */
    public Mono<Boolean> validateJti(UUID jti) {
        return authServiceWebClient.get()
                .uri("/api/v1/auth/validate?jti={jti}", jti)
                .retrieve()
                .bodyToMono(TokenValidationResponse.class)
                .map(TokenValidationResponse::valid)
                .onErrorResume(ex -> {
                    log.warn("auth-service no disponible para validar JTI {}: {}", jti, ex.getMessage());
                    return Mono.just(false);
                });
    }

    private record TokenValidationResponse(boolean valid, String jti) {
    }
}
