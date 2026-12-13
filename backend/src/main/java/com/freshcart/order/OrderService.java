package com.freshcart.order;

import com.freshcart.cart.CartItem;
import com.freshcart.cart.CartItemRepository;
import com.freshcart.catalog.Product;
import com.freshcart.catalog.ProductRepository;
import com.freshcart.common.ApiException;
import com.freshcart.common.FieldValidationException;
import com.freshcart.common.Money;
import com.freshcart.common.PageResponse;
import com.freshcart.user.User;
import com.freshcart.user.UserAddressRepository;
import com.freshcart.user.UserRepository;
import com.freshcart.user.UserAddress;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.Year;
import java.time.ZoneOffset;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class OrderService {

    private static final char[] REF_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".toCharArray();
    private final SecureRandom random = new SecureRandom();

    private final OrderRepository orders;
    private final CartItemRepository cartItems;
    private final ProductRepository products;
    private final UserRepository users;
    private final UserAddressRepository addresses;

    public OrderService(OrderRepository orders, CartItemRepository cartItems, ProductRepository products,
                        UserRepository users, UserAddressRepository addresses) {
        this.orders = orders;
        this.cartItems = cartItems;
        this.products = products;
        this.users = users;
        this.addresses = addresses;
    }

    /**
     * Places an order from the user's cart. Product rows are locked with SELECT ... FOR UPDATE (in id order),
     * so two concurrent checkouts for the last unit serialize and the loser gets a 409.
     */
    @Transactional
    public OrderDtos.OrderDto checkout(Long userId, CheckoutRequest req) {
        String paymentRef = paymentRef(req);
        // Lock the user row FIRST (locking read, before any plain read) so double-submitted checkouts for the same
        // user run one after another; the second then reads the already-emptied cart instead of a stale snapshot.
        User user = users.findByIdForUpdate(userId).orElseThrow(() -> ApiException.unauthorized("Account not found."));
        List<CartItem> cart = cartItems.findByUserIdOrderByIdAsc(userId);
        if (cart.isEmpty()) {
            throw ApiException.badRequest("Your cart is empty.");
        }

        Map<Long, Integer> wanted = new LinkedHashMap<>();
        cart.forEach(ci -> wanted.merge(ci.getProduct().getId(), ci.getQuantity(), Integer::sum));
        Map<Long, Product> locked = products.findAllByIdForUpdate(new TreeSet<>(wanted.keySet())).stream()
                .collect(Collectors.toMap(Product::getId, Function.identity()));

        Order order = new Order();
        BigDecimal subtotal = BigDecimal.ZERO;
        for (var e : wanted.entrySet()) {
            Product p = locked.get(e.getKey());
            int qty = e.getValue();
            if (p == null || !p.isActive()) {
                throw ApiException.conflict((p == null ? "A product" : p.getName()) + " is no longer available.");
            }
            if (p.getStock() < qty) {
                throw ApiException.conflict("Only " + p.getStock() + " left for " + p.getName() + ".");
            }
            p.decrementStock(qty);
            BigDecimal price = Money.of(p.getPrice());
            BigDecimal line = Money.of(price.multiply(BigDecimal.valueOf(qty)));
            subtotal = subtotal.add(line);
            order.addItem(new OrderItem(p.getId(), p.getName(), p.getImageUrl(), p.getUnit(), price, qty, line));
        }
        subtotal = Money.of(subtotal);
        BigDecimal fee = Money.deliveryFee(subtotal);

        order.setUser(user);
        order.setOrderNumber("TMP-" + UUID.randomUUID());
        order.setPaymentMethod(req.paymentMethod());
        order.setPaymentRef(paymentRef);
        order.setSubtotal(subtotal);
        order.setDeliveryFee(fee);
        order.setTotal(Money.of(subtotal.add(fee)));
        if (req.expectedTotal() != null && Money.of(req.expectedTotal()).compareTo(order.getTotal()) != 0) {
            throw ApiException.conflict("Some prices changed since you reviewed your cart. Please check the new total and try again.");
        }
        var a = req.address();
        order.setAddressLine1(a.line1().trim());
        order.setAddressLine2(a.line2() == null || a.line2().isBlank() ? null : a.line2().trim());
        order.setCity(a.city().trim());
        order.setState(a.state().trim());
        order.setPincode(a.pincode().trim());
        order.setCountry(a.country() == null || a.country().isBlank() ? "India" : a.country().trim());
        order.setPhone(req.phone().trim());
        order.changeStatus(OrderStatus.PLACED);
        orders.saveAndFlush(order);
        order.setOrderNumber(String.format("FC-%d-%06d", Year.now(ZoneOffset.UTC).getValue(), order.getId()));

        if (addresses.findByUserId(userId).isEmpty()) {
            UserAddress ua = new UserAddress(userId);
            ua.apply(a);
            addresses.save(ua);
        }
        if (user.getPhone() == null) {
            user.setPhone(order.getPhone());
        }
        cartItems.deleteAllForUser(userId);
        orders.flush();
        return OrderDtos.of(order);
    }

    private String paymentRef(CheckoutRequest req) {
        return switch (req.paymentMethod()) {
            case COD -> null;
            case UPI -> {
                if (req.upiId() == null || req.upiId().isBlank()) {
                    throw new FieldValidationException(Map.of("upiId", "UPI ID is required"));
                }
                yield newRef() + " (UPI)";
            }
            case CARD -> {
                if (req.card() == null) {
                    throw new FieldValidationException(Map.of("card", "Card details are required"));
                }
                String digits = req.card().number().replace(" ", "");
                if (digits.length() < 12 || digits.length() > 19) {
                    throw new FieldValidationException(Map.of("card.number", "Enter a valid card number"));
                }
                yield newRef() + " (card ending " + digits.substring(digits.length() - 4) + ")";
            }
        };
    }

    private String newRef() {
        StringBuilder sb = new StringBuilder("PAY-");
        for (int i = 0; i < 10; i++) sb.append(REF_CHARS[random.nextInt(REF_CHARS.length)]);
        return sb.toString();
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderDtos.OrderSummary> list(Long userId, Integer page, Integer size) {
        var pr = PageRequest.of(PageResponse.clampPage(page), PageResponse.clampSize(size, 10, 50));
        return PageResponse.of(orders.findByUserIdOrderByCreatedAtDescIdDesc(userId, pr), OrderDtos::summary);
    }

    @Transactional(readOnly = true)
    public OrderDtos.OrderDto get(Long userId, boolean admin, Long orderId) {
        Order o = orders.findById(orderId).orElseThrow(OrderService::notFound);
        if (!admin && !o.getUser().getId().equals(userId)) throw notFound();
        return OrderDtos.of(o);
    }

    @Transactional
    public OrderDtos.OrderDto cancel(Long userId, Long orderId) {
        Order o = orders.findByIdForUpdate(orderId).orElseThrow(OrderService::notFound);
        if (!o.getUser().getId().equals(userId)) throw notFound();
        if (o.getStatus() != OrderStatus.PLACED) {
            throw ApiException.conflict("Only orders that are still PLACED can be cancelled.");
        }
        transition(o, OrderStatus.CANCELLED);
        return OrderDtos.of(o);
    }

    @Transactional
    public OrderDtos.OrderDto adminChangeStatus(Long orderId, OrderStatus next) {
        Order o = orders.findByIdForUpdate(orderId).orElseThrow(OrderService::notFound);
        if (!o.getStatus().canTransitionTo(next)) {
            throw ApiException.conflict("Cannot change status from " + o.getStatus() + " to " + next + ".");
        }
        transition(o, next);
        return OrderDtos.of(o);
    }

    private void transition(Order o, OrderStatus next) {
        if (next == OrderStatus.CANCELLED) {
            Map<Long, Integer> qty = new HashMap<>();
            o.getItems().forEach(i -> qty.merge(i.getProductId(), i.getQuantity(), Integer::sum));
            products.findAllByIdForUpdate(new TreeSet<>(qty.keySet()))
                    .forEach(p -> p.incrementStock(qty.get(p.getId())));
        }
        o.changeStatus(next);
        orders.flush();
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderDtos.AdminOrderSummary> adminList(OrderStatus status, String q, Integer page, Integer size) {
        String like = q == null || q.isBlank() ? null : "%" + q.trim().toLowerCase(Locale.ROOT) + "%";
        var pr = PageRequest.of(PageResponse.clampPage(page), PageResponse.clampSize(size, 20, 100),
                Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id")));
        return PageResponse.of(orders.adminSearch(status, like, pr), OrderDtos::adminSummary);
    }

    private static ApiException notFound() {
        return ApiException.notFound("Order not found.");
    }
}
