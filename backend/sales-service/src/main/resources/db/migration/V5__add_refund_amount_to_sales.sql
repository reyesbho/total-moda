-- Monto en efectivo que debe reembolsarse al cliente al devolver una venta
-- a credito con abonos previos (ver SaleService.returnSale() y
-- CustomerCreditService.reverse() en customer-service).
ALTER TABLE sales.sales
    ADD COLUMN refund_amount NUMERIC(12, 2) CHECK (refund_amount IS NULL OR refund_amount >= 0);
