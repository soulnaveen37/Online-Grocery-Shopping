package com.freshcart.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AddressDto(
        @NotBlank(message = "Address line 1 is required") @Size(max = 200) String line1,
        @Size(max = 200) String line2,
        @NotBlank(message = "City is required") @Size(max = 100) String city,
        @NotBlank(message = "State is required") @Size(max = 100) String state,
        @NotBlank(message = "Pincode is required") @Pattern(regexp = "^[1-9][0-9]{5}$", message = "Pincode must be 6 digits") String pincode,
        @Size(max = 100) String country) {

    static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
