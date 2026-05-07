CREATE TABLE sales.sales (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cashier_id     UUID NOT NULL,
    payment_method VARCHAR(20) NOT NULL CHECK (payment_method IN ('CASH', 'CARD', 'TRANSFER', 'MIXED')),
    status         VARCHAR(20) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'COMPLETED', 'CANCELLED', 'RETURNED')),
    total_amount   NUMERIC(12, 2),
    notes          VARCHAR(500),
    completed_at   TIMESTAMPTZ,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_sales_cashier ON sales.sales(cashier_id);
CREATE INDEX idx_sales_status ON sales.sales(status);
CREATE INDEX idx_sales_created_at ON sales.sales(created_at DESC);
