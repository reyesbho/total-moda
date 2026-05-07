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
    public BigDecimal getPriceOverride() { return priceOverride; }
    public void setPriceOverride(BigDecimal priceOverride) { this.priceOverride = priceOverride; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
