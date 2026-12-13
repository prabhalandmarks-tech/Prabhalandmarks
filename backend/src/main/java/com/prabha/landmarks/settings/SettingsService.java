/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.settings;

import com.prabha.landmarks.common.ApiException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class SettingsService {


    public static final String NOTIFICATION_EMAIL = "notification_email";
    public static final String CONTACT_PHONE = "contact_phone";
    public static final String WHATSAPP_NUMBER = "whatsapp_number";
    public static final String CONTACT_EMAIL = "contact_email";
    public static final String OFFICE_ADDRESS = "office_address";
    public static final String OFFICE_HOURS = "office_hours";
    public static final String CUSTOMER_CONFIRMATION = "customer_confirmation_email";
    public static final String INSTAGRAM_URL = "instagram_url";
    public static final String FACEBOOK_URL = "facebook_url";
    public static final String YOUTUBE_URL = "youtube_url";
    public static final String ANNOUNCEMENT_TEXT = "announcement_text";
    public static final String ANNOUNCEMENT_LINK = "announcement_link";
    public static final String RERA_NUMBER = "rera_number";
    public static final String OTP_REQUIRED = "otp_required";

    private static final List<String> URL_KEYS = List.of(INSTAGRAM_URL, FACEBOOK_URL, YOUTUBE_URL);

    /** Keys an admin may edit; anything else is rejected. */
    public static final List<String> EDITABLE = List.of(NOTIFICATION_EMAIL, CONTACT_PHONE, WHATSAPP_NUMBER,
            CONTACT_EMAIL, OFFICE_ADDRESS, OFFICE_HOURS, CUSTOMER_CONFIRMATION, RERA_NUMBER,
            INSTAGRAM_URL, FACEBOOK_URL, YOUTUBE_URL, ANNOUNCEMENT_TEXT, ANNOUNCEMENT_LINK, OTP_REQUIRED);

    /** Keys safe to show on the public website. */
    public static final List<String> PUBLIC = List.of(CONTACT_PHONE, WHATSAPP_NUMBER, CONTACT_EMAIL,
            OFFICE_ADDRESS, OFFICE_HOURS, RERA_NUMBER, INSTAGRAM_URL, FACEBOOK_URL, YOUTUBE_URL,
            ANNOUNCEMENT_TEXT, ANNOUNCEMENT_LINK, OTP_REQUIRED);

    private final AppSettingRepository repo;
    private final Map<String, String> cache = new ConcurrentHashMap<>();

    private final com.prabha.landmarks.common.PublicCache publicCache;

    public SettingsService(AppSettingRepository repo, com.prabha.landmarks.common.PublicCache publicCache) {
        this.repo = repo;
        this.publicCache = publicCache;
    }

    public String get(String key, String fallback) {
        String v = cache.computeIfAbsent(key, k -> repo.findById(k).map(AppSetting::getValue).orElse(""));
        return v == null || v.isBlank() ? fallback : v;
    }

    public Map<String, String> getAll(List<String> keys) {
        Map<String, String> out = new LinkedHashMap<>();
        keys.forEach(k -> out.put(k, get(k, "")));
        return out;
    }

    @Transactional
    public Map<String, String> update(Map<String, String> values) {
        publicCache.invalidate(); // contact details, announcement etc. are part of the cached home data
        values.forEach((k, v) -> {
            if (!EDITABLE.contains(k)) throw ApiException.badRequest("UNKNOWN_SETTING", "Unknown setting: " + k);
            if (NOTIFICATION_EMAIL.equals(k) && v != null && !v.isBlank()
                    && !v.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
                throw ApiException.badRequest("INVALID_EMAIL", "Notification email is not valid");
            }
            if (URL_KEYS.contains(k) && v != null && !v.isBlank() && !v.trim().matches("^https://\\S+$")) {
                throw ApiException.badRequest("INVALID_URL", "Social links must start with https://");
            }
            if (ANNOUNCEMENT_LINK.equals(k) && v != null && !v.isBlank() && !v.trim().matches("^(https://|/)\\S*$")) {
                throw ApiException.badRequest("INVALID_URL", "Announcement link must start with https:// or /");
            }
            if (OTP_REQUIRED.equals(k) && !"true".equals(v) && !"false".equals(v)) {
                throw ApiException.badRequest("INVALID_VALUE", "otp_required must be true or false");
            }
            if (v != null && v.length() > 500) throw ApiException.badRequest("TOO_LONG", "Value is too long: " + k);
            put(k, v == null ? "" : v.trim());
        });
        return getAll(EDITABLE);
    }

    @Transactional
    public void putIfAbsent(String key, String value) {
        if (!repo.existsById(key)) put(key, value);
    }

    private void put(String key, String value) {
        AppSetting s = repo.findById(key).orElseGet(() -> {
            AppSetting n = new AppSetting();
            n.setKey(key);
            return n;
        });
        s.setValue(value);
        repo.save(s);
        cache.put(key, value);
    }
}
