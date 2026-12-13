package com.freshcart.order;

import com.freshcart.support.ApiTestBase;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class CartAndOrderApiTest extends ApiTestBase {

    private String slugOf(long productId) throws Exception {
        MvcResult r = mvc.perform(get("/api/products").param("q", "").param("size", "48").param("sort", "newest"))
                .andReturn();
        java.util.List<Object> slugs = read(r, "$.content[?(@.id == " + productId + ")].slug");
        return (String) slugs.get(0);
    }

    @Test
    void cartAddsUpdatesRemovesAndComputesTotals() throws Exception {
        Session admin = admin();
        long id = createProduct(admin, "Cart Test Item " + System.nanoTime(), 10);
        Session u = newUser();

        mvc.perform(as(u, post("/api/cart/items")).content(json("productId", id, "quantity", 2)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].quantity").value(2))
                .andExpect(jsonPath("$.items[0].lineTotal").value(200.00))
                .andExpect(jsonPath("$.itemCount").value(2))
                .andExpect(jsonPath("$.subtotal").value(200.00))
                .andExpect(jsonPath("$.deliveryFee").value(40.00))
                .andExpect(jsonPath("$.total").value(240.00));

        // adds to existing quantity; free delivery at >= 499
        mvc.perform(as(u, post("/api/cart/items")).content(json("productId", id, "quantity", 3)))
                .andExpect(jsonPath("$.items[0].quantity").value(5))
                .andExpect(jsonPath("$.deliveryFee").value(0))
                .andExpect(jsonPath("$.total").value(500.00));

        mvc.perform(as(u, patch("/api/cart/items/" + id)).content(json("quantity", 1)))
                .andExpect(jsonPath("$.items[0].quantity").value(1));

        mvc.perform(as(u, patch("/api/cart/items/" + id)).content(json("quantity", 0)))
                .andExpect(jsonPath("$.items", hasSize(0)));

        mvc.perform(as(u, post("/api/cart/items")).content(json("productId", id, "quantity", 1)));
        mvc.perform(as(u, delete("/api/cart/items/" + id)))
                .andExpect(jsonPath("$.items", hasSize(0)));

        mvc.perform(as(u, post("/api/cart/items")).content(json("productId", id, "quantity", 1)));
        mvc.perform(as(u, delete("/api/cart")))
                .andExpect(jsonPath("$.items", hasSize(0)))
                .andExpect(jsonPath("$.total").value(0));
    }

    @Test
    void addingMoreThanStockIs409() throws Exception {
        long id = createProduct(admin(), "Scarce Item " + System.nanoTime(), 3);
        Session u = newUser();
        mvc.perform(as(u, post("/api/cart/items")).content(json("productId", id, "quantity", 2)))
                .andExpect(status().isOk());
        mvc.perform(as(u, post("/api/cart/items")).content(json("productId", id, "quantity", 2)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("Only 3 left")));
    }

    @Test
    void checkoutDecrementsStockAndClearsCart() throws Exception {
        long id = createProduct(admin(), "Checkout Item " + System.nanoTime(), 5);
        String slug = slugOf(id);
        Session u = newUser();
        mvc.perform(as(u, post("/api/cart/items")).content(json("productId", id, "quantity", 2)));

        MvcResult r = mvc.perform(as(u, post("/api/orders")).content(checkoutBody("COD")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.orderNumber", matchesPattern("FC-\\d{4}-\\d{6}")))
                .andExpect(jsonPath("$.status").value("PLACED"))
                .andExpect(jsonPath("$.paymentMethod").value("COD"))
                .andExpect(jsonPath("$.items", hasSize(1)))
                .andExpect(jsonPath("$.items[0].quantity").value(2))
                .andExpect(jsonPath("$.subtotal").value(200.00))
                .andExpect(jsonPath("$.deliveryFee").value(40.00))
                .andExpect(jsonPath("$.total").value(240.00))
                .andExpect(jsonPath("$.address.city").value("Bengaluru"))
                .andExpect(jsonPath("$.phone").value("9876543210"))
                .andExpect(jsonPath("$.statusHistory[0].status").value("PLACED"))
                .andExpect(jsonPath("$.createdAt").isString())
                .andReturn();
        long orderId = readLong(r, "$.id");

        assertThat(productStock(slug)).isEqualTo(3);
        mvc.perform(get("/api/cart").cookie(u.token())).andExpect(jsonPath("$.items", hasSize(0)));

        mvc.perform(get("/api/orders").cookie(u.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(orderId))
                .andExpect(jsonPath("$.content[0].itemCount").value(2))
                .andExpect(jsonPath("$.content[0].previewImages", hasSize(1)));

        mvc.perform(get("/api/orders/" + orderId).cookie(u.token())).andExpect(status().isOk());
        // someone else's order is invisible
        mvc.perform(get("/api/orders/" + orderId).cookie(newUser().token())).andExpect(status().isNotFound());
    }

    @Test
    void cardPaymentStoresOnlyLastFourDigits() throws Exception {
        long id = createProduct(admin(), "Card Item " + System.nanoTime(), 5);
        Session u = newUser();
        mvc.perform(as(u, post("/api/cart/items")).content(json("productId", id, "quantity", 1)));
        String body = json("address", raw(address()), "phone", "9876543210", "paymentMethod", "CARD",
                "card", raw(json("number", "4111111111114242", "name", "Test User", "expiry", "12/30", "cvv", "123")));
        mvc.perform(as(u, post("/api/orders")).content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.paymentRef", startsWith("PAY-")))
                .andExpect(jsonPath("$.paymentRef", containsString("4242")))
                .andExpect(jsonPath("$.paymentRef", not(containsString("411111"))));
    }

    @Test
    void checkoutWithEmptyCartIs400() throws Exception {
        Session u = newUser();
        mvc.perform(as(u, post("/api/orders")).content(checkoutBody("COD")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void secondBuyerOfLastStockGets409AndStockNeverNegative() throws Exception {
        long id = createProduct(admin(), "Last Item " + System.nanoTime(), 2);
        String slug = slugOf(id);
        Session a = newUser();
        Session b = newUser();
        mvc.perform(as(a, post("/api/cart/items")).content(json("productId", id, "quantity", 2))).andExpect(status().isOk());
        mvc.perform(as(b, post("/api/cart/items")).content(json("productId", id, "quantity", 2))).andExpect(status().isOk());

        String upi = json("address", raw(address()), "phone", "9876543210", "paymentMethod", "UPI", "upiId", "asha@okaxis");
        mvc.perform(as(a, post("/api/orders")).content(upi))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.paymentRef", startsWith("PAY-")));
        mvc.perform(as(b, post("/api/orders")).content(checkoutBody("COD")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("Only 0 left")));
        assertThat(productStock(slug)).isZero();
    }

    @Test
    void cancelOnlyWhenPlacedAndRestoresStock() throws Exception {
        Session admin = admin();
        long id = createProduct(admin, "Cancel Item " + System.nanoTime(), 4);
        String slug = slugOf(id);
        Session u = newUser();
        mvc.perform(as(u, post("/api/cart/items")).content(json("productId", id, "quantity", 3)));
        long orderId = readLong(mvc.perform(as(u, post("/api/orders")).content(checkoutBody("COD")))
                .andExpect(status().isCreated()).andReturn(), "$.id");
        assertThat(productStock(slug)).isEqualTo(1);

        mvc.perform(as(u, post("/api/orders/" + orderId + "/cancel")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"))
                .andExpect(jsonPath("$.statusHistory", hasSize(2)));
        assertThat(productStock(slug)).isEqualTo(4);

        mvc.perform(as(u, post("/api/orders/" + orderId + "/cancel"))).andExpect(status().isConflict());

        // a PACKED order cannot be cancelled by the customer
        mvc.perform(as(u, post("/api/cart/items")).content(json("productId", id, "quantity", 1)));
        long second = readLong(mvc.perform(as(u, post("/api/orders")).content(checkoutBody("COD"))).andReturn(), "$.id");
        mvc.perform(as(admin, patch("/api/admin/orders/" + second + "/status")).content(json("status", "PACKED")))
                .andExpect(status().isOk());
        mvc.perform(as(u, post("/api/orders/" + second + "/cancel"))).andExpect(status().isConflict());
    }
}
