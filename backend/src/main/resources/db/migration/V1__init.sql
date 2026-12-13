-- =====================================================================
-- Prabha Landmarks - initial schema
-- =====================================================================

CREATE TABLE users (
    id             BIGSERIAL PRIMARY KEY,
    full_name      VARCHAR(120) NOT NULL,
    mobile         VARCHAR(15) UNIQUE,
    email          VARCHAR(160) NOT NULL,
    password_hash  VARCHAR(100),
    role           VARCHAR(20)  NOT NULL,
    active         BOOLEAN      NOT NULL DEFAULT TRUE,
    last_login_at  TIMESTAMPTZ,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ck_users_role CHECK (role IN ('USER', 'ADMIN', 'SUPER_ADMIN'))
);
CREATE UNIQUE INDEX uq_users_email ON users (lower(email));
CREATE INDEX idx_users_role_created ON users (role, created_at DESC);

CREATE TABLE otp_challenges (
    id          BIGSERIAL PRIMARY KEY,
    mobile      VARCHAR(15)  NOT NULL,
    code_hash   VARCHAR(100) NOT NULL,
    expires_at  TIMESTAMPTZ  NOT NULL,
    attempts    INT          NOT NULL DEFAULT 0,
    consumed    BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_otp_mobile_created ON otp_challenges (mobile, created_at DESC);

-- Dynamic, admin-manageable taxonomy (division -> category -> property type)
CREATE TABLE property_types (
    id           BIGSERIAL PRIMARY KEY,
    division     VARCHAR(10)  NOT NULL,
    category     VARCHAR(12)  NOT NULL,
    code         VARCHAR(40)  NOT NULL,
    label        VARCHAR(80)  NOT NULL,
    description  VARCHAR(200),
    has_rooms    BOOLEAN      NOT NULL DEFAULT FALSE,
    is_land      BOOLEAN      NOT NULL DEFAULT FALSE,
    is_office    BOOLEAN      NOT NULL DEFAULT FALSE,
    active       BOOLEAN      NOT NULL DEFAULT TRUE,
    sort_order   INT          NOT NULL DEFAULT 0,
    CONSTRAINT uq_property_type UNIQUE (division, category, code),
    CONSTRAINT ck_pt_division CHECK (division IN ('SALES', 'RENTALS')),
    CONSTRAINT ck_pt_category CHECK (category IN ('RESIDENTIAL', 'COMMERCIAL'))
);

INSERT INTO property_types (division, category, code, label, description, has_rooms, is_land, is_office, sort_order) VALUES
 ('SALES',   'RESIDENTIAL', 'FLAT',              'Flats',              'Ready and under-construction flats',          TRUE,  FALSE, FALSE, 10),
 ('SALES',   'RESIDENTIAL', 'APARTMENT',         'Apartments',         'Gated community apartments',                  TRUE,  FALSE, FALSE, 20),
 ('SALES',   'RESIDENTIAL', 'VILLA',             'Villas',             'Premium independent and gated villas',        TRUE,  FALSE, FALSE, 30),
 ('SALES',   'RESIDENTIAL', 'INDEPENDENT_HOUSE', 'Independent Houses', 'Individual houses on own plot',               TRUE,  FALSE, FALSE, 40),
 ('SALES',   'RESIDENTIAL', 'OPEN_PLOT',         'Open Plots',         'HMDA, DTCP and RERA approved layouts',        FALSE, TRUE,  FALSE, 50),
 ('SALES',   'RESIDENTIAL', 'AGRICULTURAL_LAND', 'Lands',              'Agricultural and investment lands',           FALSE, TRUE,  FALSE, 60),
 ('SALES',   'COMMERCIAL',  'SHOP',              'Shops',              'High-street and retail shops',                FALSE, FALSE, FALSE, 10),
 ('SALES',   'COMMERCIAL',  'OFFICE_SPACE',      'Office Spaces',      'Bare-shell and furnished offices',            FALSE, FALSE, TRUE,  20),
 ('SALES',   'COMMERCIAL',  'COMMERCIAL_SPACE',  'Commercial Spaces',  'Showrooms, buildings and warehouses',         FALSE, FALSE, FALSE, 30),
 ('RENTALS', 'RESIDENTIAL', 'FLAT',              'Flats',              'Flats for rent',                              TRUE,  FALSE, FALSE, 10),
 ('RENTALS', 'RESIDENTIAL', 'APARTMENT',         'Apartments',         'Apartments in gated communities',             TRUE,  FALSE, FALSE, 20),
 ('RENTALS', 'RESIDENTIAL', 'VILLA',             'Villas',             'Villas for rent',                             TRUE,  FALSE, FALSE, 30),
 ('RENTALS', 'RESIDENTIAL', 'INDEPENDENT_HOUSE', 'Independent Houses', 'Independent houses for rent',                 TRUE,  FALSE, FALSE, 40),
 ('RENTALS', 'COMMERCIAL',  'SHOP',              'Shops',              'Retail shops for lease',                      FALSE, FALSE, FALSE, 10),
 ('RENTALS', 'COMMERCIAL',  'OFFICE_SPACE',      'Office Spaces',      'Plug-and-play and bare-shell offices',        FALSE, FALSE, TRUE,  20),
 ('RENTALS', 'COMMERCIAL',  'COMMERCIAL_SPACE',  'Commercial Spaces',  'Showrooms, warehouses and commercial floors', FALSE, FALSE, FALSE, 30);

CREATE SEQUENCE property_code_seq START WITH 1001;

CREATE TABLE properties (
    id                     BIGSERIAL PRIMARY KEY,
    code                   VARCHAR(20)  NOT NULL UNIQUE,
    title                  VARCHAR(160) NOT NULL,
    description            TEXT,
    division               VARCHAR(10)  NOT NULL,
    category               VARCHAR(12)  NOT NULL,
    property_type          VARCHAR(40)  NOT NULL,
    status                 VARCHAR(12)  NOT NULL DEFAULT 'DRAFT',
    availability           VARCHAR(16)  NOT NULL DEFAULT 'AVAILABLE',
    featured               BOOLEAN      NOT NULL DEFAULT FALSE,
    locality               VARCHAR(120),
    address                VARCHAR(255),
    city                   VARCHAR(80),
    state                  VARCHAR(80),
    pincode                VARCHAR(10),
    latitude               NUMERIC(10, 7),
    longitude              NUMERIC(10, 7),
    price                  NUMERIC(15, 2),
    price_negotiable       BOOLEAN      NOT NULL DEFAULT FALSE,
    area                   NUMERIC(12, 2),
    area_unit              VARCHAR(8),
    plot_area              NUMERIC(12, 2),
    built_up_area          NUMERIC(12, 2),
    plot_dimensions        VARCHAR(40),
    bedrooms               INT,
    bathrooms              INT,
    balconies              INT,
    floors                 INT,
    floor_number           INT,
    facing                 VARCHAR(20),
    construction_status    VARCHAR(24),
    possession_date        DATE,
    age_years              INT,
    security_deposit       NUMERIC(15, 2),
    maintenance_charges    NUMERIC(12, 2),
    furnishing             VARCHAR(20),
    lease_duration_months  INT,
    available_from         DATE,
    tenant_preference      VARCHAR(120),
    office_config          VARCHAR(200),
    parking                VARCHAR(80),
    approval_authority     VARCHAR(40),
    approval_type          VARCHAR(80),
    approval_number        VARCHAR(80),
    rera_number            VARCHAR(80),
    documentation_details  TEXT,
    view_count             BIGINT       NOT NULL DEFAULT 0,
    published_at           TIMESTAMPTZ,
    created_by             BIGINT REFERENCES users (id) ON DELETE SET NULL,
    created_at             TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at             TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ck_prop_division CHECK (division IN ('SALES', 'RENTALS')),
    CONSTRAINT ck_prop_category CHECK (category IN ('RESIDENTIAL', 'COMMERCIAL')),
    CONSTRAINT ck_prop_status CHECK (status IN ('DRAFT', 'PUBLISHED', 'UNPUBLISHED')),
    CONSTRAINT ck_prop_price CHECK (price IS NULL OR price >= 0)
);
CREATE INDEX idx_prop_public    ON properties (division, status, category, property_type);
CREATE INDEX idx_prop_price     ON properties (division, status, price);
CREATE INDEX idx_prop_featured  ON properties (division, featured) WHERE status = 'PUBLISHED';
CREATE INDEX idx_prop_city      ON properties (lower(city));
CREATE INDEX idx_prop_locality  ON properties (lower(locality));
CREATE INDEX idx_prop_published ON properties (published_at DESC);
CREATE INDEX idx_prop_updated   ON properties (updated_at DESC);

CREATE TABLE property_images (
    id           BIGSERIAL PRIMARY KEY,
    property_id  BIGINT       NOT NULL REFERENCES properties (id) ON DELETE CASCADE,
    url          VARCHAR(600) NOT NULL,
    caption      VARCHAR(160),
    sort_order   INT          NOT NULL DEFAULT 0,
    cover        BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_images_property ON property_images (property_id, sort_order);

CREATE TABLE property_amenities (
    property_id  BIGINT      NOT NULL REFERENCES properties (id) ON DELETE CASCADE,
    amenity      VARCHAR(60) NOT NULL,
    PRIMARY KEY (property_id, amenity)
);

CREATE TABLE property_highlights (
    property_id  BIGINT       NOT NULL REFERENCES properties (id) ON DELETE CASCADE,
    idx          INT          NOT NULL,
    highlight    VARCHAR(160) NOT NULL,
    PRIMARY KEY (property_id, idx)
);

CREATE TABLE enquiries (
    id                   BIGSERIAL PRIMARY KEY,
    type                 VARCHAR(10)  NOT NULL DEFAULT 'PROPERTY',
    property_id          BIGINT REFERENCES properties (id) ON DELETE SET NULL,
    user_id              BIGINT REFERENCES users (id) ON DELETE SET NULL,
    name                 VARCHAR(120) NOT NULL,
    mobile               VARCHAR(15)  NOT NULL,
    email                VARCHAR(160) NOT NULL,
    message              TEXT,
    status               VARCHAR(12)  NOT NULL DEFAULT 'NEW',
    admin_note           TEXT,
    notification_status  VARCHAR(10)  NOT NULL DEFAULT 'PENDING',
    notification_error   VARCHAR(500),
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT ck_enq_type CHECK (type IN ('PROPERTY', 'GENERAL')),
    CONSTRAINT ck_enq_status CHECK (status IN ('NEW', 'CONTACTED', 'SITE_VISIT', 'CLOSED'))
);
CREATE UNIQUE INDEX uq_enquiry_user_property ON enquiries (user_id, property_id) WHERE type = 'PROPERTY';
CREATE INDEX idx_enquiries_status_created ON enquiries (status, created_at DESC);
CREATE INDEX idx_enquiries_created ON enquiries (created_at DESC);

CREATE TABLE saved_properties (
    id           BIGSERIAL PRIMARY KEY,
    user_id      BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    property_id  BIGINT      NOT NULL REFERENCES properties (id) ON DELETE CASCADE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_saved UNIQUE (user_id, property_id)
);

CREATE TABLE notification_logs (
    id           BIGSERIAL PRIMARY KEY,
    channel      VARCHAR(10)  NOT NULL,
    recipient    VARCHAR(160) NOT NULL,
    subject      VARCHAR(200),
    status       VARCHAR(10)  NOT NULL,
    error        VARCHAR(500),
    enquiry_id   BIGINT REFERENCES enquiries (id) ON DELETE SET NULL,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_notif_created ON notification_logs (created_at DESC);

CREATE TABLE app_settings (
    setting_key    VARCHAR(60) PRIMARY KEY,
    setting_value  TEXT,
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE audit_logs (
    id           BIGSERIAL PRIMARY KEY,
    actor_id     BIGINT,
    actor_name   VARCHAR(120),
    action       VARCHAR(60) NOT NULL,
    entity_type  VARCHAR(40),
    entity_id    VARCHAR(40),
    details      TEXT,
    ip           VARCHAR(64),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_created ON audit_logs (created_at DESC);
