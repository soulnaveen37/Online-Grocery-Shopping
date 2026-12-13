package com.freshcart.user;

import jakarta.persistence.*;

import java.time.Instant;

@Entity
@Table(name = "user_addresses")
public class UserAddress {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false, unique = true)
    private Long userId;

    @Column(nullable = false)
    private String line1;
    private String line2;
    @Column(nullable = false)
    private String city;
    @Column(nullable = false)
    private String state;
    @Column(nullable = false)
    private String pincode;
    @Column(nullable = false)
    private String country;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected UserAddress() {
    }

    public UserAddress(Long userId) {
        this.userId = userId;
    }

    @PrePersist
    @PreUpdate
    void touch() {
        updatedAt = Instant.now();
    }

    public void apply(AddressDto a) {
        line1 = a.line1();
        line2 = AddressDto.blankToNull(a.line2());
        city = a.city();
        state = a.state();
        pincode = a.pincode();
        country = a.country() == null || a.country().isBlank() ? "India" : a.country();
    }

    public AddressDto toDto() {
        return new AddressDto(line1, line2, city, state, pincode, country);
    }

    public Long getUserId() { return userId; }
}
