package com.freshcart.order;

import com.freshcart.common.Money;
import com.freshcart.user.AddressDto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class OrderDtos {

    private OrderDtos() {
    }

    public record ItemDto(Long productId, String name, String imageUrl, String unit, BigDecimal price, int quantity, BigDecimal lineTotal) {
    }

    public record StatusEntry(OrderStatus status, Instant at) {
    }

    public record OrderDto(Long id, String orderNumber, OrderStatus status, PaymentMethod paymentMethod, String paymentRef,
                           List<ItemDto> items, BigDecimal subtotal, BigDecimal deliveryFee, BigDecimal total,
                           AddressDto address, String phone, Instant createdAt, Instant updatedAt,
                           List<StatusEntry> statusHistory) {
    }

    public record OrderSummary(Long id, String orderNumber, OrderStatus status, BigDecimal total, int itemCount,
                               Instant createdAt, List<String> previewImages) {
    }

    public record AdminOrderSummary(Long id, String orderNumber, OrderStatus status, BigDecimal total, int itemCount,
                                    Instant createdAt, List<String> previewImages, String customerName, String customerEmail) {
    }

    public static OrderDto of(Order o) {
        return new OrderDto(o.getId(), o.getOrderNumber(), o.getStatus(), o.getPaymentMethod(), o.getPaymentRef(),
                o.getItems().stream().map(i -> new ItemDto(i.getProductId(), i.getName(), i.getImageUrl(), i.getUnit(),
                        Money.of(i.getPrice()), i.getQuantity(), Money.of(i.getLineTotal()))).toList(),
                Money.of(o.getSubtotal()), Money.of(o.getDeliveryFee()), Money.of(o.getTotal()),
                new AddressDto(o.getAddressLine1(), o.getAddressLine2(), o.getCity(), o.getState(), o.getPincode(), o.getCountry()),
                o.getPhone(), o.getCreatedAt(), o.getUpdatedAt(),
                o.getHistory().stream().map(h -> new StatusEntry(h.getStatus(), h.getChangedAt())).toList());
    }

    public static OrderSummary summary(Order o) {
        return new OrderSummary(o.getId(), o.getOrderNumber(), o.getStatus(), Money.of(o.getTotal()), itemCount(o),
                o.getCreatedAt(), previews(o));
    }

    public static AdminOrderSummary adminSummary(Order o) {
        return new AdminOrderSummary(o.getId(), o.getOrderNumber(), o.getStatus(), Money.of(o.getTotal()), itemCount(o),
                o.getCreatedAt(), previews(o), o.getUser().getName(), o.getUser().getEmail());
    }

    private static int itemCount(Order o) {
        return o.getItems().stream().mapToInt(OrderItem::getQuantity).sum();
    }

    private static List<String> previews(Order o) {
        return o.getItems().stream().map(OrderItem::getImageUrl).distinct().limit(4).toList();
    }
}
