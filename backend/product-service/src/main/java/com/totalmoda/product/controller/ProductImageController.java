package com.totalmoda.product.controller;

import com.totalmoda.product.dto.request.ProductImageRequest;
import com.totalmoda.product.dto.response.ProductDetailResponse.ImageResponse;
import com.totalmoda.product.service.ProductImageService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/products/{productId}/images")
@RequiredArgsConstructor
public class ProductImageController {

    private final ProductImageService productImageService;

    @GetMapping
    public List<ImageResponse> listByProduct(@PathVariable UUID productId) {
        return productImageService.listByProduct(productId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public ImageResponse addImage(@PathVariable UUID productId, @Valid @RequestBody ProductImageRequest request) {
        return productImageService.addImage(productId, request);
    }

    @DeleteMapping("/{imageId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void deleteImage(@PathVariable UUID productId, @PathVariable UUID imageId) {
        productImageService.deleteImage(imageId);
    }
}
