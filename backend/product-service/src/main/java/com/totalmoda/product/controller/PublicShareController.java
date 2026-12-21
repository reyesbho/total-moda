package com.totalmoda.product.controller;

import com.totalmoda.product.exception.ResourceNotFoundException;
import com.totalmoda.product.service.ProductSharePageRenderer;
import com.totalmoda.product.service.PublicCatalogService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.UUID;

/**
 * Enlace para compartir un producto con vista previa (foto, nombre y precio) en WhatsApp, Facebook, etc.
 * El frontend lo expone como /p/{id} (nginx / proxy de Vite lo reenvían aquí).
 */
@RestController
@RequestMapping("/api/v1/public/share/products")
@RequiredArgsConstructor
public class PublicShareController {

    private static final MediaType HTML_UTF8 = new MediaType(MediaType.TEXT_HTML, StandardCharsets.UTF_8);

    private final PublicCatalogService publicCatalogService;
    private final ProductSharePageRenderer renderer;

    @GetMapping(value = "/{id}", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> share(@PathVariable UUID id) {
        try {
            String html = renderer.render(publicCatalogService.getProduct(id));
            return ResponseEntity.ok()
                    .contentType(HTML_UTF8)
                    .cacheControl(CacheControl.maxAge(Duration.ofMinutes(5)).cachePublic())
                    .body(html);
        } catch (ResourceNotFoundException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .contentType(HTML_UTF8)
                    .body(renderer.renderNotFound());
        }
    }
}
