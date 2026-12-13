-- What the customer is looking for, and consent recorded at sign-up (India DPDP Act 2023)
ALTER TABLE users ADD COLUMN interest VARCHAR(10);
ALTER TABLE users ADD COLUMN consent_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN whatsapp_opt_in BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD CONSTRAINT ck_users_interest CHECK (interest IS NULL OR interest IN ('BUY', 'RENT', 'SELL', 'LET_OUT'));
