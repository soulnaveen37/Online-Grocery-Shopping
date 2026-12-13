package com.freshcart.admin;

import com.freshcart.support.ApiTestBase;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Admin user management: list customers/admins, promote/demote, create admin accounts. */
class UserAdminApiTest extends ApiTestBase {

    private long userId(Session s) throws Exception {
        return readLong(mvc.perform(get("/api/auth/me").cookie(s.token())).andReturn(), "$.id");
    }

    @Test
    void adminListsUsersWithSearchAndRoleFilter() throws Exception {
        Session admin = admin();
        String email = uniqueEmail();
        register("Meena Customer", email, "secret123");

        mvc.perform(get("/api/admin/users").param("q", email).cookie(admin.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].email").value(email))
                .andExpect(jsonPath("$.content[0].name").value("Meena Customer"))
                .andExpect(jsonPath("$.content[0].role").value("USER"))
                .andExpect(jsonPath("$.content[0].provider").value("LOCAL"))
                .andExpect(jsonPath("$.content[0].orderCount").value(0))
                .andExpect(jsonPath("$.content[0].createdAt").isString());

        mvc.perform(get("/api/admin/users").param("role", "ADMIN").param("size", "48").cookie(admin.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].role", everyItem(is("ADMIN"))))
                .andExpect(jsonPath("$.content[*].email", hasItem(ADMIN_EMAIL)));
    }

    @Test
    void promotionAndDemotionTakeEffectOnTheUsersExistingToken() throws Exception {
        Session admin = admin();
        Session u = newUser();
        long id = userId(u);

        mvc.perform(get("/api/admin/stats").cookie(u.token())).andExpect(status().isForbidden());

        mvc.perform(as(admin, patch("/api/admin/users/" + id + "/role")).content(json("role", "ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ADMIN"));

        // same cookie, no re-login: access granted immediately
        mvc.perform(get("/api/admin/stats").cookie(u.token())).andExpect(status().isOk());
        mvc.perform(get("/api/auth/me").cookie(u.token())).andExpect(jsonPath("$.role").value("ADMIN"));

        mvc.perform(as(admin, patch("/api/admin/users/" + id + "/role")).content(json("role", "USER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("USER"));

        // revoked immediately too — an old token can't keep admin powers
        mvc.perform(get("/api/admin/stats").cookie(u.token())).andExpect(status().isForbidden());
    }

    @Test
    void demotedAdminLosesAccessToOtherCustomersOrders() throws Exception {
        Session admin = admin();
        long pid = createProduct(admin, "Role Order Item " + System.nanoTime(), 10);
        Session buyer = newUser();
        mvc.perform(as(buyer, post("/api/cart/items")).content(json("productId", pid, "quantity", 1)));
        long orderId = readLong(mvc.perform(as(buyer, post("/api/orders")).content(checkoutBody("COD")))
                .andExpect(status().isCreated()).andReturn(), "$.id");

        Session helper = newUser();
        long helperId = userId(helper);
        mvc.perform(as(admin, patch("/api/admin/users/" + helperId + "/role")).content(json("role", "ADMIN")))
                .andExpect(status().isOk());
        mvc.perform(get("/api/orders/" + orderId).cookie(helper.token())).andExpect(status().isOk());

        mvc.perform(as(admin, patch("/api/admin/users/" + helperId + "/role")).content(json("role", "USER")))
                .andExpect(status().isOk());
        mvc.perform(get("/api/orders/" + orderId).cookie(helper.token())).andExpect(status().isNotFound());
    }

    @Test
    void adminCannotChangeOwnRole() throws Exception {
        Session admin = admin();
        long myId = userId(admin);
        mvc.perform(as(admin, patch("/api/admin/users/" + myId + "/role")).content(json("role", "USER")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("own role")));
    }

    @Test
    void unknownUserIs404AndMissingRoleIs400() throws Exception {
        Session admin = admin();
        mvc.perform(as(admin, patch("/api/admin/users/999999/role")).content(json("role", "ADMIN")))
                .andExpect(status().isNotFound());
        Session u = newUser();
        mvc.perform(as(admin, patch("/api/admin/users/" + userId(u) + "/role")).content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void adminCreatesNewAdminAccountThatCanSignIn() throws Exception {
        Session admin = admin();
        String email = uniqueEmail();
        mvc.perform(as(admin, post("/api/admin/users")).content(json(
                        "name", "Ravi Manager", "email", email, "password", "Manager123", "role", "ADMIN")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("ADMIN"))
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());

        Session ravi = login(email, "Manager123");
        mvc.perform(get("/api/admin/stats").cookie(ravi.token())).andExpect(status().isOk());

        // duplicate email
        mvc.perform(as(admin, post("/api/admin/users")).content(json(
                        "name", "Dup", "email", email, "password", "Manager123", "role", "ADMIN")))
                .andExpect(status().isConflict());
        // weak password
        mvc.perform(as(admin, post("/api/admin/users")).content(json(
                        "name", "Weak", "email", uniqueEmail(), "password", "short", "role", "ADMIN")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.password").exists());
    }

    @Test
    void customersCannotUseUserManagement() throws Exception {
        Session u = newUser();
        mvc.perform(get("/api/admin/users").cookie(u.token())).andExpect(status().isForbidden());
        mvc.perform(as(u, patch("/api/admin/users/" + userId(u) + "/role")).content(json("role", "ADMIN")))
                .andExpect(status().isForbidden());
        mvc.perform(as(u, post("/api/admin/users")).content(json(
                        "name", "Sneaky", "email", uniqueEmail(), "password", "Sneaky123", "role", "ADMIN")))
                .andExpect(status().isForbidden());
        // and they are still a plain customer
        mvc.perform(get("/api/auth/me").cookie(u.token())).andExpect(jsonPath("$.role").value("USER"));
    }

    @Test
    void anonymousGets401() throws Exception {
        mvc.perform(get("/api/admin/users")).andExpect(status().isUnauthorized());
    }
}
