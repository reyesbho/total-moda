package com.totalmoda.product.controller;

import com.totalmoda.product.dto.response.AppliedDiscountResponse;
import com.totalmoda.product.dto.response.ProductDetailResponse;
import com.totalmoda.product.exception.GlobalExceptionHandler;
import com.totalmoda.product.exception.ResourceNotFoundException;
import com.totalmoda.product.service.ProductSharePageRenderer;
import com.totalmoda.product.service.PublicCatalogService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.security.servlet.SecurityAutoConfiguration;
import org.springframework.boot.autoconfigure.security.servlet.SecurityFilterAutoConfiguration;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.mockito.BDDMockito.given;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(
        value = PublicShareController.class,
        excludeAutoConfiguration = {
                SecurityAutoConfiguration.class,
                SecurityFilterAutoConfiguration.class
        }
)
@Import({GlobalExceptionHandler.class, ProductSharePageRenderer.class})
@TestPropertySource(properties = {"app.store-name=TotalModa", "app.public-site-url=https://tienda.example/"})
class PublicShareControllerTest {

    @Autowired private MockMvc mockMvc;
    @MockBean  private PublicCatalogService publicCatalogService;

    private ProductDetailResponse product(UUID id, String name, BigDecimal base, BigDecimal fin,
                                          AppliedDiscountResponse discount) {
        return new ProductDetailResponse(
                id, name, "Blusa ligera\n de algodón", base, fin,
                1, "Blusas", 1, "Mujer", null, null, true, discount,
                List.of(),
                List.of(
                        new ProductDetailResponse.ImageResponse(UUID.randomUUID(), "https://cdn.example/b.jpg", 1, false),
                        new ProductDetailResponse.ImageResponse(UUID.randomUUID(), "https://cdn.example/a.jpg", 2, true)
                ),
                Instant.now(), Instant.now()
        );
    }

    @Test
    void rendersOpenGraphTagsWithDiscountedPriceAndRedirect() throws Exception {
        UUID id = UUID.randomUUID();
        given(publicCatalogService.getProduct(id)).willReturn(product(id, "Blusa Floral",
                new BigDecimal("400.00"), new BigDecimal("300.00"),
                new AppliedDiscountResponse("Temporada", "PERCENTAGE", new BigDecimal("25"))));

        mockMvc.perform(get("/api/v1/public/share/products/{id}", id))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith("text/html"))
                .andExpect(header().string("Cache-Control", containsString("max-age=300")))
                .andExpect(content().string(containsString("<meta property=\"og:title\" content=\"Blusa Floral\">")))
                .andExpect(content().string(containsString("og:image\" content=\"https://cdn.example/a.jpg\"")))
                .andExpect(content().string(containsString("$300.00 (antes $400.00) · Blusas — Blusa ligera de algodón")))
                .andExpect(content().string(containsString("og:url\" content=\"https://tienda.example/products/" + id)))
                .andExpect(content().string(containsString("url=https://tienda.example/products/" + id)));
    }

    @Test
    void escapesHtmlInProductData() throws Exception {
        UUID id = UUID.randomUUID();
        given(publicCatalogService.getProduct(id)).willReturn(product(id, "\"><script>alert(1)</script>",
                new BigDecimal("100.00"), new BigDecimal("100.00"), null));

        mockMvc.perform(get("/api/v1/public/share/products/{id}", id))
                .andExpect(status().isOk())
                .andExpect(content().string(not(containsString("<script>"))))
                .andExpect(content().string(containsString("&quot;&gt;&lt;script&gt;")));
    }

    @Test
    void unknownProduct_returns404PageRedirectingToCatalog() throws Exception {
        UUID id = UUID.randomUUID();
        given(publicCatalogService.getProduct(id)).willThrow(new ResourceNotFoundException("nope"));

        mockMvc.perform(get("/api/v1/public/share/products/{id}", id))
                .andExpect(status().isNotFound())
                .andExpect(content().string(containsString("url=https://tienda.example/products\"")))
                .andExpect(content().string(containsString("noindex")));
    }
}
