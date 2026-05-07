package com.totalmoda.auth.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.totalmoda.auth.dto.request.LoginRequest;
import com.totalmoda.auth.dto.response.LoginResponse;
import com.totalmoda.auth.dto.response.TokenValidationResponse;
import com.totalmoda.auth.exception.GlobalExceptionHandler;
import com.totalmoda.auth.exception.InvalidCredentialsException;
import com.totalmoda.auth.service.AuthService;
import com.totalmoda.auth.service.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.security.servlet.SecurityAutoConfiguration;
import org.springframework.boot.autoconfigure.security.servlet.SecurityFilterAutoConfiguration;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.BDDMockito.given;
import static org.mockito.BDDMockito.willThrow;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(
        value = AuthController.class,
        excludeAutoConfiguration = {
                SecurityAutoConfiguration.class,
                SecurityFilterAutoConfiguration.class
        }
)
@Import(GlobalExceptionHandler.class)
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private AuthService authService;

    @MockBean
    private UserService userService;

    @Test
    void login_withValidRequest_returns200() throws Exception {
        LoginRequest request = new LoginRequest("admin@test.com", "Admin@123");
        LoginResponse response = new LoginResponse(
                "jwt.token.value",
                Instant.now().plusSeconds(86400),
                UUID.randomUUID().toString(),
                "ADMIN"
        );

        given(authService.login(any(LoginRequest.class))).willReturn(response);

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("jwt.token.value"))
                .andExpect(jsonPath("$.role").value("ADMIN"));
    }

    @Test
    void login_withInvalidEmail_returns422() throws Exception {
        LoginRequest request = new LoginRequest("not-an-email", "password123");

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.title").value("Datos inválidos"));
    }

    @Test
    void login_withBlankPassword_returns422() throws Exception {
        LoginRequest request = new LoginRequest("admin@test.com", "");

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void login_withWrongCredentials_returns401() throws Exception {
        LoginRequest request = new LoginRequest("admin@test.com", "wrongpass");

        given(authService.login(any(LoginRequest.class)))
                .willThrow(new InvalidCredentialsException());

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.title").value("Credenciales inválidas"));
    }

    @Test
    void validate_withJti_returns200() throws Exception {
        UUID jti = UUID.randomUUID();
        given(authService.validateJti(jti))
                .willReturn(new TokenValidationResponse(true, jti.toString()));

        mockMvc.perform(get("/api/v1/auth/validate").param("jti", jti.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(true));
    }

    @Test
    void logout_withoutAuthHeader_returns400() throws Exception {
        mockMvc.perform(post("/api/v1/auth/logout"))
                .andExpect(status().isBadRequest());
    }
}
