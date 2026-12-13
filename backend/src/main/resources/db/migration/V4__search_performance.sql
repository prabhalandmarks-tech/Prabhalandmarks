-- Fast "contains" search on title / locality / city / address / code (e.g. typing "kok" finds Kokapet).
-- pg_trgm ships with PostgreSQL and is a trusted extension, so the database owner can enable it.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX idx_prop_title_trgm    ON properties USING gin (lower(title) gin_trgm_ops);
CREATE INDEX idx_prop_code_trgm     ON properties USING gin (lower(code) gin_trgm_ops);
CREATE INDEX idx_prop_locality_trgm ON properties USING gin (lower(locality) gin_trgm_ops);
CREATE INDEX idx_prop_city_trgm     ON properties USING gin (lower(city) gin_trgm_ops);
CREATE INDEX idx_prop_address_trgm  ON properties USING gin (lower(address) gin_trgm_ops);

-- Public listing pages: newest first, and price sorting, only over published listings.
CREATE INDEX idx_prop_pub_latest ON properties (division, published_at DESC NULLS LAST, id DESC) WHERE status = 'PUBLISHED';
CREATE INDEX idx_prop_pub_price  ON properties (division, price, id) WHERE status = 'PUBLISHED';
CREATE INDEX idx_prop_pub_bedrooms ON properties (division, bedrooms) WHERE status = 'PUBLISHED';
