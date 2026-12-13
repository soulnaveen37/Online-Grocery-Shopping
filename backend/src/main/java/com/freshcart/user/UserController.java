package com.freshcart.user;

import com.freshcart.common.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users/me")
public class UserController {

    private final UserService userService;
    private final com.freshcart.auth.TokenService tokens;
    private final com.freshcart.auth.AuthCookies cookies;

    public UserController(UserService userService, com.freshcart.auth.TokenService tokens, com.freshcart.auth.AuthCookies cookies) {
        this.tokens = tokens;
        this.cookies = cookies;
        this.userService = userService;
    }

    public record ProfileRequest(
            @NotBlank(message = "Name is required") @Size(max = 100) String name,
            @Pattern(regexp = Validation.PHONE, message = "Enter a valid phone number") String phone) {
    }

    public record PasswordRequest(
            @NotBlank(message = "Current password is required") String currentPassword,
            @NotBlank @Pattern(regexp = Validation.PASSWORD, message = Validation.PASSWORD_MESSAGE) String newPassword) {
    }

    @PutMapping
    public UserDto update(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ProfileRequest req) {
        return userService.updateProfile(CurrentUser.id(jwt), req.name(), req.phone());
    }

    /** Returns the saved address, or JSON {@code null} when there is none. */
    @GetMapping("/address")
    public ResponseEntity<?> address(@AuthenticationPrincipal Jwt jwt) {
        return userService.address(CurrentUser.id(jwt))
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.ok().contentType(MediaType.APPLICATION_JSON).body("null"));
    }

    @PutMapping("/address")
    public AddressDto saveAddress(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody AddressDto req) {
        return userService.saveAddress(CurrentUser.id(jwt), req);
    }

    @PutMapping("/password")
    public ResponseEntity<Void> password(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PasswordRequest req,
                                         jakarta.servlet.http.HttpServletResponse response) {
        var user = userService.changePassword(CurrentUser.id(jwt), req.currentPassword(), req.newPassword());
        // All older tokens were revoked; keep THIS session signed in with a fresh token.
        cookies.set(response, tokens.issue(user));
        return ResponseEntity.noContent().build();
    }
}
