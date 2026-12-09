package com.totalmoda.product.repository;

import com.totalmoda.product.controller.PublicCatalogControllerTestAccess;
import com.totalmoda.product.entity.Brand;
import com.totalmoda.product.entity.Product;
import com.totalmoda.product.entity.Subcategory;
import com.totalmoda.product.entity.Variant;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.MountableFile;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Valida las consultas JPQL del catálogo público contra PostgreSQL real (Flyway incluido):
 * filtros por talla/color sobre la misma variante, rango de precio, búsqueda con comodines escapados,
 * orden y las opciones de filtros.
 */
@Tag("integration")
@Testcontainers
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
class PublicCatalogRepositoryTest {

    @Container
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine")
            // Mismas extensiones que docker-compose (pg_trgm, etc.), necesarias para las migraciones
            .withCopyFileToContainer(MountableFile.forHostPath("../init-extensions.sql"),
                    "/docker-entrypoint-initdb.d/init-extensions.sql");

    @DynamicPropertySource
    static void datasource(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
    }

    @Autowired private TestEntityManager em;
    @Autowired private ProductRepository productRepository;
    @Autowired private VariantRepository variantRepository;
    @Autowired private SubcategoryRepository subcategoryRepository;

    private Product blusa;     // Blusas · 300 · S-Rojo, M-Azul
    private Product camisa;    // Camisas · marca "Zara Test" · 500 · M-Rojo, (L-Verde inactiva)
    private Product algodon;   // Blusas · 150 · XL-Negro

    @BeforeEach
    void setUp() {
        Subcategory blusas = subcategoryRepository.findById(1).orElseThrow();   // seed V7: Ropa de Mujer / Blusas
        Subcategory camisas = subcategoryRepository.findById(5).orElseThrow();  // seed V7: Ropa de Hombre / Camisas
        Brand zara = em.persist(Brand.builder().name("Zara Test").build());

        blusa = product("Blusa Floral", blusas, null, "300.00", true);
        variant(blusa, "S", "Rojo", true);
        variant(blusa, "M", "Azul", true);

        camisa = product("Camisa Oxford", camisas, zara, "500.00", true);
        variant(camisa, "M", "Rojo", true);
        variant(camisa, "L", "Verde", false);

        algodon = product("Blusa 100% algodón", blusas, null, "150.00", true);
        variant(algodon, "XL", "Negro", true).setBarcode("7501234567890");

        Product oculto = product("Oculto", blusas, null, "9999.00", false);
        variant(oculto, "XXS", "Rosa", true);

        em.flush();
        em.clear();
    }

    @Test
    void withoutFilters_returnsOnlyActiveProducts() {
        assertThat(ids(search(null, null, List.of(), List.of(), null, null)))
                .containsExactlyInAnyOrder(blusa.getId(), camisa.getId(), algodon.getId());
    }

    @Test
    void sizeFilter_matchesAnyActiveVariant() {
        assertThat(ids(search(null, null, List.of("M"), List.of(), null, null)))
                .containsExactlyInAnyOrder(blusa.getId(), camisa.getId());
    }

    @Test
    void sizeAndColor_mustMatchTheSameVariant() {
        // La blusa tiene M (Azul) y Rojo (S), pero no "M en Rojo"
        assertThat(ids(search(null, null, List.of("M"), List.of("Rojo"), null, null)))
                .containsExactly(camisa.getId());
    }

    @Test
    void inactiveVariants_doNotMatch() {
        assertThat(search(null, null, List.of(), List.of("Verde"), null, null).getTotalElements()).isZero();
    }

    @Test
    void priceRange_onBasePrice() {
        assertThat(ids(search(null, null, List.of(), List.of(), "200", "400")))
                .containsExactly(blusa.getId());
    }

    @Test
    void search_matchesBrandAndSubcategoryNames() {
        assertThat(ids(search("%zara%", null, List.of(), List.of(), null, null))).containsExactly(camisa.getId());
        assertThat(ids(search("%camisas%", null, List.of(), List.of(), null, null))).containsExactly(camisa.getId());
    }

    @Test
    void search_treatsLikeWildcardsAsText() {
        // Sin escapar, "a_g" coincidiría con "alg" de "algodón"
        assertThat(search("%a\\_g%", null, List.of(), List.of(), null, null).getTotalElements()).isZero();
        assertThat(ids(search("%100\\%%", null, List.of(), List.of(), null, null))).containsExactly(algodon.getId());
    }

