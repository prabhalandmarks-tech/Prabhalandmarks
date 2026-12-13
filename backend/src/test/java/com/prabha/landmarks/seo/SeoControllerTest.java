/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.seo;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;

class SeoControllerTest {

    @Test
    void formatsIndianPrices() {
        assertEquals("₹4.25 Cr", SeoController.rupees(new BigDecimal("42500000")));
        assertEquals("₹1 Cr", SeoController.rupees(new BigDecimal("10000000")));
        assertEquals("₹92 L", SeoController.rupees(new BigDecimal("9200000")));
        assertEquals("₹1.85 L", SeoController.rupees(new BigDecimal("185000")));
        assertEquals("₹65,000", SeoController.rupees(new BigDecimal("65000")));
        assertEquals("Price on request", SeoController.rupees(null));
    }
}
