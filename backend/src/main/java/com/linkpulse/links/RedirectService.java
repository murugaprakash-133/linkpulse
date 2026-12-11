package com.linkpulse.links;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.linkpulse.analytics.AnalyticsService;
import com.linkpulse.domains.CustomDomain;
import com.linkpulse.domains.CustomDomainRepository;
import com.linkpulse.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class RedirectService {

    private final LinkRepository linkRepository;
    private final CustomDomainRepository customDomainRepository;
    private final LinkService linkService;
    private final AnalyticsService analyticsService;
    private final StringRedisTemplate redisTemplate;
    private final PasswordEncoder passwordEncoder;
    private final ObjectMapper objectMapper;

    @Value("${linkpulse.frontend-url:http://localhost:3000}")
    private String frontendUrl;

    public enum ResolutionType {
        REDIRECT,
        PASSWORD_REQUIRED,
        NOT_FOUND
    }

    public record ResolutionResult(ResolutionType type, String targetUrl) {}

    public ResolutionResult resolveRedirect(
            String shortCode,
            String requestHost,
            String ipAddress,
            String userAgent,
            String referer,
            String country
    ) {
        String normalizedHost = stripPort(requestHost);
        Optional<CustomDomain> activeDomain = (normalizedHost != null && !normalizedHost.isBlank())
                ? customDomainRepository.findByDomainNameIgnoreCaseAndVerificationStatus(normalizedHost, "Active")
                : Optional.empty();

        String domainScope = activeDomain.map(CustomDomain::getDomainName).orElse(null);
        LinkCachePayload payload = loadFromCacheOrDb(shortCode, domainScope, activeDomain.orElse(null));

        if (payload == null || !payload.isActive() || isExpired(payload.expirationDate())) {
            log.info("Shortcode '{}' (domain='{}') not found, paused, or expired",
                    shortCode, domainScope != null ? domainScope : "default");
            return new ResolutionResult(ResolutionType.NOT_FOUND, frontendUrl + "/not-found");
        }

        if (payload.isPasswordProtected()) {
            String unlockUrl = frontendUrl + "/unlock/" + shortCode
                    + (domainScope != null ? "?domain=" + domainScope : "");
            log.info("Shortcode '{}' requires password unlock", shortCode);
            return new ResolutionResult(ResolutionType.PASSWORD_REQUIRED, unlockUrl);
        }

        analyticsService.recordRedirectClick(
                payload.linkId(),
                payload.shortCode(),
                ipAddress,
                userAgent,
                referer,
                country
        );

        return new ResolutionResult(ResolutionType.REDIRECT, payload.destinationUrl());
    }

    public String verifyPasswordAndResolve(
            String shortCode,
            String password,
            String domainParam,
            String ipAddress,
            String userAgent,
            String referer,
            String country
    ) {
        String cleanDomain = (domainParam != null && !domainParam.isBlank()) ? stripPort(domainParam) : null;
        Optional<CustomDomain> activeDomain = (cleanDomain != null)
                ? customDomainRepository.findByDomainNameIgnoreCaseAndVerificationStatus(cleanDomain, "Active")
                : Optional.empty();

        LinkCachePayload payload = loadFromCacheOrDb(shortCode, cleanDomain, activeDomain.orElse(null));

        if (payload == null || !payload.isActive() || isExpired(payload.expirationDate())) {
            throw new ResourceNotFoundException("Link not found or expired");
        }

        if (payload.isPasswordProtected()) {
            if (payload.passwordHash() == null || !passwordEncoder.matches(password, payload.passwordHash())) {
                log.warn("Invalid unlock password attempt for shortCode='{}'", shortCode);
                throw new IllegalArgumentException("Incorrect password");
            }
        }

        analyticsService.recordRedirectClick(
                payload.linkId(),
                payload.shortCode(),
                ipAddress,
                userAgent,
                referer,
                country
        );

        log.info("Unlocked password-protected shortCode='{}'", shortCode);
        return payload.destinationUrl();
    }

    private LinkCachePayload loadFromCacheOrDb(String shortCode, String domainScope, CustomDomain activeDomain) {
        String cacheKey = LinkService.buildCacheKey(domainScope, shortCode);
        try {
            String cached = redisTemplate.opsForValue().get(cacheKey);
            if (cached != null) {
                return objectMapper.readValue(cached, LinkCachePayload.class);
            }
        } catch (Exception ex) {
            log.warn("Redis read failed for key='{}': {}", cacheKey, ex.getMessage());
        }

        Optional<Link> dbMatch = (activeDomain != null)
                ? linkRepository.findByShortCodeAndCustomDomainId(shortCode, activeDomain.getId())
                : linkRepository.findByShortCodeAndCustomDomainIdIsNull(shortCode);

        if (dbMatch.isEmpty()) {
            return null;
        }

        Link link = dbMatch.get();
        linkService.syncCache(link, domainScope);

        return new LinkCachePayload(
                link.getId(),
                link.getShortCode(),
                link.getDestinationUrl(),
                link.getExpirationDate(),
                link.isActive(),
                link.isPasswordProtected(),
                link.getPasswordHash()
        );
    }

    private boolean isExpired(LocalDate expirationDate) {
        return expirationDate != null && expirationDate.isBefore(LocalDate.now());
    }

    private String stripPort(String host) {
        if (host == null) return null;
        return host.trim().toLowerCase().replaceAll(":\\d+$", "");
    }
}
