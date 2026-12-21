package com.totalmoda.auth.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import com.totalmoda.auth.validation.NotCompromisedPassword;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class UpdateUserRequest {

    @Size(min = 1, max = 150)
    private String fullName;

    @Size(min = 8, max = 100, message = "La contraseña debe tener entre 8 y 100 caracteres")
    @NotCompromisedPassword
    private String password;

    @Pattern(regexp = "ADMIN|CAJERO", message = "El rol debe ser ADMIN o CAJERO")
    private String role;

    @Email(message = "Formato de email inválido")
    @Size(max = 150)
    private String email;
}
