package com.freshcart.catalog;

import com.freshcart.common.Money;

import java.math.BigDecimal;

public record ProductDto(Long id, String name, String slug, String description, BigDecimal price, BigDecimal mrp,
                         String unit, int stock, String imageUrl, CategoryRef category, boolean active, boolean featured,
                         long version) {

    public record CategoryRef(Long id, String name, String slug) {
    }

    public static ProductDto of(Product p) {
        Category c = p.getCategory();
        return new ProductDto(p.getId(), p.getName(), p.getSlug(), p.getDescription(), Money.of(p.getPrice()),
                Money.of(p.getMrp()), p.getUnit(), p.getStock(), p.getImageUrl(),
                new CategoryRef(c.getId(), c.getName(), c.getSlug()), p.isActive(), p.isFeatured(), p.getVersion());
    }
}