    @Test
    void categoryFilter_andCountQuery() {
        Page<Product> page = search(null, 1, List.of(), List.of(), null, null, PageRequest.of(0, 1, Sort.by("basePrice")));
        assertThat(page.getTotalElements()).isEqualTo(2);
        assertThat(page.getTotalPages()).isEqualTo(2);
        assertThat(ids(page)).containsExactly(algodon.getId());
    }

    @Test
    void sanitizedSort_byPriceDescending() {
        Pageable pageable = PublicCatalogControllerTestAccess.sanitize(
                PageRequest.of(0, 20, Sort.by(Sort.Direction.DESC, "basePrice")));
        assertThat(ids(search(null, null, List.of(), List.of(), null, null, pageable)))
                .containsExactly(camisa.getId(), blusa.getId(), algodon.getId());
    }

    @Test
    void filterOptions_onlyFromActiveProductsAndVariants() {
        assertThat(variantRepository.findDistinctPublicSizes()).containsExactlyInAnyOrder("S", "M", "XL");
        assertThat(variantRepository.findDistinctPublicColors()).containsExactly("Azul", "Negro", "Rojo");

        Object[] range = productRepository.findActivePriceRange().get(0);
        assertThat((BigDecimal) range[0]).isEqualByComparingTo("150.00");
        assertThat((BigDecimal) range[1]).isEqualByComparingTo("500.00");

        assertThat(subcategoryRepository.findPublicWithActiveProducts())
                .extracting(Subcategory::getName)
                .containsExactly("Blusas", "Camisas");
    }

    // ── Búsqueda del inventario (nombre, SKU o código de barras; incluye inactivos) ──

    @Test
    void inventorySearch_byProductName_includesInactive_orderedByNameAndSku() {
        assertThat(variantRepository.searchForInventory("%blusa%", "blusa", PageRequest.of(0, 20)).getContent())
                .extracting(v -> v.getProduct().getName() + "/" + v.getSize())
                .containsExactly("Blusa 100% algodón/XL", "Blusa Floral/M", "Blusa Floral/S");
        assertThat(variantRepository.searchForInventory("%oculto%", "oculto", PageRequest.of(0, 20)).getTotalElements())
                .isEqualTo(1);
    }

    @Test
    void inventorySearch_bySkuFragment_andExactBarcode() {
        assertThat(variantRepository.searchForInventory("%oxford-l%", "oxford-l", PageRequest.of(0, 20)).getContent())
                .extracting(Variant::getSize).containsExactly("L");
        assertThat(variantRepository.searchForInventory("%7501234567890%", "7501234567890", PageRequest.of(0, 20)).getContent())
                .extracting(Variant::getColor).containsExactly("Negro");
        // El código de barras es exacto: un fragmento no coincide por barcode
        assertThat(variantRepository.searchForInventory("%75012%", "75012", PageRequest.of(0, 20)).getTotalElements()).isZero();
    }

    // ── helpers ──────────────────────────────────────────────────────────────

    private Page<Product> search(String search, Integer categoryId, List<String> sizes, List<String> colors,
                                 String min, String max) {
        return search(search, categoryId, sizes, colors, min, max, PageRequest.of(0, 20, Sort.by("name")));
    }

    private Page<Product> search(String search, Integer categoryId, List<String> sizes, List<String> colors,
                                 String min, String max, Pageable pageable) {
        boolean filterSizes = !sizes.isEmpty();
        boolean filterColors = !colors.isEmpty();
        return productRepository.findPublicProducts(
                null, categoryId, null, search,
                min != null ? new BigDecimal(min) : null, max != null ? new BigDecimal(max) : null,
                filterSizes || filterColors,
                filterSizes, filterSizes ? sizes : List.of(""),
                filterColors, filterColors ? colors : List.of(""),
                pageable);
    }

    private static List<UUID> ids(Page<Product> page) {
        return page.getContent().stream().map(Product::getId).toList();
    }

    private Product product(String name, Subcategory subcategory, Brand brand, String price, boolean active) {
        return em.persist(Product.builder()
                .name(name)
                .subcategory(subcategory)
                .brand(brand)
                .basePrice(new BigDecimal(price))
                .active(active)
                .createdBy(UUID.randomUUID())
                .build());
    }

    private Variant variant(Product product, String size, String color, boolean active) {
        return em.persist(Variant.builder()
                .product(product)
                .size(size)
                .color(color)
                .sku(product.getName().replaceAll("\\W", "") + "-" + size + "-" + color)
                .active(active)
                .build());
    }
}
