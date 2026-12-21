package com.totalmoda.inventory.config;

import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.authorization.AuthorizationManager;
import org.springframework.security.authorization.AuthorizationManagers;
import org.springframework.security.authorization.AuthenticatedAuthorizationManager;
import org.springframework.security.web.access.intercept.RequestAuthorizationContext;

/**
 * Endpoints que solo deben invocar otros microservicios (p. ej. sales-service al completar o devolver
 * una venta), nunca un usuario desde el navegador.
 * <p>
 * Exige el header {@value #HEADER}: el gateway lo elimina de toda petición externa y los puertos de los
 * servicios no se publican fuera de la red de Docker, así que solo puede enviarlo un servicio interno.
 * El gateway, además, bloquea estas rutas (defensa en profundidad).
 */
public final class InternalCallAuthorization {

    public static final String HEADER = "X-Internal-Call";

    private InternalCallAuthorization() {}

    public static AuthorizationManager<RequestAuthorizationContext> authenticatedInternalCall() {
        AuthorizationManager<RequestAuthorizationContext> internalHeader = (authentication, context) ->
                new AuthorizationDecision("true".equals(context.getRequest().getHeader(HEADER)));
        return AuthorizationManagers.allOf(AuthenticatedAuthorizationManager.authenticated(), internalHeader);
    }
}
