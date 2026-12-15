/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.notification;

import com.prabha.landmarks.enquiry.Enquiry;
import com.prabha.landmarks.property.Enums;
import com.prabha.landmarks.property.Property;
import com.prabha.landmarks.seo.SeoController;
import com.prabha.landmarks.user.User;
import org.springframework.web.util.HtmlUtils;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

/**
 * All customer and office emails. Built for every mail app:
 * table layout with inline styles (Outlook, Gmail, Yahoo), a fixed 600px frame for Outlook desktop,
 * a phone layout via media query, hidden preview text, bgcolor fallbacks, no background images,
 * light colour scheme pinned so dark-mode apps don't wash out the brand colours,
 * and a plain-text part generated from the same content.
 * Content adapts to what the customer filled in (interest, WhatsApp choice, the property enquired about).
 */
public final class EmailTemplates {

    public record Email(String subject, String html) {}

    /** Business details shown in emails; every field may be blank. */
    public record Brand(String site, String phone, String whatsapp, String email, String address,
                        String hours, String rera) {}

    private static final DateTimeFormatter IST = DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a 'IST'")
            .withZone(ZoneId.of("Asia/Kolkata"));

    private static final String NAVY = "#0f1f46";
    private static final String GOLD = "#c9a24b";
    private static final String INK = "#3b4560";
    private static final String MUTED = "#7a8195";
    private static final String LINE = "#ece6da";
    private static final String CREAM = "#f7f4ee";
    private static final String FONT = "'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";

    private final Brand b;

    public EmailTemplates(Brand brand) {
        this.b = brand;
    }

    /* ================================================================ customer: welcome */

    public Email welcome(User u) {
        String first = firstName(u.getFullName());
        String interest = u.getInterest() == null ? "" : u.getInterest();
        String heading;
        String intro;
        StringBuilder ctas = new StringBuilder();
        switch (interest) {
            case "BUY" -> {
                heading = "Welcome, " + esc(first) + " - let's find your new home";
                intro = "Browse verified homes, villas and plots for sale across Hyderabad. Save the ones you like and our advisors will help with site visits, pricing and paperwork.";
                ctas.append(button(b.site() + "/sales", "Browse properties for sale"));
            }
            case "RENT" -> {
                heading = "Welcome, " + esc(first) + " - let's find your next rental";
                intro = "Browse verified flats, houses and offices for rent with clear rent and deposit details. Save the ones you like and we'll arrange visits at a time that suits you.";
                ctas.append(button(b.site() + "/rentals", "Browse properties for rent"));
            }
            case "SELL", "LET_OUT" -> {
                boolean sell = interest.equals("SELL");
                heading = "Welcome, " + esc(first) + " - let's " + (sell ? "sell" : "rent out") + " your property";
                intro = (sell
                        ? "Our team markets your property to genuine buyers, handles enquiries and site visits, and supports you through to registration."
                        : "We find verified tenants, handle enquiries and visits, and help with the rental agreement.")
                        + " Share a few details and an advisor will call you to get started.";
                ctas.append(button(b.site() + "/contact", sell ? "Tell us about your property" : "List your property for rent"));
            }
            default -> {
                heading = "Welcome to Prabha Landmarks, " + esc(first) + "!";
                intro = "Your account is ready. Explore verified homes, plots and commercial spaces for sale and rent across Hyderabad.";
                ctas.append(twoButtons(b.site() + "/sales", "Properties for sale", b.site() + "/rentals", "Properties for rent"));
            }
        }

        StringBuilder body = new StringBuilder()
                .append(p(intro))
                .append(ctas)
                .append(spacer(24))
                .append(sectionTitle("Your account"))
                .append(checklist(List.of(
                        "Save properties to your shortlist",
                        "Send enquiries in one tap and track their status",
                        "Get a call back from a dedicated property advisor")))
                .append(spacer(16))
                .append(infoBox("Sign in any time with your mobile number <strong style=\"color:" + NAVY + "\">+91 "
                        + esc(fmtMobile(u.getMobile())) + "</strong> on " + link(b.site(), host(b.site())) + "."));
        if (u.isWhatsappOptIn()) {
            body.append(spacer(10)).append(infoBox("&#10003; You'll receive new matching properties on WhatsApp at +91 "
                    + esc(fmtMobile(u.getMobile())) + ". Just let us know if you'd like to stop."));
        }
        body.append(contactStrip("Questions? We're happy to help."))
                .append(signature());

        String preheader = switch (interest) {
            case "BUY" -> "Your account is ready. Start exploring homes for sale in Hyderabad.";
            case "RENT" -> "Your account is ready. Start exploring rentals in Hyderabad.";
            case "SELL" -> "Your account is ready. Let's get your property in front of buyers.";
            case "LET_OUT" -> "Your account is ready. Let's find you a verified tenant.";
            default -> "Your account is ready. Save properties and send enquiries in one tap.";
        };
        return new Email("Welcome to Prabha Landmarks, " + first,
                layout(preheader, heading, body.toString()));
    }

