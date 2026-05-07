package com.totalmoda.auth.dto.response;

public record TokenValidationResponse(
        boolean valid,
        String jti
) {
}
