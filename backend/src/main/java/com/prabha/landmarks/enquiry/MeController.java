/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.enquiry;

import com.prabha.landmarks.auth.JwtService;
import com.prabha.landmarks.common.ApiException;
import com.prabha.landmarks.enquiry.EnquiryDtos.CreateEnquiry;
import com.prabha.landmarks.enquiry.EnquiryDtos.EnquiryResult;
import com.prabha.landmarks.enquiry.EnquiryDtos.MyEnquiryDto;
import com.prabha.landmarks.property.PropertyDtos.PropertyCard;
import com.prabha.landmarks.user.User;
import com.prabha.landmarks.user.UserDto;
import com.prabha.landmarks.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Endpoints for the signed-in customer. */
@RestController
@RequestMapping("/api/me")
public class MeController {

    public record UpdateProfile(@NotBlank @Size(min = 2, max = 120) String fullName,
                                @NotBlank @Email @Size(max = 160) String email) {}

    private final UserRepository users;
    private final EnquiryService enquiries;

    public MeController(UserRepository users, EnquiryService enquiries) {
        this.users = users;
        this.enquiries = enquiries;
    }

    @GetMapping
    public UserDto me(@AuthenticationPrincipal Jwt jwt) {
        return UserDto.of(load(jwt));
    }

    @PutMapping
    @Transactional
    public UserDto update(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody UpdateProfile req) {
        User u = load(jwt);
        String email = req.email().trim().toLowerCase();
        users.findByEmailIgnoreCase(email).filter(o -> !o.getId().equals(u.getId())).ifPresent(o -> {
            throw new ApiException(HttpStatus.CONFLICT, "EMAIL_IN_USE", "This email is already used by another account");
        });
        u.setFullName(req.fullName().trim());
        u.setEmail(email);
        return UserDto.of(u);
    }

    @GetMapping("/enquiries")
    public List<MyEnquiryDto> myEnquiries(@AuthenticationPrincipal Jwt jwt) {
        return enquiries.mine(JwtService.userId(jwt));
    }

    @PostMapping("/enquiries")
    public EnquiryResult enquire(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody CreateEnquiry req) {
        return enquiries.createForUser(JwtService.userId(jwt), req);
    }

    @GetMapping("/saved")
    public List<PropertyCard> saved(@AuthenticationPrincipal Jwt jwt) {
        return enquiries.savedCards(JwtService.userId(jwt));
    }

    @GetMapping("/saved/ids")
    public List<Long> savedIds(@AuthenticationPrincipal Jwt jwt) {
        return enquiries.savedIds(JwtService.userId(jwt));
    }

    @PutMapping("/saved/{propertyId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void save(@AuthenticationPrincipal Jwt jwt, @PathVariable Long propertyId) {
        enquiries.save(JwtService.userId(jwt), propertyId);
    }

    @DeleteMapping("/saved/{propertyId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unsave(@AuthenticationPrincipal Jwt jwt, @PathVariable Long propertyId) {
        enquiries.unsave(JwtService.userId(jwt), propertyId);
    }

    private User load(Jwt jwt) {
        return users.findById(JwtService.userId(jwt))
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Please sign in again"));
    }
}