    /* ================================================================ marketing campaign */

    /** An offer or update from the admin, with a one-click unsubscribe link. */
    public Email marketing(User u, com.prabha.landmarks.marketing.MarketingPost post, String unsubscribeUrl) {
        String first = firstName(u.getFullName());
        StringBuilder body = new StringBuilder();
        String img = absoluteImage(post.getImageUrl());
        if (img != null) {
            body.append("<img src=\"").append(esc(img)).append("\" width=\"534\" alt=\"").append(esc(post.getTitle()))
                    .append("\" style=\"display:block;width:100%;max-width:534px;height:auto;border:0;border-radius:12px;margin:0 0 20px\">");
        }
        if (!blank(post.getTag())) body.append(badge(post.getTag())).append(spacer(10));
        body.append(p("Hi " + esc(first) + ","));
        for (String para : post.getBody().strip().split("\\R\\s*\\R")) {
            body.append(p(esc(para.strip()).replaceAll("\\R", "<br>")));
        }
        String ctaUrl = blank(post.getCtaUrl()) ? b.site() : (post.getCtaUrl().startsWith("/") ? b.site() + post.getCtaUrl() : post.getCtaUrl());
        body.append(spacer(6)).append(button(ctaUrl, blank(post.getCtaLabel()) ? "View on our website" : post.getCtaLabel()))
                .append(contactStrip("Interested? Talk to our advisors."))
                .append(signature())
                .append(spacer(18))
                .append("<div style=\"font-size:12px;color:" + MUTED + ";line-height:1.5\">Don't want offers and updates by email? "
                        + "<a href=\"" + esc(unsubscribeUrl) + "\" style=\"color:" + MUTED + ";text-decoration:underline\">Unsubscribe</a>. "
                        + "You'll still get replies to your own enquiries.</div>");
        String preheader = EmailTemplates.plainText(esc(post.getBody())).strip();
        if (preheader.length() > 110) preheader = preheader.substring(0, 107) + "...";
        return new Email(post.getTitle(), layout(preheader, esc(post.getTitle()), body.toString()));
    }

    /* ================================================================ owner plans */

    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("dd MMM yyyy").withZone(ZoneId.of("Asia/Kolkata"));

    /** Receipt when an owner's plan starts. */
    public Email planActivated(User u, com.prabha.landmarks.billing.Subscription s) {
        String until = s.getEndsAt() == null ? "" : DAY.format(s.getEndsAt());
        StringBuilder rows = new StringBuilder();
        row(rows, "Plan", esc(s.getPlanName()));
        row(rows, "Amount", s.getAmountPaise() > 0 ? "&#8377;" + String.format("%,d", s.getAmountPaise() / 100) : "Complimentary");
        row(rows, "Listings", s.getMaxListings() + " propert" + (s.getMaxListings() == 1 ? "y" : "ies"));
        row(rows, "Valid", (s.getStartsAt() == null ? "" : DAY.format(s.getStartsAt()) + " &ndash; ") + esc(until));
        if (s.getPaymentId() != null) row(rows, "Payment ID", esc(s.getPaymentId()));
        String body = p("Hi " + esc(firstName(u.getFullName())) + ",")
                + p("Thank you! Your <b>" + esc(s.getPlanName()) + "</b> plan is active. You can now list your properties on Prabha Landmarks.")
                + table(rows.toString()) + spacer(18)
                + steps(List.of("Open <b>My listings</b> and tap <b>Add property</b>.",
                        "Add details and photos; our photo editor makes them look their best.",
                        "Our team checks the listing and puts it live, usually within a few hours."))
                + spacer(14) + button(b.site() + "/account?tab=listings", "Add your property")
                + contactStrip("Need help with your listing? We're here.") + signature();
        return new Email("Your " + s.getPlanName() + " plan is active",
                layout("List up to " + s.getMaxListings() + " properties until " + until + ".", "Your plan is active", body));
    }

