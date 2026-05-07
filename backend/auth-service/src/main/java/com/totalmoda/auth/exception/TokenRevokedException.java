package com.totalmoda.auth.exception;

public class TokenRevokedException extends RuntimeException {

    public TokenRevokedException() {
        super("El token ha sido revocado");
    }

    public TokenRevokedException(String message) {
        super(message);
    }
}
