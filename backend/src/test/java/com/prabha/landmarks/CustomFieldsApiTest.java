/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks;

import org.junit.jupiter.api.Test;

import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Admin-defined extra fields per property type, from definition to the public property page. */
class CustomFieldsApiTest extends IntegrationTest {

    private static final String TYPE = """
            {"division":"RENTALS","category":"RESIDENTIAL","code":"%s","label":"%s","hasRooms":true,
             "isLand":false,"isOffice":false,"active":true,"sortOrder":90,"fields":%s}
            """;

    private static final String FIELDS = """
            [{"label":"Pets allowed","type":"YES_NO","required":true},
             {"label":"Water supply","type":"SELECT","options":["24 hours","Borewell"]},
             {"label":"Notice period","type":"NUMBER","unit":"months"}]
            """;

    private String rental(String code, String status, String customValues) {
        return apartment(status, 6)
                .replace("\"division\":\"SALES\"", "\"division\":\"RENTALS\"")
                .replace("\"propertyType\":\"APARTMENT\"", "\"propertyType\":\"" + code + "\"")
                .replace("\"highlights\":[]", "\"highlights\":[],\"customValues\":" + customValues);
    }

    @Test
    void adminDefinesFieldsListingFillsThemAndVisitorsSeeThem() throws Exception {
        String admin = adminToken();
        var type = post("/api/admin/property-types", TYPE.formatted("STUDIO_CF", "Studios", FIELDS), admin)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fields.length()").value(3))
                .andExpect(jsonPath("$.fields[0].key").value("pets_allowed"))
                .andExpect(jsonPath("$.fields[1].options[1]").value("Borewell"));

        // a required field must be filled before publishing
        post("/api/admin/properties", rental("STUDIO_CF", "PUBLISHED", "{}"), admin)
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("pets allowed")));

        // values are checked against the kind of field
        post("/api/admin/properties", rental("STUDIO_CF", "DRAFT", "{\"water_supply\":\"Tanker\"}"), admin)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_FIELD"));
        post("/api/admin/properties", rental("STUDIO_CF", "DRAFT", "{\"notice_period\":\"two\"}"), admin)
                .andExpect(status().isBadRequest());

        var created = post("/api/admin/properties",
                rental("STUDIO_CF", "PUBLISHED", "{\"pets_allowed\":\"yes\",\"water_supply\":\"24 HOURS\",\"notice_period\":\"2.0\",\"unknown\":\"x\"}"), admin)
                .andExpect(status().is2xxSuccessful())
                .andExpect(jsonPath("$.customValues.pets_allowed").value("true"))
                .andExpect(jsonPath("$.customValues.water_supply").value("24 hours"))
                .andExpect(jsonPath("$.customValues.notice_period").value("2"))
                .andExpect(jsonPath("$.customValues.unknown").doesNotExist());

        get("/api/public/properties/" + read(created, "$.code"), null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.customFields[*].label", hasItem("Water supply")))
                .andExpect(jsonPath("$.customFields[2].unit").value("months"));

        // renaming keeps the key, so saved values still match; changing the kind is refused
        String id = read(type, "$.id");
        put("/api/admin/property-types/" + id, TYPE.formatted("STUDIO_CF", "Studios",
                "[{\"key\":\"pets_allowed\",\"label\":\"Pets welcome\",\"type\":\"YES_NO\"}]"), admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fields.length()").value(1))
                .andExpect(jsonPath("$.fields[0].key").value("pets_allowed"))
                .andExpect(jsonPath("$.fields[0].label").value("Pets welcome"));
        put("/api/admin/property-types/" + id, TYPE.formatted("STUDIO_CF", "Studios",
                "[{\"key\":\"pets_allowed\",\"label\":\"Pets welcome\",\"type\":\"TEXT\"}]"), admin)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("FIELD_TYPE_LOCKED"));
    }

    @Test
    void choiceFieldsNeedTwoChoicesAndNamesMustBeUnique() throws Exception {
        String admin = adminToken();
        post("/api/admin/property-types", TYPE.formatted("PG_CF1", "PG one",
                "[{\"label\":\"Meals\",\"type\":\"SELECT\",\"options\":[\"Veg\"]}]"), admin)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("FIELD_OPTIONS"));
        post("/api/admin/property-types", TYPE.formatted("PG_CF2", "PG two",
                "[{\"label\":\"Meals\",\"type\":\"TEXT\"},{\"label\":\"meals\",\"type\":\"TEXT\"}]"), admin)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("DUPLICATE_FIELD"));
    }

    @Test
    void visitorsCanFilterByExtraFields() throws Exception {
        String admin = adminToken();
        post("/api/admin/property-types", TYPE.formatted("FILTER_CF", "Filter homes",
                "[{\"label\":\"Pets allowed\",\"type\":\"YES_NO\",\"filterable\":true}," +
                " {\"label\":\"Water supply\",\"type\":\"SELECT\",\"options\":[\"24 hours\",\"Borewell\"],\"filterable\":true}," +
                " {\"label\":\"Nearest school\",\"type\":\"TEXT\",\"filterable\":true}]"), admin)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fields[0].filterable").value(true))
                // free text can't be a filter
                .andExpect(jsonPath("$.fields[2].filterable").value(false));

        String petsAndTap = read(post("/api/admin/properties",
                rental("FILTER_CF", "PUBLISHED", "{\"pets_allowed\":\"true\",\"water_supply\":\"24 hours\"}"), admin), "$.code");
        String petsAndWell = read(post("/api/admin/properties",
                rental("FILTER_CF", "PUBLISHED", "{\"pets_allowed\":\"true\",\"water_supply\":\"Borewell\"}"), admin), "$.code");
        String noPets = read(post("/api/admin/properties",
                rental("FILTER_CF", "PUBLISHED", "{\"pets_allowed\":\"false\"}"), admin), "$.code");

        String base = "/api/public/properties?division=RENTALS&types=FILTER_CF&size=48";
        get(base + "&cf=pets_allowed:true", null)
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[*].code", hasItem(petsAndTap)))
                .andExpect(jsonPath("$.content[*].code", hasItem(petsAndWell)));
        get(base + "&cf=pets_allowed:true&cf=water_supply:24 HOURS", null)
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].code").value(petsAndTap));
        get(base + "&cf=pets_allowed:false", null)
                .andExpect(jsonPath("$.content[0].code").value(noPets));
        // malformed filters are ignored, not errors
        get(base + "&cf=DROP TABLE&cf=:x", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(3));
    }

    @Test
    void rentalFlatsComeWithStarterFields() throws Exception {
        get("/api/admin/property-types", adminToken())
                .andExpect(jsonPath("$[?(@.division=='RENTALS' && @.code=='FLAT')].fields[*].key", hasItem("pets_allowed")));
    }
}
