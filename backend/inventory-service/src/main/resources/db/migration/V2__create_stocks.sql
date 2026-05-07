CREATE TABLE inventory.stocks (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    variant_id UUID NOT NULL UNIQUE,
    quantity   INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    version    BIGINT NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_stocks_variant ON inventory.stocks(variant_id);
