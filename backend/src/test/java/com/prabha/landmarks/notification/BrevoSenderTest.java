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
