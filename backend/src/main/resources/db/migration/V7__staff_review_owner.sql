-- Staff accounts: employees the Super Admin onboards. They add and edit listings,
-- and every change waits for admin approval before it reaches the website.
ALTER TABLE users DROP CONSTRAINT ck_users_role;
ALTER TABLE users ADD CONSTRAINT ck_users_role CHECK (role IN ('USER', 'STAFF', 'ADMIN', 'SUPER_ADMIN'));

ALTER TABLE users
    ADD COLUMN designation    VARCHAR(80),
    ADD COLUMN employee_code  VARCHAR(30),
    ADD COLUMN pan_number     VARCHAR(10),
    ADD COLUMN aadhaar_number VARCHAR(12),
    ADD COLUMN address        VARCHAR(255),
    ADD COLUMN joined_on      DATE,
    ADD COLUMN created_by     BIGINT REFERENCES users (id) ON DELETE SET NULL;

-- Review state of a listing. Admin-made listings are APPROVED straight away.
-- pending_changes holds a staff member's edit of a live listing until it is approved,
-- so the website keeps showing the approved version meanwhile.
ALTER TABLE properties
    ADD COLUMN review_status        VARCHAR(20) NOT NULL DEFAULT 'APPROVED',
    ADD COLUMN review_note          VARCHAR(500),
    ADD COLUMN pending_changes      TEXT,
    ADD COLUMN submitted_at         TIMESTAMPTZ,
    ADD COLUMN owner_name           VARCHAR(120),
    ADD COLUMN owner_phone          VARCHAR(20),
    ADD COLUMN owner_email          VARCHAR(160),
    ADD COLUMN owner_contact_public BOOLEAN NOT NULL DEFAULT FALSE,
    ADD CONSTRAINT ck_prop_review CHECK (review_status IN ('APPROVED', 'PENDING', 'REJECTED'));

CREATE INDEX idx_prop_review ON properties (review_status, submitted_at DESC);
CREATE INDEX idx_prop_created_by ON properties (created_by);

-- New office address and phone number.
UPDATE app_settings SET setting_value = 'Dwaraka Nagar, Gajularamaram, Hyderabad, Telangana 500055'
 WHERE setting_key = 'office_address';
UPDATE app_settings SET setting_value = '+91 96666 99318' WHERE setting_key = 'contact_phone';
UPDATE app_settings SET setting_value = '919666699318' WHERE setting_key = 'whatsapp_number';
