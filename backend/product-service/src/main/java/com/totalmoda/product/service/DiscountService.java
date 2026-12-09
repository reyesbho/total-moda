package com.totalmoda.product.service;

import com.totalmoda.product.dto.request.DiscountRequest;
import com.totalmoda.product.dto.response.DiscountResponse;
import com.totalmoda.product.entity.Discount;
import com.totalmoda.product.exception.ResourceNotFoundException;
import com.totalmoda.product.repository.DiscountRepository;
import com.totalmoda.product.config.CacheConfig;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class DiscountService {

    private final DiscountRepository discountRepository;
    private final ProductService productService;
    private final SubcategoryService subcategoryService;
    private final CategoryService categoryService;

    public List<DiscountResponse> listAll() {
        return discountRepository.findAll().stream()
                .map(DiscountResponse::from)
                .toList();
    }

    public DiscountResponse getById(Integer id) {
        return DiscountResponse.from(findOrThrow(id));
    }

    @Transactional
    @CacheEvict(value = CacheConfig.CATALOG_PRODUCTS, allEntries = true)
    public DiscountResponse create(DiscountRequest request) {
        Discount discount = buildDiscount(new Discount(), request);
        return DiscountResponse.from(discountRepository.save(discount));
    }

    @Transactional
    @CacheEvict(value = CacheConfig.CATALOG_PRODUCTS, allEntries = true)
    public DiscountResponse update(Integer id, DiscountRequest request) {
        Discount discount = findOrThrow(id);
        buildDiscount(discount, request);
        return DiscountResponse.from(discountRepository.save(discount));
    }

    @Transactional
    @CacheEvict(value = CacheConfig.CATALOG_PRODUCTS, allEntries = true)
    public void delete(Integer id) {
        findOrThrow(id);
        discountRepository.deleteById(id);
    }

    private Discount buildDiscount(Discount discount, DiscountRequest request) {
        discount.setName(request.getName());
        discount.setDiscountType(request.getDiscountType());
        discount.setValue(request.getValue());
        discount.setStartsAt(request.getStartsAt());
        discount.setEndsAt(request.getEndsAt());
        discount.setActive(request.isActive());
        discount.setProduct(request.getProductId() != null
                ? productService.findOrThrow(request.getProductId()) : null);
        discount.setSubcategory(request.getSubcategoryId() != null
                ? subcategoryService.findOrThrow(request.getSubcategoryId()) : null);
        discount.setCategory(request.getCategoryId() != null
                ? categoryService.findOrThrow(request.getCategoryId()) : null);
        return discount;
    }

    Discount findOrThrow(Integer id) {
        return discountRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Discount not found: " + id));
    }
}
