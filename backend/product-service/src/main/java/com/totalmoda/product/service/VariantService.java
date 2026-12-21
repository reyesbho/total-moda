package com.totalmoda.product.service;

import com.totalmoda.product.config.EvictPublicCatalog;
import com.totalmoda.product.dto.request.VariantRequest;
import com.totalmoda.product.dto.response.BarcodeResponse;
import com.totalmoda.product.dto.response.VariantDetailResponse;
import com.totalmoda.product.dto.response.VariantSearchResponse;
import com.totalmoda.product.entity.Variant;
import com.totalmoda.product.exception.ConflictException;
import com.totalmoda.product.exception.ResourceNotFoundException;
import com.totalmoda.product.repository.VariantRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class VariantService {

    private static final String EAN13_PREFIX = "200";
    private static final int EAN13_DATA_DIGITS = 9;

    private final SecureRandom secureRandom = new SecureRandom();

    private final VariantRepository variantRepository;
    private final ProductService productService;

    @Transactional(readOnly = true)
    public List<VariantDetailResponse> listByProduct(UUID productId) {
        return variantRepository.findAllByProductIdAndActiveTrue(productId).stream()
                .map(VariantDetailResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public VariantDetailResponse getById(UUID id) {
        return VariantDetailResponse.from(findOrThrow(id));
    }

    @Transactional(readOnly = true)
    public VariantDetailResponse getBySku(String sku) {
        Variant variant = variantRepository.findBySku(sku)
                .orElseThrow(() -> new ResourceNotFoundException("Variant not found for SKU: " + sku));
        return VariantDetailResponse.from(variant);
    }

    @Transactional(readOnly = true)
    public VariantDetailResponse getByBarcode(String barcode) {
        Variant variant = variantRepository.findByBarcode(barcode)
                .orElseThrow(() -> new ResourceNotFoundException("Variant not found for barcode: " + barcode));
        return VariantDetailResponse.from(variant);
    }

    /** Genera un codigo EAN-13 aleatorio sin persistir nada. */
    public BarcodeResponse generateRandomBarcode() {
        return new BarcodeResponse(buildEan13());
    }

    @Transactional
    @EvictPublicCatalog
    public VariantDetailResponse create(UUID productId, VariantRequest request) {
        var product = productService.findOrThrow(productId);
        if (variantRepository.existsBySku(request.getSku())) {
            throw new ConflictException("SKU already exists: " + request.getSku());
        }
        if (request.getBarcode() != null && variantRepository.existsByBarcode(request.getBarcode())) {
            throw new ConflictException("Barcode already exists: " + request.getBarcode());
        }
        Variant variant = Variant.builder()
                .product(product)
                .size(request.getSize())
                .color(request.getColor())
                .sku(request.getSku())
                .barcode(request.getBarcode())
                .priceOverride(request.getPriceOverride())
                .active(request.isActive())
                .build();
        return VariantDetailResponse.from(variantRepository.save(variant));
    }

    @Transactional
    @EvictPublicCatalog
    public VariantDetailResponse update(UUID id, VariantRequest request) {
        Variant variant = findOrThrow(id);
        if (!variant.getSku().equals(request.getSku()) && variantRepository.existsBySku(request.getSku())) {
            throw new ConflictException("SKU already exists: " + request.getSku());
        }
        // Verifica unicidad de barcode solo si cambio (permite re-enviar el mismo valor)
        String newBarcode = request.getBarcode();
        if (newBarcode != null
                && !newBarcode.equals(variant.getBarcode())
                && variantRepository.existsByBarcode(newBarcode)) {
            throw new ConflictException("Barcode already exists: " + newBarcode);
        }
        variant.setSize(request.getSize());
        variant.setColor(request.getColor());
        variant.setSku(request.getSku());
        variant.setBarcode(newBarcode);  // null limpia el barcode existente (comportamiento intencional)
        variant.setPriceOverride(request.getPriceOverride());
        variant.setActive(request.isActive());
        return VariantDetailResponse.from(variantRepository.save(variant));
    }

    @Transactional
    @EvictPublicCatalog
    public void delete(UUID id) {
        findOrThrow(id);
        variantRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public Page<VariantSearchResponse> searchByProductName(String productName, Pageable pageable) {
        return variantRepository
                .searchActiveByProductName(productName.trim(), pageable)
                .map(VariantSearchResponse::from);
    }

    /** Búsqueda por nombre de producto, SKU o código de barras (consulta de inventario). */
    @Transactional(readOnly = true)
    public Page<VariantSearchResponse> searchForInventory(String query, Pageable pageable) {
        String term = query.trim();
        String escaped = term.toLowerCase(Locale.ROOT)
                .replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
        return variantRepository
                .searchForInventory("%" + escaped + "%", term, pageable)
                .map(VariantSearchResponse::from);
    }

    Variant findOrThrow(UUID id) {
        return variantRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Variant not found: " + id));
    }

    // -------------------------------------------------------------------------
    // Algoritmo EAN-13 privado
    // -------------------------------------------------------------------------

    /**
     * Construye un codigo EAN-13 valido con prefijo interno "200".
     * Formato: [200][9 digitos aleatorios][1 digito verificador] = 13 digitos.
     */
    private String buildEan13() {
        String dataDigits = EAN13_PREFIX + generateRandomDigits(EAN13_DATA_DIGITS);
        char checkDigit = calculateEan13CheckDigit(dataDigits);
        return dataDigits + checkDigit;
    }

    /**
     * Genera una cadena de {@code count} digitos decimales aleatorios usando SecureRandom.
     * Se usa SecureRandom (no Random) porque aunque no es un secreto criptografico,
     * evita la predecibilidad en entornos multi-hilo de alta concurrencia.
     */
    private String generateRandomDigits(int count) {
        StringBuilder sb = new StringBuilder(count);
        for (int i = 0; i < count; i++) {
            sb.append(secureRandom.nextInt(10)); // 0-9
        }
        return sb.toString();
    }

    /**
     * Calcula el digito verificador EAN-13 para los 12 primeros digitos del codigo.
     *
     * Algoritmo GS1 EAN-13:
     *   - Los pesos alternan: 1, 3, 1, 3, ... para posiciones 1..12 (1-indexado).
     *   - Suma = sum(digito[i] * peso[i]) para i = 1..12
     *   - CheckDigit = (10 - (Suma mod 10)) mod 10
     *
     * El segundo mod 10 garantiza que si Suma mod 10 == 0, el checkDigit sea 0 (no 10).
     *
     * @param twelveDigits los primeros 12 digitos del codigo (sin checkdigit)
     * @return el caracter '0'-'9' del digito verificador
     */
    static char calculateEan13CheckDigit(String twelveDigits) {
        if (twelveDigits == null || twelveDigits.length() != 12) {
            throw new IllegalArgumentException(
                "EAN-13 check digit calculation requires exactly 12 digits, got: "
                + (twelveDigits == null ? "null" : twelveDigits.length())
            );
        }
        int sum = 0;
        for (int i = 0; i < 12; i++) {
            int digit = Character.getNumericValue(twelveDigits.charAt(i));
            int weight = (i % 2 == 0) ? 1 : 3; // posicion 0-indexada: par=peso1, impar=peso3
            sum += digit * weight;
        }
        int checkDigit = (10 - (sum % 10)) % 10;
        return (char) ('0' + checkDigit);
    }
}
