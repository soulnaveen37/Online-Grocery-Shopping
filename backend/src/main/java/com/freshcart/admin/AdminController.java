package com.freshcart.admin;

import com.freshcart.catalog.CatalogService;
import com.freshcart.common.CurrentUser;
import com.freshcart.user.Role;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import com.freshcart.catalog.ProductDto;
import com.freshcart.catalog.ProductRequest;
import com.freshcart.common.PageResponse;
import com.freshcart.message.MessageDto;
import com.freshcart.message.MessageService;
import com.freshcart.order.OrderDtos;
import com.freshcart.order.OrderService;
import com.freshcart.order.OrderStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminStatsService stats;
    private final CatalogService catalog;
    private final OrderService orders;
    private final MessageService messages;
    private final UserAdminService userAdmin;

    public AdminController(AdminStatsService stats, CatalogService catalog, OrderService orders, MessageService messages,
                           UserAdminService userAdmin) {
        this.stats = stats;
        this.catalog = catalog;
        this.orders = orders;
        this.messages = messages;
        this.userAdmin = userAdmin;
    }

    public record StatusRequest(@NotNull(message = "Status is required") OrderStatus status) {
    }

    @GetMapping("/stats")
    public AdminStatsService.AdminStats stats() {
        return stats.stats();
    }

    @GetMapping("/products")
    public PageResponse<ProductDto> products(@RequestParam(required = false) String q,
                                             @RequestParam(required = false) String category,
                                             @RequestParam(required = false) Integer page,
                                             @RequestParam(required = false) Integer size) {
        return catalog.search(q, category, "newest", page, size, null, true);
    }

    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    public ProductDto create(@Valid @RequestBody ProductRequest req) {
        return catalog.create(req);
    }

    @PutMapping("/products/{id}")
    public ProductDto update(@PathVariable Long id, @Valid @RequestBody ProductRequest req) {
        return catalog.update(id, req);
    }

    @DeleteMapping("/products/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        catalog.deactivate(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/orders")
    public PageResponse<OrderDtos.AdminOrderSummary> orders(@RequestParam(required = false) OrderStatus status,
                                                            @RequestParam(required = false) String q,
                                                            @RequestParam(required = false) Integer page,
                                                            @RequestParam(required = false) Integer size) {
        return orders.adminList(status, q, page, size);
    }

    @PatchMapping("/orders/{id}/status")
    public OrderDtos.OrderDto changeStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest req) {
        return orders.adminChangeStatus(id, req.status());
    }

    @GetMapping("/messages")
    public PageResponse<MessageDto> messages(@RequestParam(required = false) Integer page,
                                             @RequestParam(required = false) Integer size) {
        return messages.list(page, size);
    }

    @PatchMapping("/messages/{id}/read")
    public MessageDto markRead(@PathVariable Long id) {
        return messages.markRead(id);
    }

    @GetMapping("/users")
    public PageResponse<UserAdminService.AdminUserDto> users(@RequestParam(required = false) String q,
                                                             @RequestParam(required = false) Role role,
                                                             @RequestParam(required = false) Integer page,
                                                             @RequestParam(required = false) Integer size) {
        return userAdmin.list(q, role, page, size);
    }

    @PostMapping("/users")
    @ResponseStatus(HttpStatus.CREATED)
    public UserAdminService.AdminUserDto createUser(@AuthenticationPrincipal Jwt jwt,
                                                    @Valid @RequestBody UserAdminService.CreateUserRequest req) {
        return userAdmin.create(CurrentUser.id(jwt), req);
    }

    @PatchMapping("/users/{id}/role")
    public UserAdminService.AdminUserDto changeRole(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                                    @Valid @RequestBody UserAdminService.RoleRequest req) {
        return userAdmin.changeRole(CurrentUser.id(jwt), id, req.role());
    }
}
