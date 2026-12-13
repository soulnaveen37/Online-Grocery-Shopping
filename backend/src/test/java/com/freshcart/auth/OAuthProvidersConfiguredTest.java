package com.freshcart.auth;

import com.freshcart.support.ApiTestBase;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MvcResult;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** With GitHub credentials set (and Google not), only GitHub is offered and its login redirect works. */
@TestPropertySource(properties = {
        "app.oauth.github.client-id=test-github-id",
        "app.oauth.github.client-secret=test-github-secret",
        "app.oauth.google.client-id=only-id-no-secret"
})
class OAuthProvidersConfiguredTest extends ApiTestBase {

    @Test
    void listsOnlyFullyConfiguredProviders() throws Exception {
        mvc.perform(get("/api/auth/providers"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", contains("github")));
    }

    @Test
    void authorizationRedirectUsesForwardedFrontendOrigin() throws Exception {
        MvcResult r = mvc.perform(get("/oauth2/authorization/github")
                        .header("X-Forwarded-Host", "localhost:3000")
                        .header("X-Forwarded-Proto", "http"))
                .andExpect(status().is3xxRedirection())
                .andReturn();
        String location = URLDecoder.decode(r.getResponse().getHeader("Location"), StandardCharsets.UTF_8);
        assertThat(location).startsWith("https://github.com/login/oauth/authorize");
        assertThat(location).contains("client_id=test-github-id");
        assertThat(location).contains("redirect_uri=http://localhost:3000/login/oauth2/code/github");
    }

    @Test
    void unconfiguredProviderIsNotRoutable() throws Exception {
        mvc.perform(get("/oauth2/authorization/google")).andExpect(status().isNotFound());
    }
}
