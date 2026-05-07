CREATE TABLE auth.users (
    id           UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id      INTEGER         NOT NULL,
    email        VARCHAR(150)    NOT NULL,
    password     VARCHAR(255)    NOT NULL,
    full_name    VARCHAR(150)    NOT NULL,
    active       BOOLEAN         NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMPTZ     NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ     NOT NULL DEFAULT now(),

    CONSTRAINT fk_users_role  FOREIGN KEY (role_id) REFERENCES auth.roles (id),
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT ck_users_email CHECK (email = lower(email))
);

CREATE INDEX idx_users_email ON auth.users (email);
CREATE INDEX idx_users_role  ON auth.users (role_id);