    /** Notice when an owner's plan has ended and the listings went offline. */
    public Email planExpired(User u, com.prabha.landmarks.billing.Subscription s) {
        String body = p("Hi " + esc(firstName(u.getFullName())) + ",")
                + p("Your <b>" + esc(s.getPlanName()) + "</b> plan has ended, so your listings are no longer shown on our website.")
                + infoBox("Renew any time: your listings and photos are saved and go back online as soon as you renew.")
                + spacer(16) + button(b.site() + "/pricing", "Renew my plan")
                + contactStrip("Questions about plans? Call us.") + signature();
        return new Email("Your " + s.getPlanName() + " plan has ended", layout("Renew to put your listings back online.", "Your plan has ended", body));
    }

    /* ================================================================ office: new customer */

    public Email newCustomer(User u) {
        String interest = u.getInterest() == null ? null : interestLabel(u.getInterest());
        StringBuilder rows = new StringBuilder();
        row(rows, "Name", esc(u.getFullName()));
        row(rows, "Mobile", telLink(u.getMobile()));
        row(rows, "Email", mailLink(u.getEmail()));
        row(rows, "Looking to", interest == null ? "<span style=\"color:" + MUTED + "\">Not specified</span>" : badge(interest));
        row(rows, "WhatsApp updates", u.isWhatsappOptIn() ? "Yes - opted in" : "No");
        row(rows, "Registered", esc(IST.format(u.getCreatedAt() == null ? Instant.now() : u.getCreatedAt())));

        String body = p("A new customer has created an account" + (interest == null ? "." : " and wants to <strong>" + esc(interest.toLowerCase()) + "</strong>.")
                        + " A quick call within the hour makes a big difference.")
                + table(rows.toString())
                + actions(u.getMobile(), u.getEmail(), "Hello " + firstName(u.getFullName()) + ", this is Prabha Landmarks. Thank you for registering with us.")
                + spacer(8)
                + button(b.site() + "/admin/users", "Open customers in admin");
        String subject = "New customer: " + u.getFullName() + (interest == null ? "" : " - wants to " + interest.toLowerCase());
        return new Email(subject, layout("New registration: " + u.getFullName() + ", +91 " + fmtMobile(u.getMobile()),
                "New customer registered", body));
    }

    /* ================================================================ customer: enquiry received */

    public Email enquiryCustomer(Enquiry e) {
        Property pr = e.getProperty();
        String first = firstName(e.getName());
        StringBuilder body = new StringBuilder();
        if (pr != null) {
            body.append(p("Thank you for your interest in this property. We've passed your enquiry to our team."))
                    .append(propertyCard(pr))
                    .append(spacer(8))
                    .append(button(b.site() + "/property/" + pr.getCode(), "View property"));
        } else {
            body.append(p("Thank you for contacting Prabha Landmarks. We've received your message and passed it to our team."));
            if (e.getMessage() != null && !e.getMessage().isBlank()) body.append(quote(e.getMessage()));
        }
        body.append(spacer(24))
                .append(sectionTitle("What happens next"))
                .append(steps(List.of(
                        "A property advisor calls you on <strong style=\"color:" + NAVY + "\">+91 " + esc(fmtMobile(e.getMobile())) + "</strong>"
                                + (blank(b.hours()) ? " shortly." : " during office hours (" + esc(b.hours()) + ")."),
                        pr == null ? "We answer your questions and share matching options."
                                : "We answer your questions and share full details, documents and pricing.",
                        pr == null ? "We arrange site visits for the properties you like."
                                : "We arrange a site visit at a time that suits you.")))
                .append(contactStrip("Can't wait? Reach us directly."))
                .append(signature());
        String subject = pr == null ? "We received your message - Prabha Landmarks"
                : "Your enquiry for " + pr.getCode() + " - " + pr.getTitle();
        return new Email(subject, layout(
                pr == null ? "Thanks " + first + ", an advisor will be in touch shortly."
                        : "Thanks " + first + ", an advisor will call you about " + pr.getTitle() + ".",
                "Thank you, " + esc(first) + "!", body.toString()));
    }

    /* ================================================================ office: new enquiry */

