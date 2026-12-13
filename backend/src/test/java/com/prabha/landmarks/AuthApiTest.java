/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks;

import com.prabha.landmarks.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AuthApiTest extends IntegrationTest {

    @Autowired
    UserRepository users;

    @Autowired
    PasswordEncoder encoder;

    @Test
    void mobileSignInRegistersNewCustomerThenRequiresTheirEmail() throws Exception {
        setOtpRequired(false);
        String m = newMobile();

        // New number without a name: asked to complete registration
        post("/api/auth/mobile/login", "{\"mobile\":\"%s\",\"email\":\"a%s@example.com\"}".formatted(m, m), null)
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("REGISTRATION_REQUIRED"));

        // With a name: account created and signed in
        // consent to terms is required for a new account
        post("/api/auth/mobile/login", "{\"mobile\":\"%s\",\"email\":\"a%s@example.com\",\"fullName\":\"Asha Rao\"}".formatted(m, m), null)
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("TERMS_REQUIRED"));
        post("/api/auth/mobile/login", "{\"mobile\":\"%s\",\"email\":\"a%s@example.com\",\"fullName\":\"Asha R4o\",\"acceptTerms\":true}".formatted(m, m), null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_NAME"));
        post("/api/auth/mobile/login", ("{\"mobile\":\"%s\",\"email\":\"a%s@example.com\",\"fullName\":\"Asha  Rao\"," +
                "\"interest\":\"rent\",\"acceptTerms\":true,\"whatsappUpdates\":true}").formatted(m, m), null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.interest").value("RENT"))
                .andExpect(jsonPath("$.user.whatsappOptIn").value(true))
                .andExpect(jsonPath("$.token", notNullValue()))
                .andExpect(jsonPath("$.user.mobile").value(m));

        // Someone else typing the same number with a different email is refused
        post("/api/auth/mobile/login", "{\"mobile\":\"%s\",\"email\":\"intruder@example.com\"}".formatted(m), null)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("EMAIL_MISMATCH"));

        // The owner signs in again with their email (any letter case)
        post("/api/auth/mobile/login", "{\"mobile\":\"%s\",\"email\":\"A%s@Example.com\"}".formatted(m, m), null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.fullName").value("Asha Rao"));
    }

    @Test
    void mobileNumberIsMandatoryAndValidated() throws Exception {
        setOtpRequired(false);
        post("/api/auth/mobile/login", "{\"mobile\":\"\",\"email\":\"x@example.com\",\"fullName\":\"X Y\"}", null)
                .andExpect(status().isBadRequest());
        post("/api/auth/mobile/login", "{\"mobile\":\"12345\",\"email\":\"x@example.com\",\"fullName\":\"X Y\"}", null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_MOBILE"));
        post("/api/auth/mobile/login", "{\"mobile\":\"5123456789\",\"email\":\"x@example.com\",\"fullName\":\"X Y\"}", null)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_MOBILE"));
    }

    @Test
    void whenOtpIsSwitchedOnMobileOnlySignInIsRefusedAndOtpWorks() throws Exception {
        setOtpRequired(true);
        try {
            String m = newMobile();
            post("/api/auth/mobile/login", "{\"mobile\":\"%s\",\"email\":\"b%s@example.com\",\"fullName\":\"B K\"}".formatted(m, m), null)
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.code").value("OTP_REQUIRED"));

            var otp = post("/api/auth/otp/request", "{\"mobile\":\"%s\"}".formatted(m), null)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.registered").value(false));
            String code = read(otp, "$.devCode");

            post("/api/auth/otp/verify", "{\"mobile\":\"%s\",\"code\":\"000000\"}".formatted(m), null)
                    .andExpect(status().isBadRequest());
            post("/api/auth/otp/verify", "{\"mobile\":\"%s\",\"code\":\"%s\",\"fullName\":\"B K\",\"email\":\"b%s@example.com\",\"acceptTerms\":true}".formatted(m, code, m), null)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.token", notNullValue()));
        } finally {
            setOtpRequired(false);
        }
    }

    @Test
    void adminApiIsClosedToVisitorsAndCustomers() throws Exception {
        get("/api/admin/dashboard", null).andExpect(status().isUnauthorized());
        get("/api/admin/dashboard", newCustomerToken()).andExpect(status().isForbidden());
        get("/api/admin/dashboard", adminToken()).andExpect(status().isOk());
    }

    @Test
    void adminLoginRejectsWrongPassword() throws Exception {
        post("/api/auth/admin/login", "{\"email\":\"%s\",\"password\":\"wrong-password\"}".formatted(adminEmail), null)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
    }

    @Test
    void adminCanChangeTheirPassword() throws Exception {
        String token = adminToken();
        String next = "NewSecret2026x";
        put("/api/admin/account/password", "{\"currentPassword\":\"nope\",\"newPassword\":\"%s\"}".formatted(next), token)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("WRONG_PASSWORD"));
        put("/api/admin/account/password", "{\"currentPassword\":\"%s\",\"newPassword\":\"short1\"}".formatted(adminPassword), token)
                .andExpect(status().isBadRequest());
        put("/api/admin/account/password", "{\"currentPassword\":\"%s\",\"newPassword\":\"%s\"}".formatted(adminPassword, next), token)
                .andExpect(status().isOk());
        try {
            post("/api/auth/admin/login", "{\"email\":\"%s\",\"password\":\"%s\"}".formatted(adminEmail, next), null)
                    .andExpect(status().isOk());
        } finally {
            // put the original back directly (the seed password may predate the strength rule)
            var admin = users.findByEmailIgnoreCase(adminEmail).orElseThrow();
            admin.setPasswordHash(encoder.encode(adminPassword));
            users.save(admin);
        }
    }
}
