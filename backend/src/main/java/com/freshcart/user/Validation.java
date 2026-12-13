package com.freshcart.user;

/** Shared validation patterns. */
public final class Validation {

    /** Optional Indian/international phone: digits with optional +, spaces or dashes. */
    public static final String PHONE = "^$|^\\+?[0-9][0-9 -]{6,18}[0-9]$";
    /** At least 8 chars with a letter and a digit. */
    public static final String PASSWORD = "^(?=.*[A-Za-z])(?=.*\\d).{8,72}$";
    public static final String PASSWORD_MESSAGE = "Password must be at least 8 characters and include a letter and a digit";

    private Validation() {
    }
}
