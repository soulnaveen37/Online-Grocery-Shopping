package com.freshcart.cart;

import com.freshcart.common.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartService cart;

    public CartController(CartService cart) {
        this.cart = cart;
    }

    public record AddItemRequest(@NotNull(message = "productId is required") Long productId,
                                 @NotNull @Min(value = 1, message = "Quantity must be at least 1") @Max(1000) Integer quantity) {
    }

    public record UpdateItemRequest(@NotNull @Min(value = 0, message = "Quantity cannot be negative") @Max(1000) Integer quantity) {
    }

    @GetMapping
    public CartDto get(@AuthenticationPrincipal Jwt jwt) {
        return cart.get(CurrentUser.id(jwt));
    }

    @PostMapping("/items")
    public CartDto add(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody AddItemRequest req) {
        return cart.add(CurrentUser.id(jwt), req.productId(), req.quantity());
    }

    @PatchMapping("/items/{productId}")
    public CartDto update(@AuthenticationPrincipal Jwt jwt, @PathVariable Long productId,
                          @Valid @RequestBody UpdateItemRequest req) {
        return cart.update(CurrentUser.id(jwt), productId, req.quantity());
    }

    @DeleteMapping("/items/{productId}")
    public CartDto remove(@AuthenticationPrincipal Jwt jwt, @PathVariable Long productId) {
        return cart.remove(CurrentUser.id(jwt), productId);
    }

    @DeleteMapping
    public CartDto clear(@AuthenticationPrincipal Jwt jwt) {
        return cart.clear(CurrentUser.id(jwt));
    }
}
