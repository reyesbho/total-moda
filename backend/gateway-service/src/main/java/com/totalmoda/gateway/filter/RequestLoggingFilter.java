package com.totalmoda.gateway.filter;

import lombok.extern.slf4j.Slf4j;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.util.Optional;
import java.util.UUID;

/**
 * GlobalFilter que:
 * - Genera o propaga X-Trace-Id para correlación de logs entre servicios.
 * - Elimina headers de identidad del cliente para prevenir inyección.
 * - Corre antes que cualquier GatewayFilter.
 */
@Component
@Slf4j
public class RequestLoggingFilter implements GlobalFilter, Ordered {

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        String traceId = Optional.ofNullable(exchange.getRequest().getHeaders().getFirst("X-Trace-Id"))
                .orElse(UUID.randomUUID().toString().substring(0, 8));

        ServerHttpRequest sanitizedRequest = exchange.getRequest().mutate()
                .headers(h -> {
                    // Elimina headers de identidad que podría enviar un cliente malicioso
                    h.remove("X-User-Id");
                    h.remove("X-User-Role");
                    h.remove("X-Internal-Call");
                    h.set("X-Trace-Id", traceId);
                })
                .build();

        exchange.getResponse().getHeaders().add("X-Trace-Id", traceId);

        log.debug("→ {} {} [traceId={}]",
                exchange.getRequest().getMethod(),
                exchange.getRequest().getPath(),
                traceId);

        return chain.filter(exchange.mutate().request(sanitizedRequest).build());
    }

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE;
    }
}
