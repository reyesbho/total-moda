package com.totalmoda.product.service;

import com.totalmoda.product.dto.request.VariantRequest;
import com.totalmoda.product.dto.response.VariantDetailResponse;
import com.totalmoda.product.dto.response.VariantSearchResponse;
import com.totalmoda.product.entity.Variant;
import com.totalmoda.product.exception.ConflictException;
import com.totalmoda.product.exception.ResourceNotFoundException;
import com.totalmoda.product.repository.VariantRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class VariantService {

    private final VariantRepository variantRepository;
    private final ProductService productService;

    @Transactional(readOnly = true)
    public List<VariantDetailResponse> listByProduct(UUID productId) {
        return variantRepository.findAllByProductIdAndActiveTrue(productId).stream()
                .map(VariantDetailResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public VariantDetailResponse getById(UUID id) {
        return VariantDetailResponse.from(findOrThrow(id));
    }

    @Transactional(readOnly = true)
    public VariantDetailResponse getBySku(String sku) {
        Variant variant = variantRepository.findBySku(sku)
                .orElseThrow(() -> new ResourceNotFoundException("Variant not found for SKU: " + sku));
        return VariantDetailResponse.from(variant);
    }

    @Transactional
    public VariantDetailResponse create(UUID productId, VariantRequest request) {
        var product = productService.findOrThrow(productId);
        if (variantRepository.existsBySku(request.getSku())) {
            throw new ConflictException("SKU already exists: " + request.getSku());
        }
        Variant variant = Variant.builder()
                .product(product)
                .size(request.getSize())
                .color(request.getColor())
                .sku(request.getSku())
                .priceOverride(request.getPriceOverride())
                .active(request.isActive())
                .build();
        return VariantDetailResponse.from(variantRepository.save(variant));
    }

    @Transactional
    public VariantDetailResponse update(UUID id, VariantRequest request) {
        Variant variant = findOrThrow(id);
        if (!variant.getSku().equals(request.getSku()) && variantRepository.existsBySku(request.getSku())) {
            throw new ConflictException("SKU already exists: " + request.getSku());
        }
        variant.setSize(request.getSize());
        variant.setColor(request.getColor());
        variant.setSku(request.getSku());
        variant.setPriceOverride(request.getPriceOverride());
        variant.setActive(request.isActive());
        return VariantDetailResponse.from(variantRepository.save(variant));
    }

    @Transactional
    public void delete(UUID id) {
        findOrThrow(id);
        variantRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public Page<VariantSearchResponse> searchByProductName(String productName, Pageable pageable) {
        return variantRepository
                .searchActiveByProductName(productName.trim(), pageable)
                .map(VariantSearchResponse::from);
    }

    Variant findOrThrow(UUID id) {
        return variantRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Variant not found: " + id));
    }
}
