package com.totalmoda.auth.validation;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;

/** Rechaza contraseñas publicadas en el repositorio. {@code null} es válido (campo opcional). */
@Documented
@Constraint(validatedBy = NotCompromisedPassword.Validator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
public @interface NotCompromisedPassword {

    String message() default "Esta contraseña es pública (aparece en la documentación del proyecto); elige otra";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    class Validator implements ConstraintValidator<NotCompromisedPassword, String> {
        @Override
        public boolean isValid(String value, ConstraintValidatorContext context) {
            return !CompromisedPasswords.isCompromised(value);
        }
    }
}
