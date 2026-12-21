package com.totalmoda.image.exception;

import org.junit.jupiter.api.Test;
import org.springframework.core.MethodParameter;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.validation.BeanPropertyBindingResult;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.method.annotation.ExceptionHandlerMethodResolver;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void exceptionHandlerMappings_areNotAmbiguousWithTheBaseClass() {
        // Falla al arrancar la app si un @ExceptionHandler repite una excepción que ya maneja ResponseEntityExceptionHandler
        assertThatCode(() -> new ExceptionHandlerMethodResolver(GlobalExceptionHandler.class))
                .doesNotThrowAnyException();
    }

    @Test
    void validationErrors_return400WithFieldErrors() throws Exception {
        BeanPropertyBindingResult result = new BeanPropertyBindingResult(new Object(), "request");
        result.addError(new FieldError("request", "name", "must not be blank"));
        MethodParameter parameter = new MethodParameter(Object.class.getMethod("equals", Object.class), 0);

        ResponseEntity<Object> response = handler.handleException(
                new MethodArgumentNotValidException(parameter, result),
                new ServletWebRequest(new MockHttpServletRequest()));

        assertThat(response).isNotNull();
        assertThat(response.getStatusCode().value()).isEqualTo(400);
        ProblemDetail body = (ProblemDetail) response.getBody();
        assertThat(body).isNotNull();
        assertThat(body.getDetail()).isEqualTo("Validation failed");
        assertThat(body.getProperties()).containsEntry("errors", Map.of("name", "must not be blank"));
    }

    @Test
    void uploadTooLarge_returns413() throws Exception {
        ResponseEntity<Object> response = handler.handleException(
                new MaxUploadSizeExceededException(5L * 1024 * 1024),
                new ServletWebRequest(new MockHttpServletRequest()));

        assertThat(response).isNotNull();
        assertThat(response.getStatusCode().value()).isEqualTo(413);
    }
}
