/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.testcontainers.postgresql.PostgreSQLContainer;

import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Base class for API tests. Runs the whole application against a throwaway PostgreSQL in Docker
 * (Testcontainers), so tests never touch real data.
 */
@SpringBootTest
@Import(IntegrationTest.Containers.class)
@TestPropertySource(properties = {
        "app.seed.demo-data=false",
        "app.otp.dev-mode=true",
        "app.otp.provider=console",
        "app.storage.dir=target/test-uploads",
        // never send real email from tests, even if a local .env has SMTP settings
        "spring.mail.host=",
        "spring.mail.username=",
        "spring.mail.password=",
})
public abstract class IntegrationTest {

    @TestConfiguration(proxyBeanMethods = false)
    static class Containers {
        @Bean
        @ServiceConnection
        PostgreSQLContainer postgres() {
            return new PostgreSQLContainer("postgres:16-alpine");
        }
    }

    private static final AtomicInteger MOBILE = new AtomicInteger(10_000);

    @Autowired
    protected WebApplicationContext context;

    @Value("${app.admin.email}")
    protected String adminEmail;

    @Value("${app.admin.password}")
    protected String adminPassword;

    protected MockMvc mvc;

    @BeforeEach
    void setUpMvc() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    /** A fresh, valid Indian mobile number for each call, so rate limits and duplicates never collide. */
    protected static String newMobile() {
        return "98" + String.format("%08d", MOBILE.incrementAndGet());
    }

    protected ResultActions post(String url, String json, String token) throws Exception {
        var req = org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post(url)
                .contentType(MediaType.APPLICATION_JSON).content(json);
        if (token != null) req.header("Authorization", "Bearer " + token);
        return mvc.perform(req);
    }

    protected ResultActions put(String url, String json, String token) throws Exception {
        var req = org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put(url)
                .contentType(MediaType.APPLICATION_JSON).content(json);
        if (token != null) req.header("Authorization", "Bearer " + token);
        return mvc.perform(req);
    }

    protected ResultActions get(String url, String token) throws Exception {
        var req = org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get(url);
        if (token != null) req.header("Authorization", "Bearer " + token);
        return mvc.perform(req);
    }

    protected static String read(ResultActions r, String path) throws Exception {
        Object v = JsonPath.read(r.andReturn().getResponse().getContentAsString(), path);
        return v == null ? null : String.valueOf(v);
    }

    private static String cachedAdminToken;

    /** Signs the admin in once per test run (admin login is rate limited, as in production). */
    protected String adminToken() throws Exception {
        if (cachedAdminToken != null) return cachedAdminToken;
        var r = post("/api/auth/admin/login",
                "{\"email\":\"%s\",\"password\":\"%s\"}".formatted(adminEmail, adminPassword), null)
                .andExpect(status().isOk());
        cachedAdminToken = read(r, "$.token");
        return cachedAdminToken;
    }

    protected void setOtpRequired(boolean required) throws Exception {
        put("/api/admin/settings", "{\"otp_required\":\"" + required + "\"}", adminToken()).andExpect(status().isOk());
    }

    /** Registers a customer through mobile + email sign-in and returns their token. */
    protected String newCustomerToken() throws Exception {
        String m = newMobile();
        var r = post("/api/auth/mobile/login",
                "{\"mobile\":\"%s\",\"email\":\"c%s@example.com\",\"fullName\":\"Test Customer\",\"acceptTerms\":true}".formatted(m, m), null)
                .andExpect(status().isOk());
        return read(r, "$.token");
    }

    /** JSON for a residential sale apartment with the given status and number of photos. */
    protected static String apartment(String status, int photos) {
        String images = IntStream.range(0, photos)
                .mapToObj(i -> "{\"url\":\"https://images.unsplash.com/photo-%d?w=800\",\"cover\":%s}".formatted(1000 + i, i == 0))
                .collect(Collectors.joining(",", "[", "]"));
        return """
                {"division":"SALES","category":"RESIDENTIAL","propertyType":"APARTMENT","status":"%s",
                 "title":"Test Residency 3 BHK","description":"A bright east-facing apartment close to schools and the metro station.",
                 "price":12500000,"area":1650,"areaUnit":"SQFT","bedrooms":3,"bathrooms":3,
                 "locality":"Kondapur","city":"Hyderabad","availability":"AVAILABLE",
                 "images":%s,"amenities":["Lift"],"highlights":[]}
                """.formatted(status, images);
    }
}
