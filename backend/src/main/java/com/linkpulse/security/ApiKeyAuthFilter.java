package com.linkpulse.security;

import com.linkpulse.config.ApiKey;
import com.linkpulse.config.ApiKeyRepository;
import com.linkpulse.config.ApiKeyService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

/**
 * Authenticates programmatic API calls carrying X-API-Key: lp_live_...
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class ApiKeyAuthFilter extends OncePerRequestFilter {

    private static final String API_KEY_HEADER = "X-API-Key";
    private final ApiKeyRepository apiKeyRepository;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        String rawKey = request.getHeader(API_KEY_HEADER);
        if (rawKey != null && !rawKey.isBlank()
                && SecurityContextHolder.getContext().getAuthentication() == null) {

            String hashedKey = ApiKeyService.hashKey(rawKey.trim());
            Optional<ApiKey> match = apiKeyRepository.findByKeyHashAndRevokedFalse(hashedKey);

            if (match.isPresent()) {
                ApiKey apiKey = match.get();
                apiKey.setLastUsedAt(Instant.now());
                apiKeyRepository.save(apiKey);

                UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                        apiKey.getUserId(),
                        null,
                        List.of(new SimpleGrantedAuthority("ROLE_API_KEY"))
                );
                SecurityContextHolder.getContext().setAuthentication(auth);
                log.debug("Authenticated API key id={} userId={}", apiKey.getId(), apiKey.getUserId());
            } else {
                log.warn("Rejected invalid or revoked X-API-Key for {} {} from {}",
                        request.getMethod(), request.getRequestURI(), request.getRemoteAddr());
                response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                response.setContentType("application/json");
                response.getWriter().write("{\"status\":401,\"message\":\"Invalid or revoked API Key\",\"timestamp\":" + System.currentTimeMillis() + "}");
                return;
            }
        }

        filterChain.doFilter(request, response);
    }
}
