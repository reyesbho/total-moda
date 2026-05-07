package com.totalmoda.product.service;

import com.totalmoda.product.dto.request.CategoryRequest;
import com.totalmoda.product.dto.response.CategoryResponse;
import com.totalmoda.product.entity.Category;
import com.totalmoda.product.exception.ConflictException;
import com.totalmoda.product.exception.ResourceNotFoundException;
import com.totalmoda.product.repository.CategoryRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CategoryServiceTest {

    @Mock
    private CategoryRepository categoryRepository;

    @InjectMocks
    private CategoryService categoryService;

    @Test
    void create_success() {
        CategoryRequest request = new CategoryRequest();
        request.setName("Ropa de Mujer");
        request.setDescription("Desc");

        when(categoryRepository.existsByNameIgnoreCase("Ropa de Mujer")).thenReturn(false);
        when(categoryRepository.save(any())).thenAnswer(inv -> {
            Category c = inv.getArgument(0);
            c.setId(1);
            return c;
        });

        CategoryResponse response = categoryService.create(request);

        assertThat(response.name()).isEqualTo("Ropa de Mujer");
        verify(categoryRepository).save(any());
    }

    @Test
    void create_duplicateName_throwsConflict() {
        CategoryRequest request = new CategoryRequest();
        request.setName("Ropa de Mujer");

        when(categoryRepository.existsByNameIgnoreCase("Ropa de Mujer")).thenReturn(true);

        assertThatThrownBy(() -> categoryService.create(request))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void getById_notFound_throwsResourceNotFound() {
        when(categoryRepository.findById(99)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> categoryService.getById(99))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void delete_existing_callsRepository() {
        Category category = Category.builder().id(1).name("Test").build();
        when(categoryRepository.findById(1)).thenReturn(Optional.of(category));

        categoryService.delete(1);

        verify(categoryRepository).deleteById(1);
    }
}
