-- Soporta la reversa de un CHARGE cuando se devuelve una venta a credito
-- (ver CustomerCreditService.reverse()). REVERSAL exige amount > 0, igual
-- que CHARGE/PAYMENT.
ALTER TABLE customers.customer_credit_movements
    DROP CONSTRAINT customer_credit_movements_movement_type_check;

ALTER TABLE customers.customer_credit_movements
    ADD CONSTRAINT customer_credit_movements_movement_type_check
        CHECK (movement_type IN ('CHARGE', 'PAYMENT', 'ADJUSTMENT', 'REVERSAL'));

-- El CHECK compuesto (movement_type + amount) de V3 fue declarado inline sin
-- nombre explícito, así que Postgres lo autonombró a nivel de tabla (no de
-- columna) como "customer_credit_movements_check" — verificado contra una
-- instancia real antes de escribir esta migración.
ALTER TABLE customers.customer_credit_movements
    DROP CONSTRAINT customer_credit_movements_check;

ALTER TABLE customers.customer_credit_movements
    ADD CONSTRAINT customer_credit_movements_amount_check
        CHECK (
            (movement_type IN ('CHARGE', 'PAYMENT', 'REVERSAL') AND amount > 0)
            OR (movement_type = 'ADJUSTMENT' AND amount <> 0)
        );
