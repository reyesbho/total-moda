package com.totalmoda.product.service;

import com.totalmoda.product.dto.request.BrandRequest;
import com.totalmoda.product.dto.response.BrandResponse;
import com.totalmoda.product.entity.Brand;
import com.totalmoda.product.exception.ConflictException;
import com.totalmoda.product.exception.ResourceNotFoundException;
import com.totalmoda.product.repository.BrandRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class BrandServiceTest {

    @Mock private BrandRepository brandRepository;

    @InjectMocks
    private BrandService brandService;

    @Test
    void create_success_returnsBrandResponse() {
        BrandRequest request = new BrandRequest();
        request.setName("Nike");

        given(brandRepository.existsByNameIgnoreCase("Nike")).willReturn(false);
        given(brandRepository.save(any())).willAnswer(inv -> {
            Brand b = inv.getArgument(0);
            return Brand.builder().id(1).name(b.getName()).build();
        });

        BrandResponse response = brandService.create(request);

        assertThat(response.id()).isEqualTo(1);
        assertThat(response.name()).isEqualTo("Nike");
    }

    @Test
    void create_duplicateName_throwsConflict() {
        BrandRequest request = new BrandRequest();
        request.setName("Nike");
        given(brandRepository.existsByNameIgnoreCase("Nike")).willReturn(true);

        assertThatThrownBy(() -> brandService.create(request))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void update_success_returnsUpdatedResponse() {
        Brand existing = Brand.builder().id(1).name("Adidas").build();
        BrandRequest request = new BrandRequest();
        request.setName("Adidas Premium");

        given(brandRepository.findById(1)).willReturn(Optional.of(existing));
        given(brandRepository.existsByNameIgnoreCase("Adidas Premium")).willReturn(false);
        given(brandRepository.save(any())).willAnswer(inv -> inv.getArgument(0));

        BrandResponse response = brandService.update(1, request);

        assertThat(response.name()).isEqualTo("Adidas Premium");
    }

    @Test
    void update_sameNameIgnoreCase_doesNotThrowConflict() {
        Brand existing = Brand.builder().id(1).name("Nike").build();
        BrandRequest request = new BrandRequest();
        request.setName("nike");

        given(brandRepository.findById(1)).willReturn(Optional.of(existing));
        given(brandRepository.save(any())).willAnswer(inv -> inv.getArgument(0));

        assertThatCode(() -> brandService.update(1, request)).doesNotThrowAnyException();
    }

    @Test
    void update_conflictingName_throwsConflict() {
        Brand existing = Brand.builder().id(1).name("Adidas").build();
        BrandRequest request = new BrandRequest();
        request.setName("Nike");

        given(brandRepository.findById(1)).willReturn(Optional.of(existing));
        given(brandRepository.existsByNameIgnoreCase("Nike")).willReturn(true);

        assertThatThrownBy(() -> brandService.update(1, request))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void delete_existing_callsRepository() {
        Brand brand = Brand.builder().id(1).name("Puma").build();
        given(brandRepository.findById(1)).willReturn(Optional.of(brand));

        brandService.delete(1);

        verify(brandRepository).deleteById(1);
    }

    @Test
    void getById_notFound_throwsResourceNotFoundException() {
        given(brandRepository.findById(99)).willReturn(Optional.empty());

        assertThatThrownBy(() -> brandService.getById(99))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void listAll_returnsAllBrandsOrdered() {
        given(brandRepository.findAllByOrderByNameAsc()).willReturn(
                List.of(Brand.builder().id(1).name("Adidas").build(),
                        Brand.builder().id(2).name("Nike").build()));

        List<BrandResponse> result = brandService.listAll();

        assertThat(result).hasSize(2);
        assertThat(result.get(0).name()).isEqualTo("Adidas");
    }
}
