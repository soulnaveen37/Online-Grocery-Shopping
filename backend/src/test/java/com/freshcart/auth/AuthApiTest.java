package com.freshcart.auth;

import com.freshcart.support.ApiTestBase;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class AuthApiTest extends ApiTestBase {

    @Test
    void registerSetsHttpOnlyCookieAndReturnsUser() throws Exception {
        String email = uniqueEmail();
        MvcResult r = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(json("name", "Asha", "email", email, "password", "secret123", "phone", "9876543210")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.name").value("Asha"))
                .andExpect(jsonPath("$.phone").value("9876543210"))
                .andExpect(jsonPath("$.role").value("USER"))
                .andExpect(jsonPath("$.provider").value("LOCAL"))
                .andExpect(jsonPath("$.avatarUrl").value(nullValue()))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andReturn();
        String setCookie = r.getResponse().getHeaders("Set-Cookie").stream()
                .filter(h -> h.startsWith("FC_TOKEN=")).findFirst().orElseThrow();
        assertThat(setCookie).contains("HttpOnly").contains("SameSite=Lax").contains("Path=/").contains("Max-Age=3600");
    }

    @Test
    void registerThenMeThenLogout() throws Exception {
        String email = uniqueEmail();
        Session s = register("Ravi", email, "secret123");

        mvc.perform(get("/api/auth/me").cookie(s.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(email));

        MvcResult out = mvc.perform(as(s, post("/api/auth/logout")))
                .andExpect(status().isNoContent()).andReturn();
        Cookie cleared = out.getResponse().getCookie("FC_TOKEN");
        assertThat(cleared).isNotNull();
        assertThat(cleared.getMaxAge()).isZero();
    }

    @Test
    void loginWithValidCredentials() throws Exception {
        String email = uniqueEmail();
        register("Meera", email, "secret123");
        Session s = login(email.toUpperCase(), "secret123");
        assertThat(s.token()).isNotNull();
        mvc.perform(get("/api/auth/me").cookie(s.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Meera"));
    }

    @Test
    void anonymousMeIs401ProblemJson() throws Exception {
        mvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.title").exists());
    }

    @Test
    void anonymousCartIs401() throws Exception {
        mvc.perform(get("/api/cart")).andExpect(status().isUnauthorized());
    }

    @Test
    void garbageTokenIsTreatedAsAnonymous() throws Exception {
        mvc.perform(get("/api/categories").cookie(new Cookie("FC_TOKEN", "not-a-jwt")))
                .andExpect(status().isOk());
        mvc.perform(get("/api/auth/me").cookie(new Cookie("FC_TOKEN", "not-a-jwt")))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void duplicateEmailIs409() throws Exception {
        String email = uniqueEmail();
        register("One", email, "secret123");
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(json("name", "Two", "email", email, "password", "secret123")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    void weakPasswordIs400WithFieldErrors() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(json("name", "", "email", "not-an-email", "password", "short")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.errors.password").exists())
                .andExpect(jsonPath("$.errors.email").exists())
                .andExpect(jsonPath("$.errors.name").exists());
    }

    @Test
    void passwordNeedsALetterAndADigit() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON)
                        .content(json("name", "A", "email", uniqueEmail(), "password", "abcdefgh")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.password").exists());
    }

    @Test
    void badCredentialsIs401AndSixthAttemptIs429() throws Exception {
        String email = uniqueEmail();
        register("Rate", email, "secret123");
        for (int i = 0; i < 5; i++) {
            mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                            .content(json("email", email, "password", "wrongpass1")))
                    .andExpect(status().isUnauthorized());
        }
        // Even the correct password is refused while rate-limited.
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json("email", email, "password", "secret123")))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.status").value(429));
    }

    @Test
    void providersIsEmptyWithoutOauthEnv() throws Exception {
        mvc.perform(get("/api/auth/providers"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void csrfEndpointReturnsTokenAndSetsCookie() throws Exception {
        MvcResult r = mvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isString())
                .andReturn();
        Cookie c = r.getResponse().getCookie("XSRF-TOKEN");
        assertThat(c).isNotNull();
        assertThat(c.isHttpOnly()).isFalse();
        String token = read(r, "$.token");
        assertThat(c.getValue()).isEqualTo(token);
    }

    @Test
    void mutatingRequestWithoutCsrfIs403() throws Exception {
        Session s = newUser();
        mvc.perform(post("/api/cart/items").cookie(s.token()).contentType(MediaType.APPLICATION_JSON)
                        .content(json("productId", 1, "quantity", 1)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void updateProfileAndAddressAndPassword() throws Exception {
        String email = uniqueEmail();
        Session s = register("Old Name", email, "secret123");
        mvc.perform(get("/api/users/me/address").cookie(s.token()))
                .andExpect(status().isOk())
                .andExpect(content().string(anyOf(is(""), is("null"))));
        mvc.perform(as(s, put("/api/users/me")).content(json("name", "New Name", "phone", "9999999999")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("New Name"));
        mvc.perform(as(s, put("/api/users/me/address")).content(address()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.city").value("Bengaluru"));
        mvc.perform(get("/api/users/me/address").cookie(s.token()))
                .andExpect(jsonPath("$.pincode").value("560001"));
        mvc.perform(as(s, put("/api/users/me/password")).content(json("currentPassword", "wrong999", "newPassword", "newpass123")))
                .andExpect(status().isBadRequest());
        mvc.perform(as(s, put("/api/users/me/password")).content(json("currentPassword", "secret123", "newPassword", "newpass123")))
                .andExpect(status().isNoContent());
        login(email, "newpass123");
    }

    @Test
    void contactMessageIsPublic() throws Exception {
        Cookie xsrf = fetchCsrf();
        mvc.perform(post("/api/messages").cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("name", "Visitor", "email", "v@example.com", "subject", "Hello", "body", "Do you deliver to Pune?")))
                .andExpect(status().isCreated());
    }
}
