package com.freshcart.order;

import jakarta.persistence.*;

import java.math.BigDecimal;

/** Snapshot of the product at purchase time. */
@Entity
@Table(name = "order_items")
public class OrderItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id")
    private Order order;

    @Column(name = "product_id", nullable = false)
    private Long productId;

    @Column(nullable = false)
    private String name;

    @Column(name = "image_url", nullable = false)
    private String imageUrl;

    @Column(nullable = false)
    private String unit;

    @Column(nullable = false)
    private BigDecimal price;

    @Column(nullable = false)
    private int quantity;

    @Column(name = "line_total", nullable = false)
    private BigDecimal lineTotal;

    protected OrderItem() {
    }

    public OrderItem(Long productId, String name, String imageUrl, String unit, BigDecimal price, int quantity, BigDecimal lineTotal) {
        this.productId = productId;
        this.name = name;
        this.imageUrl = imageUrl;
        this.unit = unit;
        this.price = price;
        this.quantity = quantity;
        this.lineTotal = lineTotal;
    }

    void setOrder(Order order) { this.order = order; }
    public Long getProductId() { return productId; }
    public String getName() { return name; }
    public String getImageUrl() { return imageUrl; }
    public String getUnit() { return unit; }
    public BigDecimal getPrice() { return price; }
    public int getQuantity() { return quantity; }
    public BigDecimal getLineTotal() { return lineTotal; }
}
