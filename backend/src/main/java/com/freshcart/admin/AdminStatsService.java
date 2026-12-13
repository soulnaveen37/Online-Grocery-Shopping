package com.freshcart.admin;

import com.freshcart.catalog.ProductRepository;
import com.freshcart.common.Money;
import com.freshcart.order.Order;
import com.freshcart.order.OrderDtos;
import com.freshcart.order.OrderRepository;
import com.freshcart.order.OrderStatus;
import com.freshcart.user.Role;
import com.freshcart.user.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;

@Service
public class AdminStatsService {

    public static final int LOW_STOCK_THRESHOLD = 10;

    private final OrderRepository orders;
    private final ProductRepository products;
    private final UserRepository users;
    private final ZoneId zone;

    public AdminStatsService(OrderRepository orders, ProductRepository products, UserRepository users,
                             @Value("${app.time-zone:Asia/Kolkata}") String zone) {
        this.orders = orders;
        this.products = products;
        this.users = users;
        this.zone = ZoneId.of(zone);
    }

    public record DayRevenue(String date, BigDecimal revenue) {
    }

    public record AdminStats(BigDecimal revenue, long orders, long customers, long products, long lowStock,
                             Map<OrderStatus, Long> ordersByStatus, List<DayRevenue> revenueLast7Days,
                             List<OrderDtos.OrderSummary> recentOrders) {
    }

    @Transactional(readOnly = true)
    public AdminStats stats() {
        Map<OrderStatus, Long> byStatus = new EnumMap<>(OrderStatus.class);
        for (OrderStatus s : OrderStatus.values()) byStatus.put(s, 0L);
        long total = 0;
        for (Object[] row : orders.countByStatus()) {
            long n = ((Number) row[1]).longValue();
            byStatus.put((OrderStatus) row[0], n);
            total += n;
        }

        LocalDate today = LocalDate.now(zone);
        LocalDate first = today.minusDays(6);
        Map<LocalDate, BigDecimal> perDay = new TreeMap<>();
        for (int i = 0; i < 7; i++) perDay.put(first.plusDays(i), BigDecimal.ZERO);
        for (Order o : orders.placedSince(first.atStartOfDay(zone).toInstant())) {
            LocalDate d = o.getCreatedAt().atZone(zone).toLocalDate();
            perDay.computeIfPresent(d, (k, v) -> v.add(o.getTotal()));
        }
        List<DayRevenue> last7 = perDay.entrySet().stream()
                .map(e -> new DayRevenue(e.getKey().toString(), Money.of(e.getValue()))).toList();

        return new AdminStats(Money.of(orders.revenue()), total, users.countByRole(Role.USER),
                products.countByActiveTrue(), products.countByActiveTrueAndStockLessThanEqual(LOW_STOCK_THRESHOLD),
                byStatus, last7, orders.findTop5ByOrderByCreatedAtDescIdDesc().stream().map(OrderDtos::summary).toList());
    }
}
