/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks;

import com.prabha.landmarks.marketing.UnsubscribeTokens;
import com.prabha.landmarks.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class MarketingAndCleanupApiTest extends IntegrationTest {

    @Autowired UnsubscribeTokens tokens;
    @Autowired UserRepository users;

    @Test
    void postsAreManagedByAdminsAndOnlyPublishedOnesAreShown() throws Exception {
        String admin = adminToken();
        String shown = "Diwali offer " + newMobile();
        String draft = "Draft post " + newMobile();
        var p = post("/api/admin/posts", """
                {"title":"%s","body":"Zero brokerage on all villas booked this month.","tag":"Offer",
                 "ctaLabel":"See villas","ctaUrl":"/sales?types=VILLA"}
                """.formatted(shown), admin).andExpect(status().isCreated());
        post("/api/admin/posts", "{\"title\":\"%s\",\"body\":\"Not ready for the website yet.\",\"published\":false}".formatted(draft), admin)
                .andExpect(status().isCreated());

        get("/api/public/posts", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].title", hasItem(shown)))
                .andExpect(jsonPath("$[*].title", not(hasItem(draft))));

        // links must be on this site or https; customers cannot manage posts
        post("/api/admin/posts", "{\"title\":\"X\",\"body\":\"Long enough body text\",\"ctaUrl\":\"javascript:alert(1)\"}", admin)
                .andExpect(status().isBadRequest());
        post("/api/admin/posts", "{\"title\":\"X\",\"body\":\"Long enough body text\"}", newCustomerToken())
                .andExpect(status().isForbidden());

        // tests run without email, so sending is refused clearly
        post("/api/admin/posts/" + read(p, "$.id") + "/send", "", admin)
                .andExpect(status().isServiceUnavailable());

        mvc.perform(delete("/api/admin/posts/" + read(p, "$.id")).header("Authorization", "Bearer " + admin))
                .andExpect(status().isNoContent());
        get("/api/public/posts", null).andExpect(jsonPath("$[*].title", not(hasItem(shown))));
    }

    @Test
    void unsubscribeNeedsTheSignedLink() throws Exception {
        String mobile = newMobile();
        post("/api/auth/mobile/login",
                "{\"mobile\":\"%s\",\"email\":\"u%s@example.com\",\"fullName\":\"Unsub Test\",\"acceptTerms\":true}".formatted(mobile, mobile), null)
                .andExpect(status().isOk());
        long id = users.findByMobile(mobile).orElseThrow().getId();
        long before = get("/api/admin/posts/audience", adminToken()).andReturn().getResponse().getContentAsString().length();
        assertThat(before).isPositive();

        post("/api/public/unsubscribe", "{\"u\":\"%d\",\"t\":\"wrong-token-wrong-token-\"}".formatted(id), null)
                .andExpect(status().isBadRequest());
        assertThat(users.findById(id).orElseThrow().isMarketingOptOut()).isFalse();

        post("/api/public/unsubscribe", "{\"u\":\"%d\",\"t\":\"%s\"}".formatted(id, tokens.token(id)), null)
                .andExpect(status().isOk());
        assertThat(users.findById(id).orElseThrow().isMarketingOptOut()).isTrue();
        assertThat(users.marketingAudience()).noneMatch(u -> u.getId() == id);
    }

    @Test
    void superAdminCanPermanentlyDeleteACustomer() throws Exception {
        String mobile = newMobile();
        var login = post("/api/auth/mobile/login",
                "{\"mobile\":\"%s\",\"email\":\"d%s@example.com\",\"fullName\":\"Delete Me\",\"acceptTerms\":true}".formatted(mobile, mobile), null)
                .andExpect(status().isOk());
        String customer = read(login, "$.token");
        String propertyId = read(post("/api/admin/properties", apartment("PUBLISHED", 1), adminToken()), "$.id");
        post("/api/me/enquiries", "{\"propertyId\":%s,\"message\":\"Please call me\"}".formatted(propertyId), customer)
                .andExpect(status().is2xxSuccessful());
        long id = users.findByMobile(mobile).orElseThrow().getId();

        // a customer cannot delete accounts
        mvc.perform(delete("/api/admin/users/" + id).header("Authorization", "Bearer " + customer))
                .andExpect(status().isForbidden());
        // admin accounts are protected
        long adminId = users.findByEmailIgnoreCase(adminEmail).orElseThrow().getId();
        mvc.perform(delete("/api/admin/users/" + adminId).header("Authorization", "Bearer " + adminToken()))
                .andExpect(status().isBadRequest());

        mvc.perform(delete("/api/admin/users/" + id).header("Authorization", "Bearer " + adminToken()))
                .andExpect(status().isNoContent());
        assertThat(users.findById(id)).isEmpty();
    }
}
