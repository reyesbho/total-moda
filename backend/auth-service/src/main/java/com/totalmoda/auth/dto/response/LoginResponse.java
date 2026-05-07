package com.totalmoda.auth.dto.response;

import java.time.Instant;

public record LoginResponse(
        String token,
        Instant expiresAt,
        String userId,
        String role
) {
}
