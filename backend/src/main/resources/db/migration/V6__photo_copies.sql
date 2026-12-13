-- Copies of uploaded photo originals, used only where the server's disk is wiped on restart
-- (Render free plan: app.storage.db-copy=true). Empty and unused elsewhere.
CREATE TABLE stored_photos (
    path        VARCHAR(300) PRIMARY KEY,
    data        BYTEA        NOT NULL,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
