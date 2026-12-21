package com.totalmoda.product.service;

import com.totalmoda.product.config.EvictPublicCatalog;
import com.totalmoda.product.dto.request.ProductImageRequest;
import com.totalmoda.product.dto.response.ProductDetailResponse.ImageResponse;
import com.totalmoda.product.entity.ProductImage;
import com.totalmoda.product.exception.ResourceNotFoundException;
import com.totalmoda.product.repository.ProductImageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ProductImageService {

    private final ProductImageRepository productImageRepository;
    private final ProductService productService;

    public List<ImageResponse> listByProduct(UUID productId) {
        return productImageRepository.findAllByProductIdOrderByDisplayOrderAsc(productId).stream()
                .map(ImageResponse::from)
                .toList();
    }

    @Transactional
    @EvictPublicCatalog
    public ImageResponse addImage(UUID productId, ProductImageRequest request) {
        var product = productService.findOrThrow(productId);
        if (request.isPrimary()) {
            productImageRepository.clearPrimaryForProduct(productId);
        }
        ProductImage image = ProductImage.builder()
                .product(product)
                .imageUrl(request.getImageUrl())
                .displayOrder(request.getDisplayOrder())
                .primary(request.isPrimary())
                .build();
        return ImageResponse.from(productImageRepository.save(image));
    }

    @Transactional
    @EvictPublicCatalog
    public void deleteImage(UUID imageId) {
        if (!productImageRepository.existsById(imageId)) {
            throw new ResourceNotFoundException("Image not found: " + imageId);
        }
        productImageRepository.deleteById(imageId);
    }
}
