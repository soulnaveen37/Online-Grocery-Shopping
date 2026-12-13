package com.freshcart.auth;

import com.freshcart.common.CurrentUser;
import com.freshcart.config.OAuth2Providers;
import com.freshcart.user.UserDto;
import com.freshcart.user.UserService;
import com.freshcart.user.Validation;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService auth;
    private final TokenService tokens;
    private final AuthCookies cookies;
    private final UserService userService;
    private final OAuth2Providers providers;

    public AuthController(AuthService auth, TokenService tokens, AuthCookies cookies, UserService userService,
                          OAuth2Providers providers) {
        this.auth = auth;
        this.tokens = tokens;
        this.cookies = cookies;
        this.userService = userService;
        this.providers = providers;
    }

    public record RegisterRequest(
            @NotBlank(message = "Name is required") @Size(max = 100) String name,
            @NotBlank(message = "Email is required") @Email(message = "Enter a valid email") @Size(max = 255) String email,
            @NotBlank(message = "Password is required") @Pattern(regexp = Validation.PASSWORD, message = Validation.PASSWORD_MESSAGE) String password,
            @Pattern(regexp = Validation.PHONE, message = "Enter a valid phone number") String phone) {
    }

    public record LoginRequest(
            @NotBlank(message = "Email is required") @Email(message = "Enter a valid email") String email,
            @NotBlank(message = "Password is required") @Size(max = 200) String password) {
    }

    /** Forces the deferred CSRF token to load, which writes the XSRF-TOKEN cookie. */
    @GetMapping("/csrf")
    public Map<String, String> csrf(CsrfToken token) {
        return Map.of("token", token.getToken());
    }

    @GetMapping("/providers")
    public List<String> providers() {
        return providers.enabled();
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public UserDto register(@Valid @RequestBody RegisterRequest req, HttpServletRequest request, HttpServletResponse response) {
        var user = auth.register(req.name(), req.email(), req.password(), req.phone(), request.getRemoteAddr());
        cookies.set(response, tokens.issue(user));
        return UserDto.of(user);
    }

    @PostMapping("/login")
    public UserDto login(@Valid @RequestBody LoginRequest req, HttpServletRequest request, HttpServletResponse response) {
        var user = auth.login(req.email(), req.password(), request.getRemoteAddr());
        cookies.set(response, tokens.issue(user));
        return UserDto.of(user);
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletResponse response) {
        cookies.clear(response);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    public UserDto me(@AuthenticationPrincipal Jwt jwt) {
        return UserDto.of(userService.get(CurrentUser.id(jwt)));
    }
}
