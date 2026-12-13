-- Extra fields can be offered as search filters on the website
ALTER TABLE property_type_fields ADD COLUMN filterable BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE property_type_fields SET filterable = TRUE
WHERE field_key IN ('pets_allowed', 'non_veg_allowed', 'gated_community', 'power_backup', 'water_supply');

-- speeds up "listings with this value" filters
CREATE INDEX idx_custom_values_key_value ON property_custom_values (field_key, lower(field_value));
