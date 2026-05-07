CREATE TABLE auth.roles (
    id          INTEGER         PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    name        VARCHAR(50)     NOT NULL,
    description VARCHAR(255),

    CONSTRAINT uq_roles_name UNIQUE (name),
    CONSTRAINT ck_roles_name CHECK (name IN ('ADMIN', 'CAJERO'))
);
