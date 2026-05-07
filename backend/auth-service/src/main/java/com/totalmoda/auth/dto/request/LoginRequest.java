package com.totalmoda.auth.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
@AllArgsConstructor
public class LoginRequest {

    @NotBlank(message = "Email es requerido")
    @Email(message = "Formato de email inválido")
    private String email;

    @NotBlank(message = "Contraseña es requerida")
    private String password;
}
