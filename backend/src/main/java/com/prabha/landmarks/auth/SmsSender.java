/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.auth;

import com.prabha.landmarks.common.ApiException;
import com.prabha.landmarks.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/** Delivers OTP codes. Pick the implementation with app.otp.provider. */
public interface SmsSender {

    void sendOtp(String mobile, String code);

    /** Development sender: writes the OTP to the server log. Never use in production. */
    @Component
    @ConditionalOnProperty(name = "app.otp.provider", havingValue = "console", matchIfMissing = true)
    class ConsoleSmsSender implements SmsSender {
        private static final Logger log = LoggerFactory.getLogger(ConsoleSmsSender.class);

        @Override
        public void sendOtp(String mobile, String code) {
            log.warn("[DEV OTP] mobile=******{} code={} (console provider - configure OTP_PROVIDER=msg91 for production)",
                    mobile.substring(Math.max(0, mobile.length() - 4)), code);
        }
    }

    /** MSG91 OTP API (India). Needs MSG91_AUTH_KEY and a DLT-approved MSG91_TEMPLATE_ID. */
    @Component
    @ConditionalOnProperty(name = "app.otp.provider", havingValue = "msg91")
    class Msg91SmsSender implements SmsSender {
        private static final Logger log = LoggerFactory.getLogger(Msg91SmsSender.class);
        private final AppProperties props;
        private final RestClient client = RestClient.builder().baseUrl("https://control.msg91.com").build();

        Msg91SmsSender(AppProperties props) {
            this.props = props;
            if (props.otp().msg91() == null || props.otp().msg91().authKey() == null || props.otp().msg91().authKey().isBlank()) {
                throw new IllegalStateException("OTP_PROVIDER=msg91 requires MSG91_AUTH_KEY and MSG91_TEMPLATE_ID");
            }
        }

        @Override
        public void sendOtp(String mobile, String code) {
            try {
                client.post()
                        .uri(u -> u.path("/api/v5/otp")
                                .queryParam("template_id", props.otp().msg91().templateId())
                                .queryParam("mobile", "91" + mobile)
                                .queryParam("otp", code)
                                .build())
                        .header("authkey", props.otp().msg91().authKey())
                        .retrieve()
                        .toBodilessEntity();
            } catch (Exception e) {
                log.error("MSG91 OTP delivery failed: {}", e.getMessage());
                throw new ApiException(HttpStatus.BAD_GATEWAY, "OTP_DELIVERY_FAILED",
                        "We could not send the OTP right now. Please try again.");
            }
        }
    }
}
