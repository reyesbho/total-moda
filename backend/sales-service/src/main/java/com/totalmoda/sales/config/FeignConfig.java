package com.totalmoda.sales.config;

import feign.RequestInterceptor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

@Configuration
public class FeignConfig {

    @Bean
    public RequestInterceptor propagateHeaders() {
        return template -> {
            // Marca la llamada como interna: inventory y customer solo aceptan así los movimientos de
            // stock y de crédito de una venta (el gateway elimina este header de peticiones externas)
            template.header("X-Internal-Call", "true");
            var attrs = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attrs != null) {
                var request = attrs.getRequest();
                String userId = request.getHeader("X-User-Id");
                String role = request.getHeader("X-User-Role");
                String traceId = request.getHeader("X-Trace-Id");
                if (userId != null) template.header("X-User-Id", userId);
                if (role != null) template.header("X-User-Role", role);
                if (traceId != null) template.header("X-Trace-Id", traceId);
            }
        };
    }
}
