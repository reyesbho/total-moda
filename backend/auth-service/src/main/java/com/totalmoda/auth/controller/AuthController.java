package com.totalmoda.auth.controller;

import com.totalmoda.auth.dto.request.LoginRequest;
import com.totalmoda.auth.dto.response.LoginResponse;
import com.totalmoda.auth.dto.response.TokenValidationResponse;
import com.totalmoda.auth.dto.response.UserResponse;
import com.totalmoda.auth.service.AuthService;
import com.totalmoda.auth.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final UserService userService;

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            return ResponseEntity.badRequest().build();
        }
        authService.logout(authorization.substring(7));
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/validate")
    public ResponseEntity<TokenValidationResponse> validate(@RequestParam UUID jti) {
        return ResponseEntity.ok(authService.validateJti(jti));
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> me(@RequestHeader("X-User-Id") String userId) {
        return ResponseEntity.ok(userService.getCurrentUser(userId));
    }
}
