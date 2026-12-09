package com.totalmoda.customer.exception;

/**
 * Operación de crédito inválida en el estado actual del cliente
 * (ej. registrar un pago mayor al saldo pendiente, o sobre un cliente inactivo).
 */
public class InvalidCreditOperationException extends RuntimeException {
    public InvalidCreditOperationException(String message) {
        super(message);
    }
}
