-- Admin-defined extra fields per property type (e.g. "Pets allowed" for rental flats)
CREATE TABLE property_type_fields (
    id          BIGSERIAL PRIMARY KEY,
    type_id     BIGINT       NOT NULL REFERENCES property_types (id) ON DELETE CASCADE,
    field_key   VARCHAR(40)  NOT NULL,
    label       VARCHAR(80)  NOT NULL,
    field_type  VARCHAR(10)  NOT NULL,
    options     VARCHAR(1000),
    unit        VARCHAR(20),
    required    BOOLEAN      NOT NULL DEFAULT FALSE,
    sort_order  INT          NOT NULL DEFAULT 0,
    CONSTRAINT uq_type_field UNIQUE (type_id, field_key),
    CONSTRAINT ck_field_type CHECK (field_type IN ('TEXT', 'NUMBER', 'YES_NO', 'SELECT'))
);

-- Values a listing holds for those fields
CREATE TABLE property_custom_values (
    property_id BIGINT       NOT NULL REFERENCES properties (id) ON DELETE CASCADE,
    field_key   VARCHAR(40)  NOT NULL,
    field_value VARCHAR(300) NOT NULL,
    PRIMARY KEY (property_id, field_key)
);

-- Starter fields for residential rentals with rooms; admins can edit or remove them.
INSERT INTO property_type_fields (type_id, field_key, label, field_type, options, unit, required, sort_order)
SELECT t.id, f.field_key, f.label, f.field_type, f.options, f.unit, FALSE, f.sort_order
FROM property_types t
CROSS JOIN (VALUES
    ('pets_allowed',     'Pets allowed',      'YES_NO', NULL,                                   NULL, 10),
    ('non_veg_allowed',  'Non-veg allowed',   'YES_NO', NULL,                                   NULL, 20),
    ('gated_community',  'Gated community',   'YES_NO', NULL,                                   NULL, 30),
    ('power_backup',     'Power backup',      'SELECT', 'None|Lifts & common areas|Full',       NULL, 40),
    ('water_supply',     'Water supply',      'SELECT', '24 hours|Municipal|Borewell|Both',     NULL, 50),
    ('notice_period',    'Notice period',     'NUMBER', NULL,                                   'months', 60)
) AS f (field_key, label, field_type, options, unit, sort_order)
WHERE t.division = 'RENTALS' AND t.category = 'RESIDENTIAL' AND t.has_rooms = TRUE;
