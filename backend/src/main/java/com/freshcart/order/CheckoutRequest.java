package com.freshcart.order;

import com.freshcart.user.AddressDto;
import com.freshcart.user.Validation;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record CheckoutRequest(
        @NotNull(message = "Address is required") @Valid AddressDto address,
        @NotBlank(message = "Phone is required") @Pattern(regexp = Validation.PHONE, message = "Enter a valid phone number") String phone,
        @NotNull(message = "Payment method is required") PaymentMethod paymentMethod,
        @Pattern(regexp = "^$|^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$", message = "Enter a valid UPI ID") String upiId,
        @Valid Card card,
        /** Total the customer saw on the review step; if it no longer matches current prices the order is refused. */
        java.math.BigDecimal expectedTotal) {

    /** Demo card. Never persisted; only the last four digits end up in the payment reference. */
    public record Card(
            @NotBlank(message = "Card number is required") @Pattern(regexp = "^[0-9 ]{12,23}$", message = "Enter a valid card number") String number,
            @NotBlank(message = "Name on card is required") String name,
            @NotBlank(message = "Expiry is required") @Pattern(regexp = "^(0[1-9]|1[0-2])/[0-9]{2}$", message = "Expiry must be MM/YY") String expiry,
            @NotBlank(message = "CVV is required") @Pattern(regexp = "^[0-9]{3,4}$", message = "CVV must be 3 or 4 digits") String cvv) {

        @Override
        public String toString() {
            return "Card[****]";
        }
    }
}
