/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks;

import com.prabha.landmarks.common.PublicCache;
import com.prabha.landmarks.property.TaxonomyService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The very first request after a restart must work, whichever page it is. */
class ColdStartTest extends IntegrationTest {

    @Autowired
    TaxonomyService taxonomy;

    @Autowired
    PublicCache cache;

    @Test
    void homeDataLoadsWithEmptyCaches() throws Exception {
        // simulate a fresh start: empty type cache and empty public cache
        put("/api/admin/settings", "{\"announcement_text\":\"\"}", adminToken()).andExpect(status().isOk());
        var t = taxonomy.all().getFirst();
        put("/api/admin/property-types/" + t.id(), ("{\"division\":\"%s\",\"category\":\"%s\",\"code\":\"%s\",\"label\":\"%s\"," +
                "\"hasRooms\":%s,\"isLand\":%s,\"isOffice\":%s,\"active\":true,\"sortOrder\":%d}")
                .formatted(t.division(), t.category(), t.code(), t.label(), t.hasRooms(), t.isLand(), t.isOffice(), t.sortOrder()), adminToken())
                .andExpect(status().isOk());
        get("/api/public/meta", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.types[0].fields").isArray());
    }
}
