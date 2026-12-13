package com.freshcart;

import com.freshcart.auth.OAuthAccountService;
import com.freshcart.support.ApiTestBase;
import com.freshcart.user.AuthProvider;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Regression tests for the findings of the security / correctness review. */
class SecurityHardeningTest extends ApiTestBase {

    @Autowired
    OAuthAccountService oauthAccounts;

    private int loginFrom(String ip, String email, String password) throws Exception {
        return mvc.perform(post("/api/auth/login").with(r -> { r.setRemoteAddr(ip); return r; })
                        .contentType(MediaType.APPLICATION_JSON).content(json("email", email, "password", password)))
                .andReturn().getResponse().getStatus();
    }

    /** C1: rotating the client IP (e.g. a spoofed X-Forwarded-For) must not give unlimited guesses. */
    @Test
    void loginBruteForceIsCappedPerAccountEvenFromRotatingIps() throws Exception {
        String email = uniqueEmail();
        register("Victim", email, "secret123");
        int limited = 0;
        for (int i = 0; i < 14; i++) {
            if (loginFrom("203.0.113." + (i + 1), email, "wrong-guess-" + i) == 429) limited++;
        }
        org.junit.jupiter.api.Assertions.assertTrue(limited > 0, "per-account limit should kick in");
    }

    /** C2: a social login that links into a pre-existing email/password account kills the old password and tokens. */
    @Test
    void oauthLinkIntoLocalAccountRevokesPasswordAndOldSessions() throws Exception {
        String email = uniqueEmail();
        Session attacker = register("Squatter", email, "attacker123");
        mvc.perform(get("/api/auth/me").cookie(attacker.token())).andExpect(status().isOk());

        // the real owner signs in with Google (provider has verified the address)
        oauthAccounts.upsert(AuthProvider.GOOGLE, "google-sub-" + System.nanoTime(), email, "Real Owner", null);

        mvc.perform(get("/api/auth/me").cookie(attacker.token())).andExpect(status().isUnauthorized());
        org.junit.jupiter.api.Assertions.assertEquals(401, loginFrom(nextIp(), email, "attacker123"));
    }

    /** Password change revokes other sessions but keeps the current one signed in with a fresh cookie. */
    @Test
    void passwordChangeRevokesOldTokensAndReissuesCookie() throws Exception {
        String email = uniqueEmail();
        Session s = register("Pw User", email, "secret123");
        Session otherDevice = login(email, "secret123");

        MvcResult r = mvc.perform(as(s, put("/api/users/me/password"))
                        .content(json("currentPassword", "secret123", "newPassword", "newsecret456")))
                .andExpect(status().isNoContent()).andReturn();
        Cookie fresh = r.getResponse().getCookie("FC_TOKEN");
        org.junit.jupiter.api.Assertions.assertNotNull(fresh, "a fresh auth cookie is issued");

        mvc.perform(get("/api/auth/me").cookie(otherDevice.token())).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me").cookie(s.token())).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me").cookie(fresh)).andExpect(status().isOk());
    }

    /** I2: saving a stale admin form must not overwrite stock that changed meanwhile. */
    @Test
    void staleProductUpdateIs409() throws Exception {
        Session admin = admin();
        MvcResult created = mvc.perform(as(admin, post("/api/admin/products")).content(json(
                        "name", "Versioned " + System.nanoTime(), "description", "x", "price", 100, "mrp", 120, "unit", "1 kg",
                        "stock", 10, "imageUrl", "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=600&q=80",
                        "categoryId", 1, "active", true, "featured", false)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.version").isNumber())
                .andReturn();
        long id = readLong(created, "$.id");
        long version = readLong(created, "$.version");

        String body = json("name", "Versioned edit", "description", "x", "price", 100, "mrp", 120, "unit", "1 kg",
                "stock", 10, "imageUrl", "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=600&q=80",
                "categoryId", 1, "active", true, "featured", false, "version", version);
        mvc.perform(as(admin, put("/api/admin/products/" + id)).content(body)).andExpect(status().isOk());
        // same (now stale) version again
        mvc.perform(as(admin, put("/api/admin/products/" + id)).content(body))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("changed")));
    }

    /** Minor: product images must come from the allowed image host (the storefront only renders that host). */
    @Test
    void productImageHostIsValidated() throws Exception {
        Session admin = admin();
        mvc.perform(as(admin, post("/api/admin/products")).content(json(
                        "name", "Bad image", "description", "x", "price", 10, "mrp", 10, "unit", "1 pc", "stock", 1,
                        "imageUrl", "https://evil.example.com/x.png", "categoryId", 1, "active", true, "featured", false)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.imageUrl").exists());
    }

    /** Minor: price changed between review and submit -> 409 instead of silently charging a different total. */
    @Test
    void checkoutRejectsStaleExpectedTotal() throws Exception {
        Session admin = admin();
        long pid = createProduct(admin, "Total Check " + System.nanoTime(), 5);
        Session u = newUser();
        mvc.perform(as(u, post("/api/cart/items")).content(json("productId", pid, "quantity", 1)));
        String body = json("address", raw(address()), "phone", "9876543210", "paymentMethod", "COD", "expectedTotal", 1.00);
        mvc.perform(as(u, post("/api/orders")).content(body))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("price")));
        // correct total (100 + 40 delivery) goes through
        String ok = json("address", raw(address()), "phone", "9876543210", "paymentMethod", "COD", "expectedTotal", 140.00);
        mvc.perform(as(u, post("/api/orders")).content(ok)).andExpect(status().isCreated());
    }

    /** Minor: huge numeric category id must not 500. */
    @Test
    void overflowingCategoryIdIsNot500() throws Exception {
        mvc.perform(get("/api/products").param("category", "99999999999999999999"))
                .andExpect(status().is(anyOf(is(200), is(400))));
    }

    /** Minor: contact form is rate limited per client. */
    @Test
    void contactFormIsRateLimited() throws Exception {
        Cookie xsrf = fetchCsrf();
        String ip = nextIp();
        int last = 0;
        for (int i = 0; i < 8; i++) {
            last = mvc.perform(post("/api/messages").with(r -> { r.setRemoteAddr(ip); return r; })
                            .cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json("name", "Spam", "email", "s@example.com", "subject", "Hello there", "body", "Buy cheap stuff now " + i)))
                    .andReturn().getResponse().getStatus();
        }
        org.junit.jupiter.api.Assertions.assertEquals(429, last);
    }
}
