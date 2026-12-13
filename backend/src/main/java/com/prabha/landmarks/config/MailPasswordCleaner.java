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
