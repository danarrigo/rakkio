-- The Android app signs in through the normal Google flow in a browser tab.
-- It sends the SHA-256 of a secret it keeps; the callback hands the app a
-- short-lived code that only that secret can exchange for a session.
ALTER TABLE oauth_login_attempts
    ADD COLUMN mobile_challenge TEXT
        CHECK (mobile_challenge IS NULL OR (purpose = 'login' AND mobile_challenge ~ '^[A-Za-z0-9_-]{43}$'));

CREATE TABLE mobile_sign_in_handoffs (
    code_hash BYTEA PRIMARY KEY CHECK (octet_length(code_hash) = 32),
    challenge TEXT NOT NULL CHECK (challenge ~ '^[A-Za-z0-9_-]{43}$'),
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX mobile_sign_in_handoffs_expiry_idx ON mobile_sign_in_handoffs (expires_at);
