package com.totalmoda.product.controller;

import com.totalmoda.product.dto.request.SubcategoryRequest;
import com.totalmoda.product.dto.response.SubcategoryResponse;
import com.totalmoda.product.service.SubcategoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/subcategories")
@RequiredArgsConstructor
public class SubcategoryController {

    private final SubcategoryService subcategoryService;

    @GetMapping
    public List<SubcategoryResponse> listAll(@RequestParam(required = false) Integer categoryId) {
        if (categoryId != null) return subcategoryService.listByCategory(categoryId);
        return subcategoryService.listAll();
    }

    @GetMapping("/{id}")
    public SubcategoryResponse getById(@PathVariable Integer id) {
        return subcategoryService.getById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public SubcategoryResponse create(@Valid @RequestBody SubcategoryRequest request) {
        return subcategoryService.create(request);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public SubcategoryResponse update(@PathVariable Integer id, @Valid @RequestBody SubcategoryRequest request) {
        return subcategoryService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(@PathVariable Integer id) {
        subcategoryService.delete(id);
    }
}
