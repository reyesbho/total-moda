package com.totalmoda.gateway.config;

import com.totalmoda.gateway.filter.JwtAuthenticationFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.route.RouteLocator;
import org.springframework.cloud.gateway.route.builder.RouteLocatorBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@RequiredArgsConstructor
public class GatewayConfig {

    private final JwtAuthenticationFilter jwtFilter;

    @Value("${services.auth-service.url}")
    private String authServiceUrl;

    @Value("${services.product-service.url}")
    private String productServiceUrl;

    @Value("${services.inventory-service.url}")
    private String inventoryServiceUrl;

    @Value("${services.sales-service.url}")
    private String salesServiceUrl;

    @Value("${services.report-service.url}")
    private String reportServiceUrl;

    @Value("${services.image-service.url}")
    private String imageServiceUrl;

    @Value("${services.customer-service.url}")
    private String customerServiceUrl;

    @Bean
    public RouteLocator routeLocator(RouteLocatorBuilder builder) {
        return builder.routes()

                // Auth service — rutas protegidas con JWT
                .route("auth-service-users", r -> r
                        .path("/api/v1/auth/users/**")
                        .filters(f -> f.filter(jwtFilter))
                        .uri(authServiceUrl))

                .route("auth-service-me", r -> r
                        .path("/api/v1/auth/me")
                        .filters(f -> f.filter(jwtFilter))
                        .uri(authServiceUrl))

                .route("auth-service-logout", r -> r
                        .path("/api/v1/auth/logout")
                        .filters(f -> f.filter(jwtFilter))
                        .uri(authServiceUrl))

                // Auth service — rutas públicas (login, validate)
                .route("auth-service", r -> r
                        .path("/api/v1/auth/**")
                        .uri(authServiceUrl))

                // Disponibilidad pública de variantes — sin JWT.
                // Debe declararse antes de /api/v1/public/** (product-service).
                .route("inventory-service-public", r -> r
                        .path("/api/v1/public/availability/**", "/api/v1/public/availability")
                        .and()
                        .method("GET")
                        .uri(inventoryServiceUrl))

                // Catálogo público — sin JWT
                .route("product-service-public", r -> r
                        .path("/api/v1/public/**")
                        .uri(productServiceUrl))

                // Rutas protegidas — con filtro JWT
                .route("product-service", r -> r
                        .path("/api/v1/products/**")
                        .filters(f -> f.filter(jwtFilter))
                        .uri(productServiceUrl))

                .route("product-service-categories", r -> r
                        .path("/api/v1/categories/**")
                        .filters(f -> f.filter(jwtFilter))
                        .uri(productServiceUrl))

                .route("product-service-subcategories", r -> r
                        .path("/api/v1/subcategories/**")
                        .filters(f -> f.filter(jwtFilter))
                        .uri(productServiceUrl))

                .route("product-service-brands", r -> r
                        .path("/api/v1/brands/**")
                        .filters(f -> f.filter(jwtFilter))
                        .uri(productServiceUrl))

                .route("product-service-variants", r -> r
                        .path("/api/v1/variants/**")
                        .filters(f -> f.filter(jwtFilter))
                        .uri(productServiceUrl))

                .route("product-service-barcodes", r -> r
                        .path("/api/v1/barcodes/**")
                        .filters(f -> f.filter(jwtFilter))
                        .uri(productServiceUrl))

                .route("product-service-discounts", r -> r
                        .path("/api/v1/discounts/**")
                        .filters(f -> f.filter(jwtFilter))
                        .uri(productServiceUrl))

                .route("inventory-service", r -> r
                        .path("/api/v1/inventory/**")
                        .filters(f -> f.filter(jwtFilter))
                        .uri(inventoryServiceUrl))

                .route("sales-service", r -> r
                        .path("/api/v1/sales/**")
                        .filters(f -> f.filter(jwtFilter))
                        .uri(salesServiceUrl))

                .route("report-service", r -> r
                        .path("/api/v1/reports/**")
                        .filters(f -> f.filter(jwtFilter))
                        .uri(reportServiceUrl))

                .route("customer-service", r -> r
                        .path("/api/v1/customers/**")
                        .filters(f -> f.filter(jwtFilter))
                        .uri(customerServiceUrl))

                // Image service — GET is public, POST/DELETE require JWT
                .route("image-service-public", r -> r
                        .path("/api/v1/images/**")
                        .and()
                        .method("GET")
                        .uri(imageServiceUrl))

                .route("image-service", r -> r
                        .path("/api/v1/images/**")
                        .filters(f -> f.filter(jwtFilter))
                        .uri(imageServiceUrl))

                .build();
    }
}
