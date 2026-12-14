-- Offers and updates published by the admin: shown on the home page, optionally emailed to customers.
CREATE TABLE marketing_posts (
    id            BIGSERIAL PRIMARY KEY,
    title         VARCHAR(140) NOT NULL,
    body          TEXT         NOT NULL,
    image_url     VARCHAR(500),
    cta_label     VARCHAR(40),
    cta_url       VARCHAR(500),
    tag           VARCHAR(30),
    published     BOOLEAN      NOT NULL DEFAULT TRUE,
    emailed_at    TIMESTAMPTZ,
    email_sent    INT          NOT NULL DEFAULT 0,
    email_failed  INT          NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_posts_published ON marketing_posts (published, created_at DESC);

-- Customers can stop marketing emails with the link in every campaign email.
ALTER TABLE users ADD COLUMN marketing_opt_out BOOLEAN NOT NULL DEFAULT FALSE;

-- Faster customer clean-up and per-customer enquiry counts.
CREATE INDEX IF NOT EXISTS idx_enquiries_user ON enquiries (user_id);