    public Email enquiryOffice(Enquiry e, String propertyTypeLabel) {
        Property pr = e.getProperty();
        StringBuilder rows = new StringBuilder();
        row(rows, "Name", esc(e.getName()));
        row(rows, "Mobile", telLink(e.getMobile()));
        row(rows, "Email", mailLink(e.getEmail()));
        row(rows, "Received", esc(IST.format(e.getCreatedAt() == null ? Instant.now() : e.getCreatedAt())));

        StringBuilder body = new StringBuilder()
                .append(p(pr == null ? "A visitor sent a message from the website."
                        : "A customer is interested in <strong style=\"color:" + NAVY + "\">" + esc(pr.getCode()) + "</strong>. Please call back soon."));
        if (e.getMessage() != null && !e.getMessage().isBlank()) {
            body.append(sectionTitle("Message")).append(quote(e.getMessage())).append(spacer(16));
        }
        body.append(sectionTitle("Customer")).append(table(rows.toString()))
                .append(actions(e.getMobile(), e.getEmail(), "Hello " + firstName(e.getName()) + ", this is Prabha Landmarks"
                        + (pr == null ? " regarding your enquiry." : " regarding your enquiry for " + pr.getCode() + " - " + pr.getTitle() + ".")));
        if (pr != null) {
            body.append(spacer(20)).append(sectionTitle("Property"))
                    .append(propertyCard(pr, propertyTypeLabel));
        }
        body.append(spacer(8)).append(button(b.site() + "/admin/enquiries", "Open enquiries in admin"));

        String subject = pr == null ? "New website message from " + e.getName()
                : "New enquiry: " + pr.getCode() + " - " + e.getName();
        return new Email(subject, layout(e.getName() + ", +91 " + fmtMobile(e.getMobile())
                        + (pr == null ? "" : " - " + pr.getTitle()),
                pr == null ? "New website message" : "New property enquiry", body.toString()));
    }

    /* ================================================================ building blocks */

    private String propertyCard(Property pr) {
        return propertyCard(pr, null);
    }

    private String propertyCard(Property pr, String typeLabel) {
        boolean rent = pr.getDivision() == Enums.Division.RENTALS;
        String img = absoluteImage(pr.coverUrl());
        List<String> facts = new ArrayList<>();
        if (pr.getBedrooms() != null && pr.getBedrooms() > 0) facts.add(pr.getBedrooms() + " BHK");
        if (pr.getBathrooms() != null && pr.getBathrooms() > 0) facts.add(pr.getBathrooms() + " Bath");
        if (pr.getArea() != null) facts.add(num(pr.getArea()) + " " + unit(pr.getAreaUnit()));
        if (pr.getFurnishing() != null) facts.add(cap(pr.getFurnishing().name().replace('_', ' ')));
        if (typeLabel != null && !typeLabel.isBlank()) facts.add(typeLabel);

        String price = SeoController.rupees(pr.getPrice()) + (rent && pr.getPrice() != null ? " / month" : "");
        String extra = rent && pr.getSecurityDeposit() != null
                ? "<div style=\"font-size:13px;color:" + MUTED + ";margin-top:2px\">Deposit " + esc(SeoController.rupees(pr.getSecurityDeposit())) + "</div>" : "";

        StringBuilder chips = new StringBuilder();
        for (String f : facts) {
            chips.append("<span style=\"display:inline-block;margin:0 6px 6px 0;padding:4px 10px;background:").append(CREAM)
                    .append(";border:1px solid ").append(LINE).append(";border-radius:20px;font-size:12px;color:").append(INK).append("\">")
                    .append(esc(f)).append("</span>");
        }
        String href = b.site() + "/property/" + pr.getCode();
        return "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"border:1px solid " + LINE + ";border-radius:12px;border-collapse:separate\">"
                + (img == null ? "" : "<tr><td style=\"padding:0\"><a href=\"" + esc(href) + "\"><img src=\"" + esc(img) + "\" width=\"534\" alt=\"" + esc(pr.getTitle())
                + "\" style=\"display:block;width:100%;max-width:534px;height:auto;border:0;border-radius:12px 12px 0 0;background:" + CREAM + "\"></a></td></tr>")
                + "<tr><td style=\"padding:16px 18px\">"
                + "<div style=\"font-size:11px;font-weight:700;letter-spacing:1.5px;color:" + GOLD + ";text-transform:uppercase\">"
                + (rent ? "For rent" : "For sale") + " &middot; " + esc(pr.getCode()) + "</div>"
                + "<div style=\"font-size:17px;font-weight:700;color:" + NAVY + ";margin:4px 0 2px;line-height:1.35\"><a href=\"" + esc(href) + "\" style=\"color:" + NAVY + ";text-decoration:none\">" + esc(pr.getTitle()) + "</a></div>"
                + "<div style=\"font-size:13px;color:" + MUTED + ";margin-bottom:10px\">&#128205; " + esc(join(pr.getLocality(), pr.getCity())) + "</div>"
                + "<div style=\"font-size:20px;font-weight:800;color:" + NAVY + "\">" + esc(price)
                + (pr.isPriceNegotiable() ? " <span style=\"font-size:12px;font-weight:600;color:#1a7f4b\">Negotiable</span>" : "") + "</div>"
                + extra
                + (chips.isEmpty() ? "" : "<div style=\"margin-top:12px\">" + chips + "</div>")
                + "</td></tr></table>";
    }

