package com.totalmoda.product.controller;

import com.totalmoda.product.dto.request.PublicProductFilter;
import com.totalmoda.product.exception.GlobalExceptionHandler;
import com.totalmoda.product.service.PublicCatalogService;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.security.servlet.SecurityAutoConfiguration;
import org.springframework.boot.autoconfigure.security.servlet.SecurityFilterAutoConfiguration;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(
        value = PublicCatalogController.class,
        excludeAutoConfiguration = {SecurityAutoConfiguration.class, SecurityFilterAutoConfiguration.class}
)
@Import(GlobalExceptionHandler.class)
class PublicCatalogControllerTest {

    @Autowired private MockMvc mockMvc;
    @MockBean  private PublicCatalogService publicCatalogService;

    @Test
    void bindsFiltersFromQueryParams() throws Exception {
        given(publicCatalogService.search(any(), any())).willReturn(Page.empty());

        mockMvc.perform(get("/api/v1/public/products")
                        .param("categoryId", "2")
                        .param("sizes", "S,M, ,M")
                        .param("colors", "Rojo")
                        .param("minPrice", "100")
                        .param("search", "  blusa "))
                .andExpect(status().isOk());

        ArgumentCaptor<PublicProductFilter> filter = ArgumentCaptor.forClass(PublicProductFilter.class);
        verify(publicCatalogService).search(filter.capture(), any());
        assertThat(filter.getValue().categoryId()).isEqualTo(2);
        assertThat(filter.getValue().sizes()).containsExactly("S", "M");
        assertThat(filter.getValue().colors()).containsExactly("Rojo");
        assertThat(filter.getValue().minPrice()).isEqualByComparingTo("100");
        assertThat(filter.getValue().maxPrice()).isNull();
        assertThat(filter.getValue().search()).isEqualTo("blusa");
    }

    @Test
    void sanitize_dropsUnknownSortFields_capsPageSize_andAddsIdTieBreaker() {
        Pageable result = PublicCatalogController.sanitize(
                PageRequest.of(2, 500, Sort.by("createdBy").and(Sort.by(Sort.Direction.ASC, "basePrice"))));

        assertThat(result.getPageNumber()).isEqualTo(2);
        assertThat(result.getPageSize()).isEqualTo(60);
        assertThat(result.getSort().toList()).extracting(Sort.Order::getProperty)
                .containsExactly("basePrice", "id");
    }

    @Test
    void sanitize_defaultsToNewestFirst() {
        Pageable result = PublicCatalogController.sanitize(PageRequest.of(0, 20, Sort.by("hacked")));

        Sort.Order first = result.getSort().toList().get(0);
        assertThat(first.getProperty()).isEqualTo("createdAt");
        assertThat(first.getDirection()).isEqualTo(Sort.Direction.DESC);
    }

    @Test
    void filtersEndpoint_isExposed() throws Exception {
        mockMvc.perform(get("/api/v1/public/products/filters")).andExpect(status().isOk());
        verify(publicCatalogService).filters();
    }
}
