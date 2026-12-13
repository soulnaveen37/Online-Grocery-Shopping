package com.freshcart.support;

import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.http.Cookie;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Shared helpers: real CSRF round trip (cookie + header) and the FC_TOKEN auth cookie. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
public abstract class ApiTestBase {

    protected static final String ADMIN_EMAIL = "admin@test.local";
    protected static final String ADMIN_PASSWORD = "Admin@12345";
    private static final AtomicInteger IP = new AtomicInteger(10);

    @Autowired
    protected MockMvc mvc;

    /** A session in the browser sense: auth cookie, CSRF cookie and a client IP. */
    public record Session(Cookie token, Cookie xsrf, String ip) {
    }

    protected static String uniqueEmail() {
        return "user-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
    }

    protected static String nextIp() {
        return "10.0.0." + IP.incrementAndGet();
    }

    protected Cookie fetchCsrf() throws Exception {
        MvcResult r = mvc.perform(get("/api/auth/csrf")).andExpect(status().isOk()).andReturn();
        Cookie c = r.getResponse().getCookie("XSRF-TOKEN");
        if (c == null) {
            throw new IllegalStateException("XSRF-TOKEN cookie not set");
        }
        return c;
    }

    protected Session register(String name, String email, String password) throws Exception {
        String ip = nextIp();
        MvcResult r = mvc.perform(post("/api/auth/register").with(req -> { req.setRemoteAddr(ip); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("name", name, "email", email, "password", password)))
                .andExpect(status().isCreated()).andReturn();
        return new Session(r.getResponse().getCookie("FC_TOKEN"), fetchCsrf(), ip);
    }

    protected Session newUser() throws Exception {
        return register("Test User", uniqueEmail(), "secret123");
    }

    protected Session login(String email, String password) throws Exception {
        String ip = nextIp();
        MvcResult r = mvc.perform(post("/api/auth/login").with(req -> { req.setRemoteAddr(ip); return req; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json("email", email, "password", password)))
                .andExpect(status().isOk()).andReturn();
        return new Session(r.getResponse().getCookie("FC_TOKEN"), fetchCsrf(), ip);
    }

    protected Session admin() throws Exception {
        return login(ADMIN_EMAIL, ADMIN_PASSWORD);
    }

    /** Adds auth cookie, CSRF cookie and header. */
    protected MockHttpServletRequestBuilder as(Session s, MockHttpServletRequestBuilder b) {
        b.cookie(s.token(), s.xsrf()).header("X-XSRF-TOKEN", s.xsrf().getValue())
                .contentType(MediaType.APPLICATION_JSON);
        return b;
    }

    /** Builds a flat JSON object from key/value pairs. Values that are Numbers/Booleans stay unquoted. */
    protected static String json(Object... kv) {
        StringBuilder sb = new StringBuilder("{");
        for (int i = 0; i < kv.length; i += 2) {
            if (i > 0) sb.append(',');
            sb.append('"').append(kv[i]).append("\":");
            Object v = kv[i + 1];
            if (v == null) sb.append("null");
            else if (v instanceof Number || v instanceof Boolean) sb.append(v);
            else if (v instanceof Raw raw) sb.append(raw.json());
            else sb.append('"').append(v.toString().replace("\"", "\\\"")).append('"');
        }
        return sb.append('}').toString();
    }

    protected record Raw(String json) {
    }

    protected static Raw raw(String json) {
        return new Raw(json);
    }

    protected static <T> T read(MvcResult r, String path) throws Exception {
        return JsonPath.read(r.getResponse().getContentAsString(), path);
    }

    protected static long readLong(MvcResult r, String path) throws Exception {
        Object v = read(r, path);
        return ((Number) v).longValue();
    }

    protected static String address() {
        return json("line1", "12 MG Road", "line2", null, "city", "Bengaluru", "state", "Karnataka",
                "pincode", "560001", "country", "India");
    }

    protected static String checkoutBody(String paymentMethod) {
        return json("address", raw(address()), "phone", "9876543210", "paymentMethod", paymentMethod);
    }

    /** Creates an active product with a given stock via the admin API and returns its id. */
    protected long createProduct(Session admin, String name, int stock) throws Exception {
        MvcResult r = mvc.perform(as(admin, post("/api/admin/products")).content(json(
                        "name", name, "description", "Test product", "price", 100.00, "mrp", 120.00,
                        "unit", "1 kg", "stock", stock,
                        "imageUrl", "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=600&q=80",
                        "categoryId", 1, "active", true, "featured", false)))
                .andExpect(status().isCreated()).andReturn();
        return readLong(r, "$.id");
    }

    protected int productStock(String slug) throws Exception {
        MvcResult r = mvc.perform(get("/api/products/" + slug)).andExpect(status().isOk()).andReturn();
        return ((Number) read(r, "$.stock")).intValue();
    }
}
