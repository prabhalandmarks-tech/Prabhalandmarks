/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks;

import org.junit.jupiter.api.Test;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Staff onboarding, staff limits, the approval flow and owner-contact privacy. */
class StaffApprovalApiTest extends IntegrationTest {

    private String newStaffToken(String tag) throws Exception {
        String mobile = "9" + newMobile().substring(1);
        String email = "staff." + tag + "." + mobile + "@example.com";
        post("/api/admin/staff", """
                {"fullName":"Staff %s","email":"%s","mobile":"%s","designation":"Sales executive",
                 "panNumber":"abcde1234f","aadhaarNumber":"2345 6789 0123","password":"Welcome2026"}
                """.formatted(tag, email, mobile), adminToken())
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.panNumber").value("ABCDE1234F"))
                .andExpect(jsonPath("$.aadhaarLast4").value("0123"));
        var r = post("/api/auth/admin/login", "{\"email\":\"%s\",\"password\":\"Welcome2026\"}".formatted(email), null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("STAFF"));
        return read(r, "$.token");
    }

    @Test
    void staffSubmissionsWaitForApproval() throws Exception {
        String staff = newStaffToken("a");

        // a new listing from staff is a draft awaiting approval, even if it asks to be published and featured
        String body = apartment("PUBLISHED", 6).replace("\"amenities\"", "\"featured\":true,\"amenities\"");
        var created = post("/api/admin/properties", body, staff)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andExpect(jsonPath("$.featured").value(false))
                .andExpect(jsonPath("$.reviewStatus").value("PENDING"));
        String id = read(created, "$.id");
        String code = read(created, "$.code");
        get("/api/public/properties/" + code, null).andExpect(status().isNotFound());

        // staff only see their own listings, and cannot use admin-only endpoints
        get("/api/admin/properties", staff).andExpect(jsonPath("$.totalElements").value(1));
        get("/api/admin/dashboard", staff).andExpect(status().isForbidden());
        get("/api/admin/staff", staff).andExpect(status().isForbidden());
        mvc.perform(patch("/api/admin/properties/" + id + "/status").header("Authorization", "Bearer " + staff)
                .contentType("application/json").content("{\"status\":\"PUBLISHED\"}")).andExpect(status().isForbidden());

        // another staff member cannot open it
        String other = newStaffToken("b");
        get("/api/admin/properties/" + id, other).andExpect(status().isForbidden());

        // the admin sees it in the queue and approves + publishes it
        get("/api/admin/approvals", adminToken()).andExpect(jsonPath("$[*].property.code", hasItem(code)));
        post("/api/admin/properties/" + id + "/approve", "{\"publish\":true}", adminToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PUBLISHED"))
                .andExpect(jsonPath("$.reviewStatus").value("APPROVED"));
        get("/api/public/properties/" + code, null).andExpect(status().isOk());

        // a staff edit of the live listing is held: the website keeps the approved title
        String edited = apartment("DRAFT", 6).replace("Test Residency 3 BHK", "Edited Residency 3 BHK");
        put("/api/admin/properties/" + id, edited, staff)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PUBLISHED"))
                .andExpect(jsonPath("$.reviewStatus").value("PENDING"))
                .andExpect(jsonPath("$.pendingChanges.title").value("Edited Residency 3 BHK"));
        get("/api/public/properties/" + code, null).andExpect(jsonPath("$.title").value("Test Residency 3 BHK"));

        // sent back with a note, then resubmitted and approved
        post("/api/admin/properties/" + id + "/reject", "{\"note\":\"Add the RERA number\"}", adminToken())
                .andExpect(jsonPath("$.reviewStatus").value("REJECTED"))
                .andExpect(jsonPath("$.reviewNote").value("Add the RERA number"));
        put("/api/admin/properties/" + id, edited, staff).andExpect(jsonPath("$.reviewStatus").value("PENDING"));
        post("/api/admin/properties/" + id + "/approve", "{\"publish\":false}", adminToken())
                .andExpect(jsonPath("$.title").value("Edited Residency 3 BHK"))
                .andExpect(jsonPath("$.pendingChanges").value(nullValue()));
        get("/api/public/properties/" + code, null).andExpect(jsonPath("$.title").value("Edited Residency 3 BHK"));

        // a listing that has been live cannot be deleted by staff
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/admin/properties/" + id)
                .header("Authorization", "Bearer " + staff)).andExpect(status().isForbidden());
    }

    @Test
    void deactivatedStaffIsLockedOut() throws Exception {
        String staff = newStaffToken("c");
        var list = get("/api/admin/staff", adminToken()).andExpect(status().isOk());
        String id = read(list, "$[0].id");
        mvc.perform(patch("/api/admin/staff/" + id + "/active").header("Authorization", "Bearer " + adminToken())
                .contentType("application/json").content("{\"active\":false}")).andExpect(status().isOk());
        get("/api/admin/properties", staff).andExpect(status().isUnauthorized());
    }

    @Test
    void staffKycIsValidated() throws Exception {
        post("/api/admin/staff", """
                {"fullName":"Bad Pan","email":"bad.pan@example.com","mobile":"9123456780",
                 "panNumber":"12345","aadhaarNumber":"234567890123","password":"Welcome2026"}
                """, adminToken()).andExpect(status().isBadRequest());
        post("/api/admin/staff", """
                {"fullName":"Bad Aadhaar","email":"bad.aadhaar@example.com","mobile":"9123456781",
                 "panNumber":"ABCDE1234F","aadhaarNumber":"1234","password":"Welcome2026"}
                """, adminToken()).andExpect(status().isBadRequest());
    }

    @Test
    void ownerContactIsPrivateUnlessShared() throws Exception {
        String priv = apartment("PUBLISHED", 6).replace("\"amenities\"",
                "\"address\":\"Flat 402, Road 5\",\"ownerName\":\"Ravi\",\"ownerPhone\":\"+91 90000 11111\",\"amenities\"");
        var r1 = post("/api/admin/properties", priv, adminToken()).andExpect(status().isCreated())
                .andExpect(jsonPath("$.ownerPhone").value("+91 90000 11111"));
        get("/api/public/properties/" + read(r1, "$.code"), null)
                .andExpect(jsonPath("$.ownerPhone").value(nullValue()))
                .andExpect(jsonPath("$.ownerName").value(nullValue()))
                .andExpect(jsonPath("$.address").value(nullValue()));

        String shared = priv.replace("\"amenities\"", "\"ownerContactPublic\":true,\"amenities\"");
        var r2 = post("/api/admin/properties", shared, adminToken()).andExpect(status().isCreated());
        get("/api/public/properties/" + read(r2, "$.code"), null)
                .andExpect(jsonPath("$.ownerContactPublic").value(true))
                .andExpect(jsonPath("$.ownerPhone").value("+91 90000 11111"))
                .andExpect(jsonPath("$.address").value(nullValue()));
    }

    @Test
    void analyticsAreAdminOnly() throws Exception {
        get("/api/admin/analytics", adminToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.days.length()").value(30))
                .andExpect(jsonPath("$.enquiryPipeline.length()").value(4))
                .andExpect(jsonPath("$.listingsByDivision.length()").value(2));
        get("/api/admin/analytics", newStaffToken("d")).andExpect(status().isForbidden());
        get("/api/admin/analytics", null).andExpect(status().isUnauthorized());
    }
}
