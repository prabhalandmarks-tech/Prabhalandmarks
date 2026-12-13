/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks;

import org.junit.jupiter.api.Test;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ListingAndEnquiryApiTest extends IntegrationTest {

    @Test
    void publishingNeedsAtLeastOnePhotoButDraftsDoNot() throws Exception {
        String admin = adminToken();
        post("/api/admin/properties", apartment("PUBLISHED", 0), admin)
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("NOT_READY_TO_PUBLISH"));
        post("/api/admin/properties", apartment("DRAFT", 11), admin)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("TOO_MANY_IMAGES"));
        post("/api/admin/properties", apartment("PUBLISHED", 1), admin)
                .andExpect(status().is2xxSuccessful());
        post("/api/admin/properties", apartment("PUBLISHED", 10), admin)
                .andExpect(status().is2xxSuccessful());

        var draft = post("/api/admin/properties", apartment("DRAFT", 2), admin)
                .andExpect(status().is2xxSuccessful())
                .andExpect(jsonPath("$.code", startsWith("PLS")));
        // drafts are invisible on the public website
        get("/api/public/properties/" + read(draft, "$.code"), null).andExpect(status().isNotFound());

        var live = post("/api/admin/properties", apartment("PUBLISHED", 6), admin)
                .andExpect(jsonPath("$.status").value("PUBLISHED"));
        get("/api/public/properties/" + read(live, "$.code"), null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.images.length()").value(6));
    }

    @Test
    void salesAndRentalsAreNeverMixed() throws Exception {
        String code = read(post("/api/admin/properties", apartment("PUBLISHED", 6), adminToken()), "$.code");
        get("/api/public/properties?division=RENTALS&size=48", null)
                .andExpect(status().isOk())
                .andExpect(content().string(org.hamcrest.Matchers.not(containsString(code))));
        get("/api/public/properties?division=SALES&size=48", null)
                .andExpect(content().string(containsString(code)));
    }

    @Test
    void interestNeedsSignInIsStoredOnceAndReachesTheAdmin() throws Exception {
        String admin = adminToken();
        var created = post("/api/admin/properties", apartment("PUBLISHED", 6), admin);
        String id = read(created, "$.id");
        String code = read(created, "$.code");
        String body = "{\"propertyId\":" + id + ",\"message\":\"Site visit on Saturday?\"}";

        post("/api/me/enquiries", body, null).andExpect(status().isUnauthorized());

        String customer = newCustomerToken();
        post("/api/me/enquiries", body, customer).andExpect(status().isOk()).andExpect(jsonPath("$.duplicate").value(false));
        post("/api/me/enquiries", body, customer).andExpect(status().isOk()).andExpect(jsonPath("$.duplicate").value(true));

        get("/api/me/enquiries", customer).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
        // the admin finds it by the property code
        get("/api/admin/enquiries?type=PROPERTY&q=" + code, admin)
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("Site visit on Saturday?")));
    }

    @Test
    void shareLinkSitemapAndRobotsDescribePublishedListings() throws Exception {
        String code = read(post("/api/admin/properties", apartment("PUBLISHED", 6), adminToken()), "$.code");

        get("/share/p/" + code, null)
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("og:title")))
                .andExpect(content().string(containsString("Test Residency 3 BHK | ₹1.25 Cr")))
                .andExpect(content().string(containsString("/property/" + code)));
        get("/share/p/NOPE999", null).andExpect(status().isNotFound());

        get("/sitemap.xml", null).andExpect(status().isOk()).andExpect(content().string(containsString("/property/" + code)));
        get("/robots.txt", null).andExpect(status().isOk()).andExpect(content().string(containsString("Disallow: /admin")));
    }

    @Test
    void contactFormIsSavedForTheAdmin() throws Exception {
        post("/api/public/contact",
                "{\"name\":\"Owner Ravi\",\"mobile\":\"%s\",\"email\":\"owner@example.com\",\"message\":\"I want to list my villa.\"}".formatted(newMobile()),
                null).andExpect(status().isOk());
        get("/api/admin/enquiries?type=GENERAL&q=Ravi", adminToken())
                .andExpect(jsonPath("$.totalElements").value(1));
    }
}
