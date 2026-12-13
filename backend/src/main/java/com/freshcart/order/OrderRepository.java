package com.freshcart.order;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {

    Page<Order> findByUserIdOrderByCreatedAtDescIdDesc(Long userId, Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from Order o where o.id = :id")
    Optional<Order> findByIdForUpdate(@Param("id") Long id);

    @Query(value = "select o from Order o join o.user u where (:status is null or o.status = :status) and "
            + "(:q is null or lower(o.orderNumber) like :q or lower(u.email) like :q or lower(u.name) like :q)",
            countQuery = "select count(o) from Order o join o.user u where (:status is null or o.status = :status) and "
                    + "(:q is null or lower(o.orderNumber) like :q or lower(u.email) like :q or lower(u.name) like :q)")
    Page<Order> adminSearch(@Param("status") OrderStatus status, @Param("q") String q, Pageable pageable);

    @Query("select coalesce(sum(o.total), 0) from Order o where o.status <> com.freshcart.order.OrderStatus.CANCELLED")
    BigDecimal revenue();

    @Query("select o.status, count(o) from Order o group by o.status")
    List<Object[]> countByStatus();

    /** [userId, orderCount] rows for the given users. */
    @Query("select o.user.id, count(o) from Order o where o.user.id in :ids group by o.user.id")
    List<Object[]> countByUserIds(@Param("ids") java.util.Collection<Long> ids);

    @Query("select o from Order o where o.createdAt >= :since and o.status <> com.freshcart.order.OrderStatus.CANCELLED")
    List<Order> placedSince(@Param("since") Instant since);

    List<Order> findTop5ByOrderByCreatedAtDescIdDesc();
}
