package com.freshcart.catalog;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record ProductRequest(
        @NotBlank(message = "Name is required") @Size(max = 150) String name,
        @NotBlank(message = "Description is required") @Size(max = 2000) String description,
        @NotNull(message = "Price is required") @DecimalMin(value = "0.01", message = "Price must be positive") @Digits(integer = 8, fraction = 2) BigDecimal price,
        @NotNull(message = "MRP is required") @DecimalMin(value = "0.01", message = "MRP must be positive") @Digits(integer = 8, fraction = 2) BigDecimal mrp,
        @NotBlank(message = "Unit is required") @Size(max = 40) String unit,
        @NotNull(message = "Stock is required") @Min(value = 0, message = "Stock cannot be negative") @Max(1_000_000) Integer stock,
        @NotBlank(message = "Image URL is required") @Size(max = 500) @Pattern(regexp = "^https://images\\.unsplash\\.com/.+", message = "Image URL must be an https://images.unsplash.com/ link") String imageUrl,
        @NotNull(message = "Category is required") Long categoryId,
        Boolean active,
        Boolean featured,
        /** Optimistic-lock version from the admin form; a stale value is rejected with 409. */
        Long version) {
}
