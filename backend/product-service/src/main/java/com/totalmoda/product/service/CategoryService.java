package com.totalmoda.product.service;

import com.totalmoda.product.dto.request.CategoryRequest;
import com.totalmoda.product.dto.response.CategoryResponse;
import com.totalmoda.product.entity.Category;
import com.totalmoda.product.exception.ConflictException;
import com.totalmoda.product.exception.ResourceNotFoundException;
import com.totalmoda.product.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import static com.totalmoda.product.config.CacheConfig.CATALOG_CATEGORIES;

@Service
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryRepository categoryRepository;

    @Cacheable(CATALOG_CATEGORIES)
    public List<CategoryResponse> listActive() {
        return categoryRepository.findAllByActiveTrue().stream()
                .map(CategoryResponse::from)
                .toList();
    }

    public List<CategoryResponse> listAll() {
        return categoryRepository.findAll().stream()
                .map(CategoryResponse::from)
                .toList();
    }

    public CategoryResponse getById(Integer id) {
        return CategoryResponse.from(findOrThrow(id));
    }

    @Transactional
    @CacheEvict(value = CATALOG_CATEGORIES, allEntries = true)
    public CategoryResponse create(CategoryRequest request) {
        if (categoryRepository.existsByNameIgnoreCase(request.getName())) {
            throw new ConflictException("Category name already exists: " + request.getName());
        }
        Category category = Category.builder()
                .name(request.getName())
                .description(request.getDescription())
                .active(request.isActive())
                .build();
        return CategoryResponse.from(categoryRepository.save(category));
    }

    @Transactional
    @CacheEvict(value = CATALOG_CATEGORIES, allEntries = true)
    public CategoryResponse update(Integer id, CategoryRequest request) {
        Category category = findOrThrow(id);
        if (!category.getName().equalsIgnoreCase(request.getName())
                && categoryRepository.existsByNameIgnoreCase(request.getName())) {
            throw new ConflictException("Category name already exists: " + request.getName());
        }
        category.setName(request.getName());
        category.setDescription(request.getDescription());
        category.setActive(request.isActive());
        return CategoryResponse.from(categoryRepository.save(category));
    }

    @Transactional
    @CacheEvict(value = CATALOG_CATEGORIES, allEntries = true)
    public void delete(Integer id) {
        findOrThrow(id);
        categoryRepository.deleteById(id);
    }

    Category findOrThrow(Integer id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + id));
    }
}
