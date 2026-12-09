package com.totalmoda.product.service;

import com.totalmoda.product.config.EvictPublicCatalog;
import com.totalmoda.product.dto.request.SubcategoryRequest;
import com.totalmoda.product.dto.response.SubcategoryResponse;
import com.totalmoda.product.entity.Subcategory;
import com.totalmoda.product.exception.ConflictException;
import com.totalmoda.product.exception.ResourceNotFoundException;
import com.totalmoda.product.repository.SubcategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class SubcategoryService {

    private final SubcategoryRepository subcategoryRepository;
    private final CategoryService categoryService;

    @Transactional(readOnly = true)
    public List<SubcategoryResponse> listByCategory(Integer categoryId) {
        return subcategoryRepository.findAllByCategoryIdAndActiveTrue(categoryId).stream()
                .map(SubcategoryResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SubcategoryResponse> listAll() {
        return subcategoryRepository.findAll().stream()
                .map(SubcategoryResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public SubcategoryResponse getById(Integer id) {
        return SubcategoryResponse.from(findOrThrow(id));
    }

    @Transactional
    @EvictPublicCatalog
    public SubcategoryResponse create(SubcategoryRequest request) {
        var category = categoryService.findOrThrow(request.getCategoryId());
        if (subcategoryRepository.existsByNameIgnoreCaseAndCategoryId(request.getName(), request.getCategoryId())) {
            throw new ConflictException("Subcategory name already exists in this category: " + request.getName());
        }
        Subcategory subcategory = Subcategory.builder()
                .category(category)
                .name(request.getName())
                .description(request.getDescription())
                .active(request.isActive())
                .build();
        return SubcategoryResponse.from(subcategoryRepository.save(subcategory));
    }

    @Transactional
    @EvictPublicCatalog
    public SubcategoryResponse update(Integer id, SubcategoryRequest request) {
        Subcategory subcategory = findOrThrow(id);
        var category = categoryService.findOrThrow(request.getCategoryId());
        if (!subcategory.getName().equalsIgnoreCase(request.getName())
                && subcategoryRepository.existsByNameIgnoreCaseAndCategoryId(request.getName(), request.getCategoryId())) {
            throw new ConflictException("Subcategory name already exists in this category: " + request.getName());
        }
        subcategory.setCategory(category);
        subcategory.setName(request.getName());
        subcategory.setDescription(request.getDescription());
        subcategory.setActive(request.isActive());
        return SubcategoryResponse.from(subcategoryRepository.save(subcategory));
    }

    @Transactional
    @EvictPublicCatalog
    public void delete(Integer id) {
        findOrThrow(id);
        subcategoryRepository.deleteById(id);
    }

    Subcategory findOrThrow(Integer id) {
        return subcategoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Subcategory not found: " + id));
    }
}
