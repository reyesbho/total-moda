CREATE TABLE images.images (
    id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    url               VARCHAR(1000) NOT NULL,
    original_filename VARCHAR(500)  NOT NULL,
    stored_key        VARCHAR(1000) NOT NULL UNIQUE,
    content_type      VARCHAR(100)  NOT NULL,
    size_bytes        BIGINT        NOT NULL CHECK (size_bytes > 0),
    entity_type       VARCHAR(50)   NOT NULL,
    entity_id         UUID          NOT NULL,
    uploaded_by       UUID          NOT NULL,
    uploaded_at       TIMESTAMPTZ   NOT NULL DEFAULT now(),
    active            BOOLEAN       NOT NULL DEFAULT TRUE,
    deleted_at        TIMESTAMPTZ
);

CREATE INDEX idx_images_entity ON images.images (entity_type, entity_id) WHERE active = TRUE;
CREATE INDEX idx_images_uploaded_by ON images.images (uploaded_by);
