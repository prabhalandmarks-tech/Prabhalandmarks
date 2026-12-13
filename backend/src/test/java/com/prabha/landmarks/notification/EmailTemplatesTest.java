/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.notification;

import com.prabha.landmarks.enquiry.Enquiry;
import com.prabha.landmarks.property.Enums;
import com.prabha.landmarks.property.Property;
import com.prabha.landmarks.property.PropertyImage;
import com.prabha.landmarks.user.User;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

/** Renders every email with sample data; previews are written to target/email-preview for a visual check. */
class EmailTemplatesTest {

    private final EmailTemplates t = new EmailTemplates(new EmailTemplates.Brand(
            "https://prabhalandmarks.com", "+91 98765 43210", "919876543210", "prabhalandmarks@gmail.com",
            "Plot 12, Kokapet, Hyderabad, Telangana 500075", "Mon-Sat, 9:30 AM - 7:00 PM", "P02400001234"));

    @Test
    void welcomeAdaptsToWhatTheCustomerWants() throws Exception {
        User buyer = user("BUY", true);
        var buy = t.welcome(buyer);
        assertThat(buy.subject()).isEqualTo("Welcome to Prabha Landmarks, Asha");
        assertThat(buy.html()).contains("let's find your new home", "/sales", "Browse properties for sale",
                "+91 98765 43210", "on WhatsApp at +91 90000 00555", "cid:logo");

        assertThat(t.welcome(user("RENT", false)).html()).contains("/rentals", "next rental").doesNotContain("on WhatsApp at");
        assertThat(t.welcome(user("SELL", false)).html()).contains("sell your property", "Tell us about your property");
        assertThat(t.welcome(user("LET_OUT", false)).html()).contains("rent out your property");
        assertThat(t.welcome(user(null, false)).html()).contains("Properties for sale", "Properties for rent");
        save("1-welcome-buy", buy);
        save("1b-welcome-no-interest", t.welcome(user(null, false)));
    }

    @Test
    void officeAlertHasOneTapActions() throws Exception {
        var alert = t.newCustomer(user("RENT", true));
        assertThat(alert.subject()).isEqualTo("New customer: Asha Rao - wants to rent");
        assertThat(alert.html()).contains("tel:+919000000555", "https://wa.me/919000000555?text=", "mailto:asha@example.com",
                "opted in");
        save("2-office-new-customer", alert);
    }

    @Test
    void enquiryEmailsShowThePropertyCard() throws Exception {
        Enquiry e = enquiry(property(), "Is the rent negotiable? <script>alert(1)</script>");
        var customer = t.enquiryCustomer(e);
        assertThat(customer.subject()).isEqualTo("Your enquiry for PLR1013 - Cozy 2 BHK Flat near Metro");
        assertThat(customer.html()).contains("For rent", "₹35,000 / month", "Deposit ₹1 L", "2 BHK", "1,150 sq ft",
                "https://prabhalandmarks.com/property/PLR1013", "What happens next", "Mon-Sat");

        var office = t.enquiryOffice(e, "Apartments");
        assertThat(office.html()).contains("Is the rent negotiable?", "&lt;script&gt;", "Apartments")
                .doesNotContain("<script>");
        save("3-customer-enquiry", customer);
        save("4-office-enquiry", office);
        save("5-customer-general-message", t.enquiryCustomer(enquiry(null, "Looking for a 3 BHK villa in Kokapet.")));
    }

    @Test
    void plainTextIsReadable() {
        String text = EmailTemplates.plainText(t.welcome(user("BUY", false)).html());
        assertThat(text).contains("Welcome, Asha", "Browse properties for sale (https://prabhalandmarks.com/sales)")
                .doesNotContain("<", "&nbsp;", "@media");
    }

    /* ---------------------------------------------------------------- sample data */

    private static User user(String interest, boolean whatsapp) {
        User u = new User();
        u.setId(7L);
        u.setFullName("Asha Rao");
        u.setMobile("9000000555");
        u.setEmail("asha@example.com");
        u.setInterest(interest);
        u.setWhatsappOptIn(whatsapp);
        u.setCreatedAt(Instant.parse("2026-12-13T06:30:00Z"));
        return u;
    }

    private static Property property() {
        Property p = new Property();
        p.setCode("PLR1013");
        p.setTitle("Cozy 2 BHK Flat near Metro");
        p.setDivision(Enums.Division.RENTALS);
        p.setCategory(Enums.Category.RESIDENTIAL);
        p.setLocality("Madhapur");
        p.setCity("Hyderabad");
        p.setPrice(new BigDecimal("35000"));
        p.setSecurityDeposit(new BigDecimal("100000"));
        p.setPriceNegotiable(true);
        p.setBedrooms(2);
        p.setBathrooms(2);
        p.setArea(new BigDecimal("1150"));
        p.setAreaUnit(Enums.AreaUnit.SQFT);
        p.setFurnishing(Enums.Furnishing.SEMI_FURNISHED);
        PropertyImage img = new PropertyImage();
        img.setUrl("https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800&q=80");
        img.setCover(true);
        img.setProperty(p);
        p.getImages().add(img);
        return p;
    }

    private static Enquiry enquiry(Property p, String message) {
        Enquiry e = new Enquiry();
        e.setId(5L);
        e.setName("Asha Rao");
        e.setMobile("9000000555");
        e.setEmail("asha@example.com");
        e.setMessage(message);
        e.setProperty(p);
        e.setCreatedAt(Instant.parse("2026-12-13T06:35:00Z"));
        return e;
    }

    /** Writes a browser-viewable copy, with the inline logo pointed at the file on disk. */
    private static void save(String name, EmailTemplates.Email mail) throws Exception {
        Path dir = Path.of("target", "email-preview");
        Files.createDirectories(dir);
        String logo = "data:image/png;base64," + java.util.Base64.getEncoder()
                .encodeToString(Files.readAllBytes(Path.of("src/main/resources/mail/logo.png")));
        Files.writeString(dir.resolve(name + ".html"), mail.html().replace("cid:logo", logo));
    }
}