    /** Call / WhatsApp / Email buttons so the office can reply in one tap from a phone. */
    private String actions(String mobile, String email, String waText) {
        String digits = mobile == null ? "" : mobile.replaceAll("\\D", "");
        String wa = "https://wa.me/91" + digits + "?text=" + java.net.URLEncoder.encode(waText, java.nio.charset.StandardCharsets.UTF_8).replace("+", "%20");
        return "<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"margin-top:14px\"><tr>"
                + smallButton("tel:+91" + digits, "&#128222; Call", NAVY)
                + "<td width=\"8\" style=\"font-size:0\">&nbsp;</td>"
                + smallButton(wa, "WhatsApp", "#1f9d55")
                + "<td width=\"8\" style=\"font-size:0\">&nbsp;</td>"
                + smallButton("mailto:" + email, "&#9993; Email", "#5b6478")
                + "</tr></table>";
    }

    private static String smallButton(String href, String label, String color) {
        return "<td bgcolor=\"" + color + "\" style=\"border-radius:8px;background:" + color + "\">"
                + "<a href=\"" + esc(href) + "\" style=\"display:inline-block;padding:9px 16px;font-family:" + FONT
                + ";font-size:13px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;border:1px solid " + color + "\">"
                + label + "</a></td>";
    }

    /** Navy call-to-action; table-based so it keeps its shape in Outlook. */
    private static String button(String href, String label) {
        return "<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"margin:20px 0 4px\" class=\"btn\"><tr>"
                + "<td bgcolor=\"" + NAVY + "\" style=\"border-radius:10px;background:" + NAVY + "\">"
                + "<a href=\"" + esc(href) + "\" style=\"display:inline-block;padding:14px 28px;font-family:" + FONT
                + ";font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px;border:1px solid " + NAVY + "\">"
                + esc(label) + " &rarr;</a></td></tr></table>";
    }

    private static String twoButtons(String h1, String l1, String h2, String l2) {
        return "<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"margin:20px 0 4px\"><tr>"
                + "<td bgcolor=\"" + NAVY + "\" style=\"border-radius:10px;background:" + NAVY + "\"><a href=\"" + esc(h1) + "\" style=\"display:inline-block;padding:13px 22px;font-family:" + FONT
                + ";font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px;border:1px solid " + NAVY + "\">" + esc(l1) + "</a></td>"
                + "<td width=\"10\" style=\"font-size:0\">&nbsp;</td>"
                + "<td style=\"border-radius:10px;border:1px solid " + NAVY + "\"><a href=\"" + esc(h2) + "\" style=\"display:inline-block;padding:13px 22px;font-family:" + FONT
                + ";font-size:14px;font-weight:600;color:" + NAVY + ";text-decoration:none;border-radius:10px\">" + esc(l2) + "</a></td>"
                + "</tr></table>";
    }

    private String contactStrip(String lead) {
        if (blank(b.phone()) && blank(b.whatsapp())) return "";
        StringBuilder cells = new StringBuilder();
        if (!blank(b.phone())) {
            cells.append(smallButton("tel:" + b.phone().replaceAll("[^+\\d]", ""), "&#128222; " + esc(b.phone()), NAVY));
        }
        if (!blank(b.whatsapp())) {
            if (!cells.isEmpty()) cells.append("<td width=\"8\" style=\"font-size:0\">&nbsp;</td>");
            String wa = "https://wa.me/" + b.whatsapp().replaceAll("\\D", "");
            cells.append(smallButton(wa, "WhatsApp us", "#1f9d55"));
        }
        return spacer(24) + "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" bgcolor=\"" + CREAM
                + "\" style=\"background:" + CREAM + ";border-radius:12px\"><tr><td style=\"padding:16px 18px\">"
                + "<div style=\"font-size:14px;font-weight:600;color:" + NAVY + ";margin-bottom:10px\">" + esc(lead) + "</div>"
                + "<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\"><tr>" + cells + "</tr></table>"
                + "</td></tr></table>";
    }

