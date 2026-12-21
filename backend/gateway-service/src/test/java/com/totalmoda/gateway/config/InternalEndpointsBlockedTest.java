package com.totalmoda.gateway.config;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.reactive.AutoConfigureWebTestClient;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.reactive.server.WebTestClient;

/**
 * Las rutas que solo debe usar sales-service responden 404 desde fuera, con o sin token,
 * y sin llegar a ningún servicio (los URIs de servicios apuntan a hosts inexistentes en el test).
 */
@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {
                "eureka.client.enabled=false",
                "app.jwt.secret=test-secret-key-at-least-32-characters!!"
        })
@AutoConfigureWebTestClient
class InternalEndpointsBlockedTest {

    @Autowired private WebTestClient client;

    @Test
    void stockMovementEndpoints_areNotReachableFromOutside() {
        for (String path : new String[]{
                "/api/v1/inventory/stocks/increment",
                "/api/v1/inventory/stocks/decrement",
                "/api/v1/inventory/stocks/decrement/"}) {
            client.post().uri(path)
                    .header("Authorization", "Bearer cualquier-token")
                    .header("X-Internal-Call", "true")
                    .exchange()
                    .expectStatus().isNotFound();
        }
    }

    @Test
    void creditChargeAndReversal_areNotReachableFromOutside() {
        client.post().uri("/api/v1/customers/{id}/credit-charges", "3fa85f64-5717-4562-b3fc-2c963f66afa6")
                .exchange().expectStatus().isNotFound();
        client.post().uri("/api/v1/customers/{id}/credit-reversals", "3fa85f64-5717-4562-b3fc-2c963f66afa6")
                .exchange().expectStatus().isNotFound();
    }

    @Test
    void otherInventoryAndCustomerRoutes_stillRequireJwt() {
        // No bloqueadas: caen en sus rutas normales, que exigen token
        client.get().uri("/api/v1/inventory/stocks").exchange().expectStatus().isUnauthorized();
        client.post().uri("/api/v1/customers/{id}/payments", "3fa85f64-5717-4562-b3fc-2c963f66afa6")
                .exchange().expectStatus().isUnauthorized();
    }
}
