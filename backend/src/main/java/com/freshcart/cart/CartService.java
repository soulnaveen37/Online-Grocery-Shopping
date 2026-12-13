package com.freshcart.cart;

import com.freshcart.catalog.Product;
import com.freshcart.catalog.ProductRepository;
import com.freshcart.common.ApiException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CartService {

    private final CartItemRepository items;
    private final ProductRepository products;

    public CartService(CartItemRepository items, ProductRepository products) {
        this.items = items;
        this.products = products;
    }

    @Transactional(readOnly = true)
    public CartDto get(Long userId) {
        return CartDto.of(items.findByUserIdOrderByIdAsc(userId));
    }

    @Transactional
    public CartDto add(Long userId, Long productId, int quantity) {
        Product p = activeProduct(productId);
        CartItem ci = items.findByUserIdAndProductId(userId, productId).orElse(null);
        int newQty = (ci == null ? 0 : ci.getQuantity()) + quantity;
        checkStock(p, newQty);
        if (ci == null) {
            items.save(new CartItem(userId, p, newQty));
        } else {
            ci.setQuantity(newQty);
        }
        items.flush();
        return get(userId);
    }

    @Transactional
    public CartDto update(Long userId, Long productId, int quantity) {
        if (quantity <= 0) {
            items.deleteItem(userId, productId);
            return get(userId);
        }
        CartItem ci = items.findByUserIdAndProductId(userId, productId)
                .orElseThrow(() -> ApiException.notFound("Item is not in your cart."));
        checkStock(ci.getProduct(), quantity);
        ci.setQuantity(quantity);
        items.flush();
        return get(userId);
    }

    @Transactional
    public CartDto remove(Long userId, Long productId) {
        items.deleteItem(userId, productId);
        return get(userId);
    }

    @Transactional
    public CartDto clear(Long userId) {
        items.deleteAllForUser(userId);
        return get(userId);
    }

    private Product activeProduct(Long id) {
        Product p = products.findById(id).orElseThrow(() -> ApiException.notFound("Product not found."));
        if (!p.isActive()) throw ApiException.notFound("Product not found.");
        return p;
    }

    private static void checkStock(Product p, int qty) {
        if (qty > p.getStock()) {
            throw ApiException.conflict("Only " + p.getStock() + " left for " + p.getName() + ".");
        }
    }
}