    private static String checklist(List<String> items) {
        StringBuilder sb = new StringBuilder("<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\">");
        for (String i : items) {
            sb.append("<tr><td valign=\"top\" style=\"padding:4px 10px 4px 0;color:").append(GOLD).append(";font-size:15px;font-weight:700\">&#10003;</td>")
                    .append("<td style=\"padding:4px 0;font-size:15px;color:").append(INK).append(";line-height:1.5\">").append(esc(i)).append("</td></tr>");
        }
        return sb.append("</table>").toString();
    }

    /** Numbered steps; items may contain trusted markup built in this class. */
    private static String steps(List<String> items) {
        StringBuilder sb = new StringBuilder("<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\">");
        int n = 1;
        for (String i : items) {
            sb.append("<tr><td valign=\"top\" style=\"padding:5px 12px 5px 0\">")
                    .append("<div style=\"width:24px;height:24px;line-height:24px;border-radius:12px;background:").append(NAVY)
                    .append(";color:#ffffff;font-size:12px;font-weight:700;text-align:center\">").append(n++).append("</div></td>")
                    .append("<td style=\"padding:6px 0;font-size:15px;color:").append(INK).append(";line-height:1.5\">").append(i).append("</td></tr>");
        }
        return sb.append("</table>").toString();
    }

    private static String sectionTitle(String t) {
        return "<div style=\"font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:" + MUTED
                + ";margin:0 0 10px\">" + esc(t) + "</div>";
    }

    private static String infoBox(String html) {
        return "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" bgcolor=\"" + CREAM + "\" style=\"background:" + CREAM
                + ";border-left:3px solid " + GOLD + ";border-radius:8px\"><tr><td style=\"padding:12px 16px;font-size:14px;color:" + INK + ";line-height:1.55\">"
                + html + "</td></tr></table>";
    }

    private static String quote(String text) {
        return "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\"><tr><td style=\"padding:12px 16px;background:" + CREAM
                + ";border-left:3px solid " + NAVY + ";border-radius:8px;font-size:14px;color:" + INK + ";line-height:1.55;font-style:italic\">"
                + esc(text).replace("\n", "<br>") + "</td></tr></table>";
    }

    private static String table(String rows) {
        return "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"border:1px solid " + LINE
                + ";border-radius:10px;border-collapse:separate\">" + rows + "</table>";
    }

    /** value is trusted markup (escape before passing). */
    private static void row(StringBuilder sb, String k, String valueHtml) {
        sb.append("<tr><td class=\"k\" style=\"padding:11px 14px;border-bottom:1px solid ").append(LINE).append(";color:").append(MUTED)
                .append(";font-size:13px;width:34%;vertical-align:top\">").append(esc(k)).append("</td>")
                .append("<td style=\"padding:11px 14px;border-bottom:1px solid ").append(LINE).append(";color:").append(NAVY)
                .append(";font-size:14px;font-weight:600;word-break:break-word\">").append(valueHtml).append("</td></tr>");
    }

    private static String badge(String text) {
        return "<span style=\"display:inline-block;padding:3px 10px;border-radius:20px;background:#fbf1dc;color:#8a6614;font-size:12px;font-weight:700\">"
                + esc(text) + "</span>";
    }

    private static String telLink(String mobile) {
        String d = mobile == null ? "" : mobile.replaceAll("\\D", "");
        return "<a href=\"tel:+91" + d + "\" style=\"color:" + NAVY + ";text-decoration:none\">+91 " + esc(fmtMobile(mobile)) + "</a>";
    }

    private static String mailLink(String email) {
        return "<a href=\"mailto:" + esc(email) + "\" style=\"color:" + NAVY + ";text-decoration:underline\">" + esc(email) + "</a>";
    }

    private static String link(String href, String text) {
        return "<a href=\"" + esc(href) + "\" style=\"color:" + NAVY + ";text-decoration:underline\">" + esc(text) + "</a>";
    }

    private static String p(String html) {
        return "<p style=\"margin:0 0 14px;font-size:15px;line-height:1.65;color:" + INK + "\">" + html + "</p>";
    }

    private static String spacer(int px) {
        return "<div style=\"height:" + px + "px;line-height:" + px + "px;font-size:1px\">&nbsp;</div>";
    }

    private static String signature() {
        return spacer(22) + p("Warm regards,<br><strong style=\"color:" + NAVY + "\">Team Prabha Landmarks</strong>");
    }

    /* ================================================================ frame */

