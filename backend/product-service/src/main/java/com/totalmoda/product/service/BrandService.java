package com.totalmoda.product.service;

import com.totalmoda.product.config.EvictPublicCatalog;
import com.totalmoda.product.dto.request.BrandRequest;
import com.totalmoda.product.dto.response.BrandResponse;
import com.totalmoda.product.entity.Brand;
import com.totalmoda.product.exception.ConflictException;
import com.totalmoda.product.exception.ResourceNotFoundException;
import com.totalmoda.product.repository.BrandRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class BrandService {

    private final BrandRepository brandRepository;

    public List<BrandResponse> listAll() {
        return brandRepository.findAllByOrderByNameAsc().stream()
                .map(BrandResponse::from)
                .toList();
    }

    public BrandResponse getById(Integer id) {
        return BrandResponse.from(findOrThrow(id));
    }

    @Transactional
    @EvictPublicCatalog
    public BrandResponse create(BrandRequest request) {
        if (brandRepository.existsByNameIgnoreCase(request.getName())) {
            throw new ConflictException("Brand already exists: " + request.getName());
        }
        Brand brand = Brand.builder().name(request.getName()).build();
        return BrandResponse.from(brandRepository.save(brand));
    }

    @Transactional
    @EvictPublicCatalog
    public BrandResponse update(Integer id, BrandRequest request) {
        Brand brand = findOrThrow(id);
        if (!brand.getName().equalsIgnoreCase(request.getName())
                && brandRepository.existsByNameIgnoreCase(request.getName())) {
            throw new ConflictException("Brand already exists: " + request.getName());
        }
        brand.setName(request.getName());
        return BrandResponse.from(brandRepository.save(brand));
    }

    @Transactional
    @EvictPublicCatalog
    public void delete(Integer id) {
        findOrThrow(id);
        brandRepository.deleteById(id);
    }

    Brand findOrThrow(Integer id) {
        return brandRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Brand not found: " + id));
    }
}
