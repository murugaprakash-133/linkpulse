package com.linkpulse.links;

import com.linkpulse.dto.PasswordVerifyRequest;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class RedirectController {

    private final RedirectService redirectService;

    @GetMapping("/{shortCode:[a-zA-Z0-9_-]{2,50}}")
    public ResponseEntity<Void> redirect(
            @PathVariable String shortCode,
            HttpServletRequest request
    ) {
        RedirectService.ResolutionResult result = redirectService.resolveRedirect(
                shortCode,
                request.getHeader("Host"),
                extractClientIp(request),
                request.getHeader("User-Agent"),
                request.getHeader("Referer"),
                request.getHeader("CF-IPCountry")
        );

        return ResponseEntity.status(HttpStatus.FOUND)
                .location(URI.create(result.targetUrl()))
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .build();
    }

    @PostMapping("/api/public/links/{shortCode}/verify-password")
    public ResponseEntity<Map<String, String>> verifyPassword(
            @PathVariable String shortCode,
            @Valid @RequestBody PasswordVerifyRequest body,
            HttpServletRequest request
    ) {
        String destinationUrl = redirectService.verifyPasswordAndResolve(
                shortCode,
                body.password(),
                body.domain(),
                extractClientIp(request),
                request.getHeader("User-Agent"),
                request.getHeader("Referer"),
                request.getHeader("CF-IPCountry")
        );
        return ResponseEntity.ok(Map.of("destinationUrl", destinationUrl));
    }

    private String extractClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        String realIp = request.getHeader("X-Real-IP");
        if (realIp != null && !realIp.isBlank()) {
            return realIp.trim();
        }
        return request.getRemoteAddr();
    }
}
