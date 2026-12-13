package com.freshcart.catalog;

import java.math.BigDecimal;
import java.util.List;

/** Product plus up to 4 related products. */
public record ProductDetailDto(Long id, String name, String slug, String description, BigDecimal price, BigDecimal mrp,
                               String unit, int stock, String imageUrl, ProductDto.CategoryRef category,
                               boolean active, boolean featured, List<ProductDto> related) {

    public static ProductDetailDto of(ProductDto p, List<ProductDto> related) {
        return new ProductDetailDto(p.id(), p.name(), p.slug(), p.description(), p.price(), p.mrp(), p.unit(),
                p.stock(), p.imageUrl(), p.category(), p.active(), p.featured(), related);
    }
}