    private String layout(String preheader, String heading, String body) {
        StringBuilder footer = new StringBuilder();
        String contacts = join(blank(b.phone()) ? null : "<a href=\"tel:" + esc(b.phone().replaceAll("[^+\\d]", "")) + "\" style=\"color:#ffffff;text-decoration:none\">" + esc(b.phone()) + "</a>",
                blank(b.email()) ? null : "<a href=\"mailto:" + esc(b.email()) + "\" style=\"color:#ffffff;text-decoration:none\">" + esc(b.email()) + "</a>", "&nbsp;&nbsp;|&nbsp;&nbsp;");
        if (!contacts.isBlank()) footer.append("<div style=\"color:#ffffff;font-size:13px;margin-top:8px\">").append(contacts).append("</div>");
        if (!blank(b.address())) footer.append("<div style=\"color:#aab3c8;font-size:12px;margin-top:6px;line-height:1.5\">").append(esc(b.address())).append("</div>");
        if (!blank(b.rera())) footer.append("<div style=\"color:#aab3c8;font-size:11px;margin-top:6px\">RERA: ").append(esc(b.rera())).append("</div>");

        return "<!DOCTYPE html PUBLIC \"-//W3C//DTD XHTML 1.0 Transitional//EN\" \"http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd\">"
                + "<html xmlns=\"http://www.w3.org/1999/xhtml\" xmlns:v=\"urn:schemas-microsoft-com:vml\" xmlns:o=\"urn:schemas-microsoft-com:office:office\" lang=\"en\">"
                + "<head><meta http-equiv=\"Content-Type\" content=\"text/html; charset=UTF-8\">"
                + "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta http-equiv=\"X-UA-Compatible\" content=\"IE=edge\">"
                + "<meta name=\"color-scheme\" content=\"light\"><meta name=\"supported-color-schemes\" content=\"light\">"
                + "<meta name=\"format-detection\" content=\"telephone=no,address=no,email=no,date=no\">"
                + "<title>" + heading + "</title>"
                + "<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->"
                + "<style>body{margin:0;padding:0;width:100%!important;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}"
                + "table{border-collapse:collapse;mso-table-lspace:0;mso-table-rspace:0}img{-ms-interpolation-mode:bicubic}"
                + "a[x-apple-data-detectors]{color:inherit!important;text-decoration:none!important}"
                + "@media only screen and (max-width:620px){.wrap{width:100%!important}.pad{padding:24px 20px!important}"
                + ".h1{font-size:20px!important}.k{width:40%!important}.btn{width:100%!important}.btn td{text-align:center}.btn a{display:block!important}}</style></head>"
                + "<body style=\"margin:0;padding:0;background:#f4f1ea\" bgcolor=\"#f4f1ea\">"
                // preview text shown next to the subject in the inbox
                + "<div style=\"display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#f4f1ea\">"
                + esc(preheader) + "&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>"
                + "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" bgcolor=\"#f4f1ea\" style=\"background:#f4f1ea\"><tr><td align=\"center\" style=\"padding:24px 10px\">"
                + "<!--[if mso]><table role=\"presentation\" width=\"600\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\"><tr><td><![endif]-->"
                + "<table role=\"presentation\" class=\"wrap\" width=\"600\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" bgcolor=\"#ffffff\" style=\"width:600px;max-width:600px;background:#ffffff;border-radius:16px;font-family:" + FONT + "\">"
                + "<tr><td align=\"center\" style=\"padding:26px 24px 20px\"><a href=\"" + esc(b.site()) + "\" style=\"text-decoration:none\">"
                + "<img src=\"cid:logo\" width=\"200\" height=\"42\" alt=\"PRABHA LANDMARKS\" style=\"display:block;width:200px;height:auto;border:0;color:" + NAVY + ";font-size:18px;font-weight:800;letter-spacing:2px\"></a></td></tr>"
                + "<tr><td bgcolor=\"" + GOLD + "\" style=\"height:4px;background:" + GOLD + ";font-size:0;line-height:0\">&nbsp;</td></tr>"
                + "<tr><td class=\"pad\" style=\"padding:32px 33px 28px;font-family:" + FONT + "\">"
                + "<h1 class=\"h1\" style=\"margin:0 0 16px;color:" + NAVY + ";font-size:23px;line-height:1.3;font-weight:700;font-family:" + FONT + "\">" + heading + "</h1>"
                + body + "</td></tr>"
                + "<tr><td bgcolor=\"" + NAVY + "\" style=\"background:" + NAVY + ";padding:22px 28px;text-align:center;border-radius:0 0 16px 16px;font-family:" + FONT + "\">"
                + "<div style=\"color:" + GOLD + ";font-size:11px;font-weight:700;letter-spacing:3px;text-transform:uppercase\">Property Sales &amp; Rentals &middot; Hyderabad</div>"
                + footer
                + "<div style=\"margin-top:10px\"><a href=\"" + esc(b.site()) + "\" style=\"color:#ffffff;font-size:12px;text-decoration:underline\">" + esc(host(b.site())) + "</a></div>"
                + "</td></tr></table>"
                + "<!--[if mso]></td></tr></table><![endif]-->"
                + "<div style=\"max-width:560px;margin:14px auto 0;color:#9aa0b0;font-size:11px;line-height:1.5;font-family:" + FONT + "\">"
                + "You received this email because of your activity on the Prabha Landmarks website. Please never share OTPs or passwords by email.</div>"
                + "</td></tr></table></body></html>";
    }

