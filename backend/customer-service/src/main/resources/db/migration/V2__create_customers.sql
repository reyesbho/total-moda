CREATE TABLE customers.customers (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name       VARCHAR(200) NOT NULL,
    document_id     VARCHAR(30) UNIQUE,
    phone           VARCHAR(30),
    email           VARCHAR(150),
    active          BOOLEAN NOT NULL DEFAULT true,
    credit_limit    NUMERIC(12, 2) CHECK (credit_limit IS NULL OR credit_limit >= 0),
    current_balance NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (current_balance >= 0),
    version         BIGINT NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_customers_full_name ON customers.customers(full_name);
CREATE INDEX idx_customers_active ON customers.customers(active);
