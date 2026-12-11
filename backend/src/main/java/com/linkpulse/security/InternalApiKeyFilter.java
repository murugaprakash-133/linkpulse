package com.linkpulse.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Slf4j
@Component
public class InternalApiKeyFilter extends OncePerRequestFilter {

    @Value("${linkpulse.internal-api-key}")
    private String expectedApiKey;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        String path = request.getRequestURI();
        if (path != null && (path.equals("/api/analytics/events") || path.endsWith("/api/analytics/events")) 
                && "POST".equalsIgnoreCase(request.getMethod())) {
            
            String requestApiKey = request.getHeader("X-LinkPulse-Internal-Key");
            if (expectedApiKey.equals(requestApiKey)) {
                UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                        "SYSTEM", null, List.of(new SimpleGrantedAuthority("ROLE_SYSTEM"))
                );
                SecurityContextHolder.getContext().setAuthentication(auth);
                log.debug("Authenticated internal SYSTEM call for {} {}", request.getMethod(), path);
            } else {
                log.warn("Rejected internal API call for {} {} from {}: invalid X-LinkPulse-Internal-Key",
                        request.getMethod(), path, request.getRemoteAddr());
                response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                response.setContentType("application/json");
                response.getWriter().write("{\"status\":401,\"message\":\"Invalid Internal API Key\",\"timestamp\":" + System.currentTimeMillis() + "}");
                return;
            }
        }

        filterChain.doFilter(request, response);
    }
}
