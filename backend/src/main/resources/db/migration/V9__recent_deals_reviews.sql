-- When a listing was marked SOLD / RENTED: powers "Recently sold" and "Recently rented out" on the website.
ALTER TABLE properties ADD COLUMN closed_at TIMESTAMPTZ;
UPDATE properties SET closed_at = updated_at WHERE availability IN ('SOLD', 'RENTED');
CREATE INDEX idx_properties_closed ON properties (division, closed_at DESC) WHERE closed_at IS NOT NULL;

-- Reviews from real customers, added by an admin and shown on the home page.
CREATE TABLE customer_reviews (
    id             BIGSERIAL PRIMARY KEY,
    customer_name  VARCHAR(80)  NOT NULL,
    deal_label     VARCHAR(120),
    division       VARCHAR(10)  CHECK (division IN ('SALES', 'RENTALS')),
    rating         SMALLINT     NOT NULL CHECK (rating BETWEEN 1 AND 5),
    body           TEXT         NOT NULL,
    property_code  VARCHAR(20),
    published      BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_reviews_published ON customer_reviews (published, created_at DESC);
