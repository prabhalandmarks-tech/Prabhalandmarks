/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class RecentDealsAndReviewsApiTest extends IntegrationTest {

    private void setAvailability(String id, String availability, String token) throws Exception {
        mvc.perform(patch("/api/admin/properties/" + id + "/availability")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"availability\":\"" + availability + "\"}"))
                .andExpect(status().isOk());
    }

    @Test
    void soldListingsAppearInRecentDealsUntilBackOnTheMarket() throws Exception {
        String admin = adminToken();
        var created = post("/api/admin/properties", apartment("PUBLISHED", 1), admin).andExpect(status().is2xxSuccessful());
        String id = read(created, "$.id");
        String code = read(created, "$.code");

        get("/api/public/recent-deals?division=SALES", null)
                .andExpect(jsonPath("$.items[*].property.code", not(hasItem(code))));

        setAvailability(id, "SOLD", admin);
        get("/api/public/recent-deals?division=SALES", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].property.code").value(code))
                .andExpect(jsonPath("$.items[0].closedAt").isNotEmpty());
        get("/api/public/recent-deals?division=RENTALS", null)
                .andExpect(jsonPath("$.items[*].property.code", not(hasItem(code))));

        setAvailability(id, "AVAILABLE", admin);
        get("/api/public/recent-deals?division=SALES", null)
                .andExpect(jsonPath("$.items[*].property.code", not(hasItem(code))));
    }

    @Test
    void reviewsAreManagedByAdminsAndOnlyPublishedOnesAreShown() throws Exception {
        String admin = adminToken();
        String shown = "Review shown " + newMobile();
        String hidden = "Review hidden " + newMobile();
        post("/api/admin/reviews", """
                {"customerName":"%s","dealLabel":"Bought a villa in Tellapur","division":"SALES","rating":5,
                 "body":"Every document was checked before we visited."}
                """.formatted(shown), admin).andExpect(status().isCreated());
        var h = post("/api/admin/reviews", """
                {"customerName":"%s","rating":4,"body":"Waiting for the customer's go-ahead.","published":false}
                """.formatted(hidden), admin).andExpect(status().isCreated());

        get("/api/public/reviews", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[*].customerName", hasItem(shown)))
                .andExpect(jsonPath("$.items[*].customerName", not(hasItem(hidden))));

        // validation, and customers cannot manage reviews
        post("/api/admin/reviews", "{\"customerName\":\"X\",\"rating\":9,\"body\":\"short\"}", admin)
                .andExpect(status().isBadRequest());
        post("/api/admin/reviews", "{\"customerName\":\"X\",\"rating\":5,\"body\":\"Long enough review text\"}", newCustomerToken())
                .andExpect(status().isForbidden());

        mvc.perform(delete("/api/admin/reviews/" + read(h, "$.id")).header("Authorization", "Bearer " + admin))
                .andExpect(status().isNoContent());
    }
}
