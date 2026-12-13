package com.freshcart.order;

import com.freshcart.common.CurrentUser;
import com.freshcart.common.PageResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orders;

    public OrderController(OrderService orders) {
        this.orders = orders;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderDtos.OrderDto checkout(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody CheckoutRequest req) {
        return orders.checkout(CurrentUser.id(jwt), req);
    }

    @GetMapping
    public PageResponse<OrderDtos.OrderSummary> list(@AuthenticationPrincipal Jwt jwt,
                                                     @RequestParam(required = false) Integer page,
                                                     @RequestParam(required = false) Integer size) {
        return orders.list(CurrentUser.id(jwt), page, size);
    }

    @GetMapping("/{id}")
    public OrderDtos.OrderDto get(@AuthenticationPrincipal Jwt jwt, org.springframework.security.core.Authentication auth,
                                  @PathVariable Long id) {
        return orders.get(CurrentUser.id(jwt), CurrentUser.isAdmin(auth), id);
    }

    @PostMapping("/{id}/cancel")
    public OrderDtos.OrderDto cancel(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return orders.cancel(CurrentUser.id(jwt), id);
    }
}
