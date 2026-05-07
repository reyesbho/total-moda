package com.totalmoda.product.service;

import com.totalmoda.product.dto.request.SubcategoryRequest;
import com.totalmoda.product.dto.response.SubcategoryResponse;
import com.totalmoda.product.entity.Category;
import com.totalmoda.product.entity.Subcategory;
import com.totalmoda.product.exception.ConflictException;
import com.totalmoda.product.exception.ResourceNotFoundException;
import com.totalmoda.product.repository.SubcategoryRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class SubcategoryServiceTest {

    @Mock private SubcategoryRepository subcategoryRepository;
    @Mock private CategoryService categoryService;

    @InjectMocks
    private SubcategoryService subcategoryService;

    private Category category;

    @BeforeEach
    void setUp() {
        category = Category.builder().id(1).name("Ropa de Mujer").build();
    }

    @Test
    void create_success_returnsSubcategoryResponse() {
        SubcategoryRequest request = new SubcategoryRequest();
        request.setCategoryId(1);
        request.setName("Blusas");
        request.setDescription("Blusas y tops");

        given(categoryService.findOrThrow(1)).willReturn(category);
        given(subcategoryRepository.existsByNameIgnoreCaseAndCategoryId("Blusas", 1)).willReturn(false);
        given(subcategoryRepository.save(any())).willAnswer(inv -> {
            Subcategory s = inv.getArgument(0);
            return Subcategory.builder().id(1).category(category).name(s.getName())
                    .description(s.getDescription()).active(true).build();
        });

        SubcategoryResponse response = subcategoryService.create(request);

        assertThat(response.name()).isEqualTo("Blusas");
        assertThat(response.categoryId()).isEqualTo(1);
        assertThat(response.categoryName()).isEqualTo("Ropa de Mujer");
    }

    @Test
    void create_duplicateNameInCategory_throwsConflict() {
        SubcategoryRequest request = new SubcategoryRequest();
        request.setCategoryId(1);
        request.setName("Blusas");

        given(categoryService.findOrThrow(1)).willReturn(category);
        given(subcategoryRepository.existsByNameIgnoreCaseAndCategoryId("Blusas", 1)).willReturn(true);

        assertThatThrownBy(() -> subcategoryService.create(request))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void getById_notFound_throwsResourceNotFoundException() {
        given(subcategoryRepository.findById(99)).willReturn(Optional.empty());

        assertThatThrownBy(() -> subcategoryService.getById(99))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void update_success_returnsUpdated() {
        Subcategory existing = Subcategory.builder()
                .id(1).category(category).name("Blusas").active(true).build();
        SubcategoryRequest request = new SubcategoryRequest();
        request.setCategoryId(1);
        request.setName("Camisetas");

        given(subcategoryRepository.findById(1)).willReturn(Optional.of(existing));
        given(categoryService.findOrThrow(1)).willReturn(category);
        given(subcategoryRepository.existsByNameIgnoreCaseAndCategoryId("Camisetas", 1)).willReturn(false);
        given(subcategoryRepository.save(any())).willAnswer(inv -> inv.getArgument(0));

        SubcategoryResponse response = subcategoryService.update(1, request);

        assertThat(response.name()).isEqualTo("Camisetas");
    }

    @Test
    void delete_existing_callsRepository() {
        Subcategory existing = Subcategory.builder().id(1).category(category).name("Blusas").build();
        given(subcategoryRepository.findById(1)).willReturn(Optional.of(existing));

        subcategoryService.delete(1);

        verify(subcategoryRepository).deleteById(1);
    }
}
