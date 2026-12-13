package com.freshcart.cart;

import com.freshcart.common.Money;

import java.math.BigDecimal;
import java.util.List;

public record CartDto(List<Item> items, int itemCount, BigDecimal subtotal, BigDecimal deliveryFee, BigDecimal total) {

    public record Item(Long productId, String name, String slug, String imageUrl, String unit, BigDecimal price,
                       int quantity, BigDecimal lineTotal, int stock) {
    }

    public static CartDto of(List<CartItem> rows) {
        List<Item> items = rows.stream().map(ci -> {
            var p = ci.getProduct();
            BigDecimal price = Money.of(p.getPrice());
            return new Item(p.getId(), p.getName(), p.getSlug(), p.getImageUrl(), p.getUnit(), price,
                    ci.getQuantity(), Money.of(price.multiply(BigDecimal.valueOf(ci.getQuantity()))), p.getStock());
        }).toList();
        BigDecimal subtotal = Money.of(items.stream().map(Item::lineTotal).reduce(BigDecimal.ZERO, BigDecimal::add));
        BigDecimal fee = Money.deliveryFee(subtotal);
        int count = items.stream().mapToInt(Item::quantity).sum();
        return new CartDto(items, count, subtotal, fee, Money.of(subtotal.add(fee)));
    }
}
