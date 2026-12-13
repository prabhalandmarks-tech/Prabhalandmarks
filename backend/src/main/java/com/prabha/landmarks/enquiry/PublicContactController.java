/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.enquiry;

import com.prabha.landmarks.common.RateLimiter;
import com.prabha.landmarks.common.RequestUtils;
import com.prabha.landmarks.enquiry.EnquiryDtos.ContactRequest;
import com.prabha.landmarks.enquiry.EnquiryDtos.EnquiryResult;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

@RestController
@RequestMapping("/api/public")
public class PublicContactController {

    private final EnquiryService enquiries;
    private final RateLimiter rateLimiter;

    public PublicContactController(EnquiryService enquiries, RateLimiter rateLimiter) {
        this.enquiries = enquiries;
        this.rateLimiter = rateLimiter;
    }

    @PostMapping("/contact")
    public EnquiryResult contact(@Valid @RequestBody ContactRequest req, HttpServletRequest http) {
        rateLimiter.check("contact:" + RequestUtils.clientIp(http), 5, Duration.ofHours(1));
        return enquiries.createGeneral(req);
    }
}
