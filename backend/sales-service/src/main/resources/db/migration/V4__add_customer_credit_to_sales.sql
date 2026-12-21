-- Soporte de ventas a credito ("fiado"). customer_id es una referencia
-- cross-service (customers.customers en customer-service) sin FK fisica,
-- siguiendo el mismo patron de aislamiento de schema del resto del proyecto.
ALTER TABLE sales.sales
    ADD COLUMN customer_id   UUID,
    ADD COLUMN credit_amount NUMERIC(12, 2) CHECK (credit_amount IS NULL OR credit_amount >= 0);

CREATE INDEX idx_sales_customer ON sales.sales(customer_id) WHERE customer_id IS NOT NULL;
