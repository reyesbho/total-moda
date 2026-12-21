package com.totalmoda.auth.dto.request;

import jakarta.validation.constraints.*;
import com.totalmoda.auth.validation.NotCompromisedPassword;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CreateUserRequest {

    @NotBlank(message = "Email es requerido")
    @Email(message = "Formato de email inválido")
    @Size(max = 150)
    private String email;

    @NotBlank(message = "Contraseña es requerida")
    @Size(min = 8, max = 100, message = "La contraseña debe tener entre 8 y 100 caracteres")
    @NotCompromisedPassword
    private String password;

    @NotBlank(message = "Nombre completo es requerido")
    @Size(max = 150)
    private String fullName;

    @NotBlank(message = "Rol es requerido")
    @Pattern(regexp = "ADMIN|CAJERO", message = "El rol debe ser ADMIN o CAJERO")
    private String role;
}
