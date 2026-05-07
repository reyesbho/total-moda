CREATE TABLE auth.sessions (
    id          UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID            NOT NULL,
    jti         UUID            NOT NULL,
    issued_at   TIMESTAMPTZ     NOT NULL DEFAULT now(),
    expires_at  TIMESTAMPTZ     NOT NULL,
    revoked     BOOLEAN         NOT NULL DEFAULT FALSE,
    revoked_at  TIMESTAMPTZ,

    CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES auth.users (id) ON DELETE CASCADE,
    CONSTRAINT uq_sessions_jti  UNIQUE (jti),
    CONSTRAINT ck_sessions_revoked CHECK (
        (revoked = FALSE AND revoked_at IS NULL) OR
        (revoked = TRUE  AND revoked_at IS NOT NULL)
    )
);

CREATE INDEX idx_sessions_user_id ON auth.sessions (user_id);
CREATE INDEX idx_sessions_jti     ON auth.sessions (jti);
CREATE INDEX idx_sessions_active  ON auth.sessions (jti) WHERE revoked = FALSE;
