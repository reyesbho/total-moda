package com.totalmoda.product.dto.request;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public class VariantRequest {

    @NotBlank
    @Size(max = 20)
    private String size;

    @NotBlank
    @Size(max = 50)
    private String color;

    @NotBlank
    @Size(max = 100)
    private String sku;

    /**
     * Codigo de barras opcional. Cuando se provee, debe cumplir:
     * - Longitud maxima 50 caracteres (cubre EAN-13=13, UPC-A=12, Code128 variable)
     * - Solo caracteres ASCII imprimibles (sin espacios ni caracteres de control)
     *   para compatibilidad con lectores de hardware y sistemas legacy.
     * NULL / ausente = la variante no tiene codigo de barras asignado manualmente.
     * Para generar uno automaticamente usar POST /api/v1/variants/{id}/barcode/generate.
     */
    @Size(max = 50, message = "barcode must not exceed 50 characters")
    @Pattern(
        regexp = "^[\\x21-\\x7E]+$",
        message = "barcode must contain only printable ASCII characters without spaces"
    )
    private String barcode;

    @DecimalMin(value = "0.01")
    @Digits(integer = 10, fraction = 2)
    private BigDecimal priceOverride;

    private boolean active = true;

    public String getSize() { return size; }
    public void setSize(String size) { this.size = size; }
    public String getColor() { return color; }
    public void setColor(String color) { this.color = color; }
    public String getSku() { return sku; }
    public void setSku(String sku) { this.sku = sku; }
    public String getBarcode() { return barcode; }
    public void setBarcode(String barcode) { this.barcode = barcode; }
    public BigDecimal getPriceOverride() { return priceOverride; }
    public void setPriceOverride(BigDecimal priceOverride) { this.priceOverride = priceOverride; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
