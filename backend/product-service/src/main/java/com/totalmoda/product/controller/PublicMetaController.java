package com.totalmoda.product.controller;

import com.totalmoda.product.dto.response.BrandResponse;
import com.totalmoda.product.dto.response.CategoryResponse;
import com.totalmoda.product.service.BrandService;
import com.totalmoda.product.service.CategoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/public")
@RequiredArgsConstructor
public class PublicMetaController {

    private final CategoryService categoryService;
    private final BrandService brandService;

    @GetMapping("/categories")
    public List<CategoryResponse> listCategories() {
        return categoryService.listActive();
    }

    @GetMapping("/brands")
    public List<BrandResponse> listBrands() {
        return brandService.listAll();
    }
}
