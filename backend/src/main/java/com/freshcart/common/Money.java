package com.freshcart.common;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class Money {

    public static final BigDecimal FREE_DELIVERY_THRESHOLD = new BigDecimal("499.00");
    public static final BigDecimal DELIVERY_FEE = new BigDecimal("40.00");
    public static final BigDecimal ZERO = new BigDecimal("0.00");

    private Money() {
    }

    public static BigDecimal of(BigDecimal v) {
        return v == null ? ZERO : v.setScale(2, RoundingMode.HALF_UP);
    }

    public static BigDecimal deliveryFee(BigDecimal subtotal) {
        if (subtotal.signum() == 0 || subtotal.compareTo(FREE_DELIVERY_THRESHOLD) >= 0) {
            return ZERO;
        }
        return DELIVERY_FEE;
    }
}
