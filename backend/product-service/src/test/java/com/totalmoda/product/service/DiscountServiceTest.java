package com.totalmoda.product.service;

import com.totalmoda.product.dto.request.DiscountRequest;
import com.totalmoda.product.dto.response.DiscountResponse;
import com.totalmoda.product.entity.Discount;
import com.totalmoda.product.entity.DiscountType;
import com.totalmoda.product.exception.ResourceNotFoundException;
import com.totalmoda.product.repository.DiscountRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class DiscountServiceTest {

    @Mock private DiscountRepository discountRepository;
    @Mock private ProductService productService;
    @Mock private SubcategoryService subcategoryService;
    @Mock private CategoryService categoryService;

    @InjectMocks
    private DiscountService discountService;

    @Test
    void create_globalPercentageDiscount_returnsResponse() {
        DiscountRequest request = new DiscountRequest();
        request.setName("Descuento Global");
        request.setDiscountType(DiscountType.PERCENTAGE);
        request.setValue(new BigDecimal("15"));
        request.setActive(true);

        given(discountRepository.save(any())).willAnswer(inv -> {
            Discount d = inv.getArgument(0);
            return Discount.builder().id(1).name(d.getName())
                    .discountType(d.getDiscountType()).value(d.getValue())
                    .active(d.isActive()).build();
        });

        DiscountResponse response = discountService.create(request);

        assertThat(response.name()).isEqualTo("Descuento Global");
        assertThat(response.discountType()).isEqualTo(DiscountType.PERCENTAGE);
        assertThat(response.value()).isEqualByComparingTo("15");
        assertThat(response.productId()).isNull();
        assertThat(response.categoryId()).isNull();
    }

    @Test
    void getById_notFound_throwsResourceNotFoundException() {
        given(discountRepository.findById(99)).willReturn(Optional.empty());

        assertThatThrownBy(() -> discountService.getById(99))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void update_existing_returnsUpdatedResponse() {
        Discount existing = Discount.builder().id(1).name("Old Discount")
                .discountType(DiscountType.PERCENTAGE).value(new BigDecimal("10")).active(true).build();
        DiscountRequest request = new DiscountRequest();
        request.setName("Updated Discount");
        request.setDiscountType(DiscountType.FIXED);
        request.setValue(new BigDecimal("20"));
        request.setActive(true);

        given(discountRepository.findById(1)).willReturn(Optional.of(existing));
        given(discountRepository.save(any())).willAnswer(inv -> inv.getArgument(0));

        DiscountResponse response = discountService.update(1, request);

        assertThat(response.name()).isEqualTo("Updated Discount");
        assertThat(response.discountType()).isEqualTo(DiscountType.FIXED);
        assertThat(response.value()).isEqualByComparingTo("20");
    }

    @Test
    void delete_existing_callsRepository() {
        Discount existing = Discount.builder().id(1).name("Promo").discountType(DiscountType.FIXED)
                .value(new BigDecimal("5")).active(true).build();
        given(discountRepository.findById(1)).willReturn(Optional.of(existing));

        discountService.delete(1);

        verify(discountRepository).deleteById(1);
    }

    @Test
    void listAll_returnsAllDiscounts() {
        given(discountRepository.findAll()).willReturn(
                List.of(Discount.builder().id(1).name("10% Off").discountType(DiscountType.PERCENTAGE)
                        .value(new BigDecimal("10")).active(true).build()));

        List<DiscountResponse> result = discountService.listAll();

        assertThat(result).hasSize(1);
        assertThat(result.get(0).name()).isEqualTo("10% Off");
    }
}
