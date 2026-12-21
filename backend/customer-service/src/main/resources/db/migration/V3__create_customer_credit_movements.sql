-- Ledger inmutable de movimientos de credito ("fiado"). Nunca se hace
-- UPDATE ni DELETE sobre estas filas, igual que inventory.inventory_entries.
CREATE TABLE customers.customer_credit_movements (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id    UUID NOT NULL,
    movement_type  VARCHAR(10) NOT NULL CHECK (movement_type IN ('CHARGE', 'PAYMENT', 'ADJUSTMENT')),
    -- CHARGE/PAYMENT siempre positivos (el signo lo aplica movement_type);
    -- ADJUSTMENT puede ser positivo o negativo (aumenta o condona deuda) pero no cero.
    amount         NUMERIC(12, 2) NOT NULL CHECK (
                       (movement_type IN ('CHARGE', 'PAYMENT') AND amount > 0)
                       OR (movement_type = 'ADJUSTMENT' AND amount <> 0)
                   ),
    sale_id        UUID,
    reference_note VARCHAR(500),
    created_by     UUID NOT NULL,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_credit_movements_customer ON customers.customer_credit_movements(customer_id);
CREATE INDEX idx_credit_movements_sale ON customers.customer_credit_movements(sale_id) WHERE sale_id IS NOT NULL;
CREATE INDEX idx_credit_movements_created_at ON customers.customer_credit_movements(created_at DESC);
