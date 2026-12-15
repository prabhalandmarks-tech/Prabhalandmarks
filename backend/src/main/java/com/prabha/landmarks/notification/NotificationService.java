/*
 * Prabha Landmarks - property sales & rentals platform
 * Copyright (c) 2025-2026 Lankalapalli Veera Venkata Nagendra. All rights reserved.
 * Developer: flashdeveloper8@gmail.com | https://www.linkedin.com/in/flash-developer | WhatsApp +91 99665 90280
 */
package com.prabha.landmarks.notification;

import com.prabha.landmarks.common.RequestUtils;
import com.prabha.landmarks.config.AppProperties;
import com.prabha.landmarks.enquiry.Enquiry;
import com.prabha.landmarks.enquiry.EnquiryRepository;
import com.prabha.landmarks.property.Property;
import com.prabha.landmarks.property.TaxonomyService;
import com.prabha.landmarks.settings.SettingsService;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.transaction.event.TransactionalEventListener;

import java.nio.charset.StandardCharsets;

/**
 * Sends enquiry emails after the enquiry transaction commits, on a virtual thread (@Async).
 * Delivery status is recorded on the enquiry so the admin dashboard is the fallback if email fails.
 */
@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final ObjectProvider<JavaMailSender> mailSender;
    private final EnquiryRepository enquiries;
    private final NotificationLogRepository logs;
    private final SettingsService settings;
    private final TaxonomyService taxonomy;
    private final AppProperties props;
    private final String smtpHost;
    private final TransactionTemplate tx;
    private final com.prabha.landmarks.user.UserRepository users;
    private final BrevoSender brevo;

    public NotificationService(ObjectProvider<JavaMailSender> mailSender, EnquiryRepository enquiries,
                               NotificationLogRepository logs, SettingsService settings, TaxonomyService taxonomy,
                               AppProperties props, @Value("${spring.mail.host:}") String smtpHost,
                               PlatformTransactionManager txManager, com.prabha.landmarks.user.UserRepository users,
                               BrevoSender brevo) {
        this.users = users;
        this.brevo = brevo;
        this.tx = new TransactionTemplate(txManager);
        this.tx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        this.mailSender = mailSender;
        this.enquiries = enquiries;
        this.logs = logs;
        this.settings = settings;
        this.taxonomy = taxonomy;
        this.props = props;
        this.smtpHost = smtpHost;
        if (!isConfigured()) {
            log.warn("Email is not configured (BREVO_API_KEY or SMTP_HOST). Enquiry emails will be marked SKIPPED; enquiries are still saved.");
        }
    }

    public boolean isConfigured() {
        if (brevo.enabled()) return true;
        return smtpHost != null && !smtpHost.isBlank() && mailSender.getIfAvailable() != null;
    }

    @Async
    @TransactionalEventListener
    public void onEnquiryCreated(EnquiryCreatedEvent event) {
        sendForEnquiry(event.enquiryId());
    }

    /** Welcome email to the new customer and a "new customer" alert to the office. */
    @Async
    @TransactionalEventListener(fallbackExecution = true)
    public void onUserRegistered(UserRegisteredEvent event) {
        tx.executeWithoutResult(status -> sendRegistration(event.userId()));
    }

    void sendRegistration(Long userId) {
        var u = users.findById(userId).orElse(null);
        if (u == null) return;
        String office = settings.get(SettingsService.NOTIFICATION_EMAIL, props.admin().email());
        EmailTemplates t = templates();
        EmailTemplates.Email welcome = t.welcome(u);
        EmailTemplates.Email alert = t.newCustomer(u);
        if (!isConfigured()) {
            logRow(null, u.getEmail(), welcome.subject(), "SKIPPED", "SMTP not configured");
            return;
        }
        deliver(null, u.getEmail(), welcome, null);
        deliver(null, office, alert, u.getEmail());
    }

    /** Sends the admin notification (and optional customer confirmation). Safe to call again to retry. */
    public Enquiry.NotificationStatus sendForEnquiry(Long enquiryId) {
        return tx.execute(status -> doSend(enquiryId));
    }

    private Enquiry.NotificationStatus doSend(Long enquiryId) {
        Enquiry e = enquiries.findById(enquiryId).orElse(null);
        if (e == null) return null;
        String to = settings.get(SettingsService.NOTIFICATION_EMAIL, props.admin().email());
        Property p = e.getProperty();
        EmailTemplates t = templates();
        EmailTemplates.Email office = t.enquiryOffice(e,
                p == null ? null : taxonomy.label(p.getDivision(), p.getCategory(), p.getPropertyType()));

        if (!isConfigured()) {
            record(e, to, office.subject(), Enquiry.NotificationStatus.SKIPPED, "SMTP not configured");
            return e.getNotificationStatus();
        }
        try {
            send(to, office, e.getEmail());
            record(e, to, office.subject(), Enquiry.NotificationStatus.SENT, null);
        } catch (Exception ex) {
            log.error("Enquiry #{} email to admin failed: {}", e.getId(), ex.getMessage());
            record(e, to, office.subject(), Enquiry.NotificationStatus.FAILED, ex.getMessage());
        }

        if ("true".equalsIgnoreCase(settings.get(SettingsService.CUSTOMER_CONFIRMATION, "true"))) {
            deliver(e.getId(), e.getEmail(), t.enquiryCustomer(e), null);
        }
        return e.getNotificationStatus();
    }

    /** Result of one email campaign. */
    public record CampaignResult(int sent, int failed) {}

    /**
     * Emails a marketing post to every customer who has not unsubscribed, one by one, in the background.
     * Called by MarketingService; returns when all emails have been attempted.
     */
    public CampaignResult sendCampaign(com.prabha.landmarks.marketing.MarketingPost post,
                                       java.util.List<com.prabha.landmarks.user.User> audience,
                                       java.util.function.LongFunction<String> unsubscribeUrl) {
        EmailTemplates t = templates();
        int sent = 0, failed = 0;
        for (var u : audience) {
            EmailTemplates.Email mail = t.marketing(u, post, unsubscribeUrl.apply(u.getId()));
            try {
                send(u.getEmail(), mail, null);
                sent++;
            } catch (Exception ex) {
                failed++;
                log.warn("Campaign '{}' to {} failed: {}", post.getTitle(), u.getEmail(), ex.getMessage());
                logRow(null, u.getEmail(), mail.subject(), "FAILED", ex.getMessage());
            }
        }
        log.info("Campaign '{}': {} sent, {} failed", post.getTitle(), sent, failed);
        return new CampaignResult(sent, failed);
    }

    /** Plan receipt (activated) or plan-ended notice to a property owner. In the background; never throws. */
    @Async
    public void sendPlanEmail(com.prabha.landmarks.user.User u, com.prabha.landmarks.billing.Subscription s, boolean activated) {
        if (u.getEmail() == null || u.getEmail().isBlank()) return;
        EmailTemplates t = templates();
        EmailTemplates.Email mail = activated ? t.planActivated(u, s) : t.planExpired(u, s);
        if (!isConfigured()) {
            logRow(null, u.getEmail(), mail.subject(), "SKIPPED", "Email not configured");
            return;
        }
        deliver(null, u.getEmail(), mail, null);
    }

    /** Business details from Admin -> Settings, read fresh so edits show up in the next email. */
    EmailTemplates templates() {
        return new EmailTemplates(new EmailTemplates.Brand(
                props.frontendUrl(),
                settings.get(SettingsService.CONTACT_PHONE, ""),
                settings.get(SettingsService.WHATSAPP_NUMBER, ""),
                settings.get(SettingsService.CONTACT_EMAIL, ""),
                settings.get(SettingsService.OFFICE_ADDRESS, ""),
                settings.get(SettingsService.OFFICE_HOURS, ""),
                settings.get(SettingsService.RERA_NUMBER, "")));
    }

    private void deliver(Long enquiryId, String to, EmailTemplates.Email mail, String replyTo) {
        try {
            send(to, mail, replyTo);
            logRow(enquiryId, to, mail.subject(), "SENT", null);
        } catch (Exception ex) {
            log.error("Email '{}' to {} failed: {}", mail.subject(), to, ex.getMessage());
            logRow(enquiryId, to, mail.subject(), "FAILED", ex.getMessage());
        }
    }

    private static final org.springframework.core.io.ClassPathResource LOGO =
            new org.springframework.core.io.ClassPathResource("mail/logo.png");

    private void send(String to, EmailTemplates.Email mail, String replyTo) throws Exception {
        if (brevo.enabled()) {
            brevo.send(props.mail().from(), props.mail().fromName(), to, replyTo,
                    mail.subject(), mail.html(), EmailTemplates.plainText(mail.html()));
            return;
        }
        JavaMailSender sender = mailSender.getObject();
        MimeMessage msg = sender.createMimeMessage();
        MimeMessageHelper h = new MimeMessageHelper(msg, MimeMessageHelper.MULTIPART_MODE_MIXED_RELATED, StandardCharsets.UTF_8.name());
        h.setFrom(new InternetAddress(props.mail().from(), props.mail().fromName(), StandardCharsets.UTF_8.name()));
        h.setTo(to);
        if (replyTo != null) h.setReplyTo(replyTo);
        h.setSubject(mail.subject());
        h.setText(EmailTemplates.plainText(mail.html()), mail.html());
        // the logo travels inside the email (cid:logo), so it shows even when the mail app blocks web images
        h.addInline("logo", LOGO, "image/png");
        sender.send(msg);
    }

    private void record(Enquiry e, String to, String subject, Enquiry.NotificationStatus status, String error) {
        e.setNotificationStatus(status);
        e.setNotificationError(RequestUtils.truncate(error, 500));
        logRow(e.getId(), to, subject, status.name(), error);
    }

    private void logRow(Long enquiryId, String to, String subject, String status, String error) {
        NotificationLog n = new NotificationLog();
        n.setChannel("EMAIL");
        n.setRecipient(to);
        n.setSubject(RequestUtils.truncate(subject, 200));
        n.setStatus(status);
        n.setError(RequestUtils.truncate(error, 500));
        n.setEnquiryId(enquiryId);
        logs.save(n);
    }
}
