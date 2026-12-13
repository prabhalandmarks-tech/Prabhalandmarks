/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.notification;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class BrevoSenderTest {

    @Test
    void escapesJsonAndIsOffWithoutKey() {
        assertThat(BrevoSender.json("He said \"hi\"\n<b>\\</b>\u0001"))
                .isEqualTo("\"He said \\\"hi\\\"\\n<b>\\\\</b>\\u0001\"");
        assertThat(new BrevoSender("", "https://x.test").enabled()).isFalse();
        assertThat(new BrevoSender("  key  ", "https://x.test/").enabled()).isTrue();
    }
}
