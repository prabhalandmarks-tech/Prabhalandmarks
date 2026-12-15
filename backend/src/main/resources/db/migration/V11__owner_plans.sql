-- Paid plans that let property owners post their own sale and rental listings.
CREATE TABLE subscription_plans (
    id             BIGSERIAL PRIMARY KEY,
    name           VARCHAR(60)  NOT NULL,
    tagline        VARCHAR(160),
    tier           VARCHAR(12)  NOT NULL,
    price_rupees   INT          NOT NULL CHECK (price_rupees > 0),
    duration_days  INT          NOT NULL CHECK (duration_days > 0),
    max_listings   INT          NOT NULL CHECK (max_listings > 0),
    features       TEXT,
    popular        BOOLEAN      NOT NULL DEFAULT FALSE,
    active         BOOLEAN      NOT NULL DEFAULT TRUE,
    sort_order     INT          NOT NULL DEFAULT 0,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- One row per purchase (or plan given by the admin). Plan details are copied so later plan edits don't change past receipts.
CREATE TABLE subscriptions (
    id                   BIGSERIAL PRIMARY KEY,
    user_id              BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    plan_id              BIGINT       REFERENCES subscription_plans (id) ON DELETE SET NULL,
    plan_name            VARCHAR(60)  NOT NULL,
    tier                 VARCHAR(12)  NOT NULL,
    amount_paise         BIGINT       NOT NULL,
    max_listings         INT          NOT NULL,
    duration_days        INT          NOT NULL,
    status               VARCHAR(12)  NOT NULL,
    razorpay_order_id    VARCHAR(40)  UNIQUE,
    razorpay_payment_id  VARCHAR(40),
    method               VARCHAR(30),
    note                 VARCHAR(200),
    starts_at            TIMESTAMPTZ,
    ends_at              TIMESTAMPTZ,
    paid_at              TIMESTAMPTZ,
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_subs_user ON subscriptions (user_id, status, ends_at DESC);
CREATE INDEX idx_subs_status ON subscriptions (status, ends_at);
CREATE INDEX idx_subs_created ON subscriptions (created_at DESC);

-- Owner listings taken off the website when their plan ran out; they come back on renewal.
ALTER TABLE properties ADD COLUMN paused_by_plan BOOLEAN NOT NULL DEFAULT FALSE;
CREATE INDEX IF NOT EXISTS idx_properties_created_by ON properties (created_by);

-- Starting plans; the Super Admin can change or replace them in Admin -> Plans & payments.
INSERT INTO subscription_plans (name, tagline, tier, price_rupees, duration_days, max_listings, features, popular, sort_order) VALUES
 ('Bronze', 'Sell or rent out one property', 'BRONZE', 499, 30, 1,
  E'1 property listing\nUp to 10 HD photos with our photo editor\nListed for 30 days\nEnquiries handled by our advisors', FALSE, 1),
 ('Silver', 'For owners with a few properties', 'SILVER', 1499, 90, 5,
  E'Up to 5 property listings\nUp to 10 HD photos per listing\nListed for 90 days\nPriority review, usually within hours\nShown in "Latest properties" on the home page', TRUE, 2),
 ('Gold', 'For builders, agents and investors', 'GOLD', 3999, 180, 20,
  E'Up to 20 property listings\nUp to 10 HD photos per listing\nListed for 180 days\nPriority review, usually within hours\nFeatured placement on request\nDedicated relationship manager', FALSE, 3);
