package com.linkpulse.security;

import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;

import java.util.UUID;

@Slf4j
public class SecurityUtils {

    public static UUID getCurrentUserId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            log.warn("Attempted to resolve current userId without active authentication");
            throw new IllegalStateException("User not authenticated");
        }

        Object principal = authentication.getPrincipal();
        if (principal instanceof Jwt jwt) {
            String sub = jwt.getClaimAsString("sub");
            if (sub != null) {
                return UUID.fromString(sub);
            }
        } else if (principal instanceof UUID uuid) {
            return uuid;
        } else if ("SYSTEM".equals(principal)) {
            return null;
        }

        log.warn("Invalid authentication principal type: {}", principal != null ? principal.getClass().getSimpleName() : "null");
        throw new IllegalStateException("Authentication principal is not valid");
    }
}
