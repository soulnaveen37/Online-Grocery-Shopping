package com.freshcart.catalog;

import com.freshcart.support.ApiTestBase;
import org.junit.jupiter.api.Test;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class CatalogApiTest extends ApiTestBase {

    @Test
    void listsEightSeededCategoriesWithCounts() throws Exception {
        mvc.perform(get("/api/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(8)))
                .andExpect(jsonPath("$[0].slug").value("fruits"))
                .andExpect(jsonPath("$[0].icon").value("Apple"))
                .andExpect(jsonPath("$[0].productCount").value(greaterThanOrEqualTo(4)));
    }

    @Test
    void productsArePagedAndFilterable() throws Exception {
        mvc.perform(get("/api/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(12)))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(12))
                .andExpect(jsonPath("$.totalElements").value(greaterThanOrEqualTo(36)))
                .andExpect(jsonPath("$.totalPages").isNumber())
                .andExpect(jsonPath("$.content[0].category.slug").isString());

        mvc.perform(get("/api/products").param("category", "dairy-eggs").param("size", "48"))
                .andExpect(jsonPath("$.content[*].category.slug", everyItem(is("dairy-eggs"))));

        mvc.perform(get("/api/products").param("featured", "true").param("size", "48"))
                .andExpect(jsonPath("$.content", hasSize(greaterThanOrEqualTo(6))))
                .andExpect(jsonPath("$.content[*].featured", everyItem(is(true))));

        mvc.perform(get("/api/products").param("q", "mango"))
                .andExpect(jsonPath("$.content[*].name", hasItem(containsStringIgnoringCase("mango"))));

        mvc.perform(get("/api/products").param("size", "500"))
                .andExpect(jsonPath("$.size").value(48));
    }

    @Test
    void sortByPriceAscending() throws Exception {
        String body = mvc.perform(get("/api/products").param("sort", "price_asc").param("size", "48"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        java.util.List<Number> prices = com.jayway.jsonpath.JsonPath.read(body, "$.content[*].price");
        for (int i = 1; i < prices.size(); i++) {
            org.assertj.core.api.Assertions.assertThat(prices.get(i).doubleValue())
                    .isGreaterThanOrEqualTo(prices.get(i - 1).doubleValue());
        }
    }

    @Test
    void productDetailHasRelatedAndMoney() throws Exception {
        mvc.perform(get("/api/products/alphonso-mango"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Alphonso Mango"))
                .andExpect(jsonPath("$.price").value(399.00))
                .andExpect(jsonPath("$.mrp").value(499.00))
                .andExpect(jsonPath("$.imageUrl", startsWith("https://images.unsplash.com/photo-")))
                .andExpect(jsonPath("$.related", hasSize(4)))
                .andExpect(jsonPath("$.related[*].slug", not(hasItem("alphonso-mango"))));
    }

    @Test
    void unknownProductIs404Problem() throws Exception {
        mvc.perform(get("/api/products/no-such-thing"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }
}
