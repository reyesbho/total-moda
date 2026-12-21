package com.totalmoda.customer.dto.response;

import java.math.BigDecimal;
import java.util.UUID;

/**
 * reversedAmount: parte del cargo original que se anula del saldo del cliente
 *   (min(amount solicitado, saldo actual)).
 * refundAmount: parte que el cliente ya había pagado y que la tienda debe
 *   reembolsar en efectivo — no toca el ledger de crédito, es una acción de
 *   caja que sales-service persiste en Sale.refundAmount.
 * movementId: null cuando reversedAmount es 0 (no se crea movimiento porque
 *   el CHECK de amount > 0 lo impide — no queda nada que anular en el ledger).
 */
public record CreditReversalResponse(
        UUID customerId,
        UUID saleId,
        BigDecimal reversedAmount,
        BigDecimal refundAmount,
        BigDecimal newBalance,
        UUID movementId
) {
}
