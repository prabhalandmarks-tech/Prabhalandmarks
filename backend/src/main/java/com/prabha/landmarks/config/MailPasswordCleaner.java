/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.config;

import org.springframework.beans.factory.config.BeanPostProcessor;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.stereotype.Component;

/**
 * Gmail shows App Passwords as "abcd efgh ijkl mnop"; people paste them with the spaces.
 * Strip whitespace so both forms work.
 */
@Component
class MailPasswordCleaner implements BeanPostProcessor {
    @Override
    public Object postProcessAfterInitialization(Object bean, String name) {
        if (bean instanceof JavaMailSenderImpl m && m.getPassword() != null) {
            m.setPassword(m.getPassword().replaceAll("\\s", ""));
        }
        return bean;
    }
}
