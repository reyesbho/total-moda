package com.totalmoda.auth.validation;

import com.totalmoda.auth.dto.request.CreateUserRequest;
import com.totalmoda.auth.dto.request.UpdateUserRequest;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class NotCompromisedPasswordTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    @ParameterizedTest
    @ValueSource(strings = {"Admin@TM2024", "Cajero@TM2024", "Cajero@1234", "secreto123", "clave_segura", "nueva_clave"})
    void rechazaContrasenasPublicadasAlCrearYActualizar(String password) {
        UpdateUserRequest update = new UpdateUserRequest(null, password, null, null);

        assertThat(passwordViolations(validator.validate(update))).isNotEmpty();
        assertThat(CompromisedPasswords.isCompromised(password)).isTrue();
    }

    @Test
    void aceptaContrasenaPropiaYCampoOmitido() {
        assertThat(passwordViolations(validator.validate(
                new UpdateUserRequest(null, "una-contraseña-propia", null, null)))).isEmpty();
        assertThat(passwordViolations(validator.validate(
                new UpdateUserRequest(null, null, null, null)))).isEmpty();
    }

    @Test
    void createUserRequestTambienValida() {
        CreateUserRequest create = new CreateUserRequest();
        create.setPassword("Cajero@TM2024");

        assertThat(passwordViolations(validator.validate(create))).isNotEmpty();
    }

    private static <T> List<ConstraintViolation<T>> passwordViolations(Set<ConstraintViolation<T>> all) {
        return all.stream()
                .filter(v -> v.getPropertyPath().toString().equals("password"))
                .filter(v -> v.getMessage().contains("pública"))
                .toList();
    }
}