    /** Plain-text part for mail apps that don't show HTML (also helps with spam filters). */
    public static String plainText(String html) {
        String t = html.replaceAll("(?is)<(head|style|title)[^>]*>.*?</\\1>", " ")
                .replaceAll("(?is)<!--.*?-->", " ")
                .replaceAll("(?is)<div style=\"display:none.*?</div>", " ")
                .replaceAll("(?is)<a [^>]*>\\s*<img[^>]*>\\s*</a>", " ")
                .replaceAll("(?is)<a [^>]*href=\"(https?://[^\"]+)\"[^>]*>(.*?)</a>", "$2 ($1)")
                .replaceAll("(?i)<br\\s*/?>|</(p|div|tr|h1|li)>", "\n")
                .replaceAll("<[^>]+>", " ");
        t = HtmlUtils.htmlUnescape(t).replace(' ', ' ').replace("‌", "");
        return t.replace(" → (", " (").replaceAll("[ \\t]+", " ").replaceAll(" *\\n *", "\n").replaceAll("\\n{3,}", "\n\n").trim();
    }

    /* ================================================================ helpers */

    private String absoluteImage(String url) {
        if (url == null || url.isBlank()) return null;
        if (url.startsWith("https://images.unsplash.com")) return url.replaceAll("([?&])w=\\d+", "$1w=1100");
        if (url.startsWith("http")) return url;
        String abs = b.site() + url;
        // uploaded photos have a lighter 1000px rendition
        return url.startsWith("/uploads/") && url.matches(".*\\.(jpg|jpeg|png)$") ? abs.replaceAll("\\.(jpg|jpeg|png)$", "-md.$1") : abs;
    }

    static String firstName(String full) {
        return full == null || full.isBlank() ? "there" : full.trim().split("\\s+")[0];
    }

    static String interestLabel(String i) {
        return switch (i) {
            case "BUY" -> "Buy";
            case "RENT" -> "Rent";
            case "SELL" -> "Sell";
            case "LET_OUT" -> "Rent out";
            default -> i;
        };
    }

    private static String fmtMobile(String m) {
        if (m == null) return "";
        String d = m.replaceAll("\\D", "");
        return d.length() == 10 ? d.substring(0, 5) + " " + d.substring(5) : m;
    }

    private static String host(String site) {
        return site == null ? "" : site.replaceFirst("^https?://", "").replaceAll("/$", "");
    }

    private static String unit(Enums.AreaUnit u) {
        if (u == null) return "sq ft";
        return switch (u) {
            case SQFT -> "sq ft";
            case SQYD -> "sq yd";
            case SQM -> "sq m";
            case ACRE -> "acres";
            case GUNTA -> "guntas";
        };
    }

    private static String num(BigDecimal v) {
        return java.text.NumberFormat.getNumberInstance(java.util.Locale.forLanguageTag("en-IN")).format(v.stripTrailingZeros());
    }

    private static String cap(String s) {
        String l = s.toLowerCase();
        return Character.toUpperCase(l.charAt(0)) + l.substring(1);
    }

    private static String join(String a, String c) {
        return join(a, c, ", ");
    }

    private static String join(String a, String c, String sep) {
        if (blank(a)) return blank(c) ? "" : c;
        return blank(c) ? a : a + sep + c;
    }

    private static boolean blank(String s) {
        return s == null || s.isBlank();
    }

    private static String esc(String s) {
        return s == null ? "" : HtmlUtils.htmlEscape(s);
    }
}
