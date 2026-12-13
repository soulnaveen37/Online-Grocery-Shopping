package com.freshcart.admin;

import com.freshcart.support.ApiTestBase;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class AdminApiTest extends ApiTestBase {

    @Test
    void userGets403OnAdminEndpoints() throws Exception {
        Session u = newUser();
        mvc.perform(get("/api/admin/stats").cookie(u.token()))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
        mvc.perform(get("/api/admin/products").cookie(u.token())).andExpect(status().isForbidden());
        mvc.perform(as(u, post("/api/admin/products")).content("{}")).andExpect(status().isForbidden());
    }

    @Test
    void anonymousGets401OnAdminEndpoints() throws Exception {
        mvc.perform(get("/api/admin/stats")).andExpect(status().isUnauthorized());
    }

    @Test
    void adminCanCreateUpdateAndSoftDeleteProduct() throws Exception {
        Session admin = admin();
        String name = "Organic Jaggery " + System.nanoTime();
        MvcResult r = mvc.perform(as(admin, post("/api/admin/products")).content(json(
                        "name", name, "description", "Chemical-free jaggery", "price", 80.50, "mrp", 95,
                        "unit", "500 g", "stock", 25,
                        "imageUrl", "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=600&q=80",
                        "categoryId", 7, "active", true, "featured", true)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug", startsWith("organic-jaggery-")))
                .andExpect(jsonPath("$.price").value(80.50))
                .andExpect(jsonPath("$.category.slug").value("staples"))
                .andReturn();
        long id = readLong(r, "$.id");
        String slug = read(r, "$.slug");

        // second product with the same name gets a distinct slug
        mvc.perform(as(admin, post("/api/admin/products")).content(json(
                        "name", name, "description", "dup", "price", 10, "mrp", 10, "unit", "1 pc", "stock", 1,
                        "imageUrl", "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=600&q=80",
                        "categoryId", 7, "active", true, "featured", false)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.slug", not(is(slug))));

        mvc.perform(as(admin, put("/api/admin/products/" + id)).content(json(
                        "name", name, "description", "Updated", "price", 70, "mrp", 95, "unit", "500 g", "stock", 30,
                        "imageUrl", "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=600&q=80",
                        "categoryId", 7, "active", true, "featured", false)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stock").value(30))
                .andExpect(jsonPath("$.price").value(70));

        mvc.perform(as(admin, delete("/api/admin/products/" + id))).andExpect(status().isNoContent());
        mvc.perform(get("/api/products/" + slug)).andExpect(status().isNotFound());
        mvc.perform(get("/api/admin/products").param("q", name).cookie(admin.token()))
                .andExpect(jsonPath("$.content[?(@.id == " + id + ")].active", contains(false)));
    }

    @Test
    void mrpBelowPriceIs400() throws Exception {
        Session admin = admin();
        mvc.perform(as(admin, post("/api/admin/products")).content(json(
                        "name", "Bad", "description", "x", "price", 100, "mrp", 50, "unit", "1 kg", "stock", 1,
                        "imageUrl", "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=600&q=80",
                        "categoryId", 1, "active", true, "featured", false)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.mrp").exists());
    }

    @Test
    void adminChangesOrderStatusAndInvalidTransitionIs409() throws Exception {
        Session admin = admin();
        long pid = createProduct(admin, "Status Item " + System.nanoTime(), 10);
        Session u = newUser();
        mvc.perform(as(u, post("/api/cart/items")).content(json("productId", pid, "quantity", 1)));
        long orderId = readLong(mvc.perform(as(u, post("/api/orders")).content(checkoutBody("COD")))
                .andExpect(status().isCreated()).andReturn(), "$.id");

        mvc.perform(as(admin, patch("/api/admin/orders/" + orderId + "/status")).content(json("status", "DELIVERED")))
                .andExpect(status().isConflict());
        mvc.perform(as(admin, patch("/api/admin/orders/" + orderId + "/status")).content(json("status", "PACKED")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PACKED"));
        mvc.perform(as(admin, patch("/api/admin/orders/" + orderId + "/status")).content(json("status", "OUT_FOR_DELIVERY")))
                .andExpect(status().isOk());
        mvc.perform(as(admin, patch("/api/admin/orders/" + orderId + "/status")).content(json("status", "CANCELLED")))
                .andExpect(status().isConflict());
        mvc.perform(as(admin, patch("/api/admin/orders/" + orderId + "/status")).content(json("status", "DELIVERED")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.statusHistory", hasSize(4)));

        // admin can read any order
        mvc.perform(get("/api/orders/" + orderId).cookie(admin.token())).andExpect(status().isOk());

        mvc.perform(get("/api/admin/orders").param("status", "DELIVERED").cookie(admin.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].status", everyItem(is("DELIVERED"))))
                .andExpect(jsonPath("$.content[0].customerEmail").isString())
                .andExpect(jsonPath("$.content[0].customerName").isString());
    }

    @Test
    void statsAndMessages() throws Exception {
        Session admin = admin();
        mvc.perform(get("/api/admin/stats").cookie(admin.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.revenue").isNumber())
                .andExpect(jsonPath("$.products").value(greaterThanOrEqualTo(36)))
                .andExpect(jsonPath("$.ordersByStatus.PLACED").isNumber())
                .andExpect(jsonPath("$.ordersByStatus.CANCELLED").isNumber())
                .andExpect(jsonPath("$.revenueLast7Days", hasSize(7)))
                .andExpect(jsonPath("$.recentOrders").isArray());

        var xsrf = fetchCsrf();
        mvc.perform(post("/api/messages").cookie(xsrf).header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                        .content(json("name", "Admin Test", "email", "a@example.com", "subject", "Stats", "body", "Hello admin")))
                .andExpect(status().isCreated());
        MvcResult r = mvc.perform(get("/api/admin/messages").cookie(admin.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].read").value(false))
                .andReturn();
        long mid = readLong(r, "$.content[0].id");
        mvc.perform(as(admin, patch("/api/admin/messages/" + mid + "/read")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.read").value(true));
    }
}
