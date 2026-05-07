package com.totalmoda.image.filter;

import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.MDC;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.Optional;
import java.util.UUID;

/**
 * Runs at highest precedence so that traceId and userId are available in MDC
 * for every log line written during request processing.
 * If no X-Trace-Id header is present (direct calls bypassing the gateway),
 * a short random id is generated to allow log correlation within the request.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class MdcTraceFilter implements Filter {

    public static final String TRACE_ID_HEADER = "X-Trace-Id";

    @Override
    public void doFilter(ServletRequest req, ServletResponse res, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest request = (HttpServletRequest) req;

        String traceId = Optional.ofNullable(request.getHeader(TRACE_ID_HEADER))
                .orElse(UUID.randomUUID().toString().substring(0, 8));
        String userId = request.getHeader("X-User-Id");

        MDC.put("traceId", traceId);
        if (userId != null) MDC.put("userId", userId);

        try {
            ((HttpServletResponse) res).setHeader(TRACE_ID_HEADER, traceId);
            chain.doFilter(req, res);
        } finally {
            MDC.clear();
        }
    }
}
