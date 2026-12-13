package com.freshcart.order;

import com.freshcart.support.ApiTestBase;
import org.junit.jupiter.api.RepeatedTest;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.*;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Several buyers race for the last unit: exactly one wins, the rest get 409, and stock never goes negative. */
class ConcurrentCheckoutTest extends ApiTestBase {

    @RepeatedTest(3)
    void onlyOneBuyerGetsTheLastUnit() throws Exception {
        long id = createProduct(admin(), "Race Item " + System.nanoTime(), 1);
        String slug = read(mvc.perform(get("/api/products").param("sort", "newest").param("size", "1")).andReturn(),
                "$.content[0].slug");
        int buyers = 4;
        List<Session> sessions = new ArrayList<>();
        for (int i = 0; i < buyers; i++) {
            Session s = newUser();
            mvc.perform(as(s, post("/api/cart/items")).content(json("productId", id, "quantity", 1)))
                    .andExpect(status().isOk());
            sessions.add(s);
        }

        ExecutorService pool = Executors.newFixedThreadPool(buyers);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Integer>> results = new ArrayList<>();
        for (Session s : sessions) {
            results.add(pool.submit(() -> {
                start.await();
                return mvc.perform(as(s, post("/api/orders")).content(checkoutBody("COD")))
                        .andReturn().getResponse().getStatus();
            }));
        }
        start.countDown();
        List<Integer> statuses = new ArrayList<>();
        for (Future<Integer> f : results) statuses.add(f.get(30, TimeUnit.SECONDS));
        pool.shutdown();

        assertThat(statuses).filteredOn(s -> s == 201).hasSize(1);
        assertThat(statuses).filteredOn(s -> s == 409).hasSize(buyers - 1);
        assertThat(productStock(slug)).isZero();
    }
}
