package com.totalmoda.sales.config;

import feign.RequestTemplate;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import static org.assertj.core.api.Assertions.assertThat;

class FeignConfigTest {

    @AfterEach
    void clearRequestContext() {
        RequestContextHolder.resetRequestAttributes();
    }

    @Test
    void marksCallsAsInternal_andPropagatesIdentity() {
        MockHttpServletRequest incoming = new MockHttpServletRequest();
        incoming.addHeader("X-User-Id", "user-1");
        incoming.addHeader("X-User-Role", "CAJERO");
        RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(incoming));
        RequestTemplate template = new RequestTemplate();

        new FeignConfig().propagateHeaders().apply(template);

        assertThat(template.headers().get("X-Internal-Call")).containsExactly("true");
        assertThat(template.headers().get("X-User-Id")).containsExactly("user-1");
        assertThat(template.headers().get("X-User-Role")).containsExactly("CAJERO");
    }
}
