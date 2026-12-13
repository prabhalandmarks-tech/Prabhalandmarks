/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Public pages are cached in memory; an admin change must show up on the very next request. */
class CacheFreshnessTest extends IntegrationTest {

    @Test
    void adminChangesAreVisibleImmediately() throws Exception {
        String admin = adminToken();
        var created = post("/api/admin/properties", apartment("PUBLISHED", 6), admin);
        String id = read(created, "$.id");
        String code = read(created, "$.code");
        String list = "/api/public/properties?division=SALES&q=" + code;

        // warm the cache
        get(list, null).andExpect(jsonPath("$.totalElements").value(1));
        get("/api/public/properties/" + code, null).andExpect(status().isOk());

        // edit: the new title shows at once
        put("/api/admin/properties/" + id, apartment("PUBLISHED", 6).replace("Test Residency 3 BHK", "Renamed Residency"), admin)
                .andExpect(status().isOk());
        get("/api/public/properties/" + code, null).andExpect(jsonPath("$.title").value("Renamed Residency"));

        // unpublish: gone from search and from its page at once
        mvc.perform(patch("/api/admin/properties/" + id + "/status").header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"UNPUBLISHED\"}"))
                .andExpect(status().isOk());
        get(list, null).andExpect(jsonPath("$.totalElements").value(0));
        get("/api/public/properties/" + code, null).andExpect(status().isNotFound());
    }

    @Test
    void localitySuggestionsFollowListings() throws Exception {
        get("/api/public/locations/suggest?q=zzunique", null).andExpect(content().string(not(containsString("Zzunique"))));
        post("/api/admin/properties", apartment("PUBLISHED", 6).replace("Kondapur", "Zzunique Nagar"), adminToken())
                .andExpect(status().is2xxSuccessful());
        get("/api/public/locations/suggest?q=zzuni", null).andExpect(content().string(containsString("Zzunique Nagar")));
    }
}
