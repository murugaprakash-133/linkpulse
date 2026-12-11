package com.linkpulse.links;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.linkpulse.analytics.ClickEventRepository;
import com.linkpulse.domains.CustomDomain;
import com.linkpulse.domains.CustomDomainRepository;
import com.linkpulse.dto.LinkCreateRequest;
import com.linkpulse.dto.LinkResponse;
import com.linkpulse.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class LinkService {

    private final LinkRepository linkRepository;
    private final ClickEventRepository clickEventRepository;
    private final CustomDomainRepository customDomainRepository;
    private final StringRedisTemplate redisTemplate;
    private final PasswordEncoder passwordEncoder;
    private final ObjectMapper objectMapper;

    private static final String CHARS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    private static final int CODE_LENGTH = 7;
    private static final Duration DEFAULT_CACHE_TTL = Duration.ofHours(24);
    private final SecureRandom random = new SecureRandom();

    public static String buildCacheKey(String domainName, String shortCode) {
        String scope = (domainName == null || domainName.isBlank()) ? "default" : domainName.toLowerCase();
        return "link:" + scope + ":" + shortCode;
    }

    @Transactional
    public LinkResponse createLink(LinkCreateRequest request, UUID userId) {
        CustomDomain customDomain = resolveOwnedDomain(request.customDomainId(), userId);
        UUID domainId = customDomain != null ? customDomain.getId() : null;
        String domainName = customDomain != null ? customDomain.getDomainName() : null;

        String shortCode;
        String customAlias = null;
        if (request.customAlias() != null && !request.customAlias().isBlank()) {
            String alias = request.customAlias().trim();
            if (existsForScope(alias, domainId)) {
                log.warn("Custom alias collision for alias='{}' domainId={} by userId={}", alias, domainId, userId);
                throw new IllegalArgumentException("Custom alias is already in use");
            }
            shortCode = alias;
            customAlias = alias;
        } else {
            shortCode = generateUniqueShortCode(domainId);
        }

        if (request.isPasswordProtected() && (request.password() == null || request.password().isBlank())) {
            throw new IllegalArgumentException("Password is required when password protection is enabled");
        }

        String passwordHash = (request.isPasswordProtected() && request.password() != null && !request.password().isBlank())
                ? passwordEncoder.encode(request.password())
                : null;

        String title = (request.title() != null && !request.title().isBlank())
                ? request.title().trim()
                : deriveTitle(request.destinationUrl());

        Link link = Link.builder()
                .destinationUrl(request.destinationUrl())
                .shortCode(shortCode)
                .customAlias(customAlias)
                .title(title)
                .userId(userId)
                .customDomainId(domainId)
                .expirationDate(request.expirationDate())
                .isActive(true)
                .isPasswordProtected(request.isPasswordProtected())
                .passwordHash(passwordHash)
                .tags(request.tags())
                .build();

        Link savedEntity = linkRepository.save(link);
        syncCache(savedEntity, domainName);
        log.info("Created link id={} shortCode='{}' domain='{}' userId={}",
                savedEntity.getId(), savedEntity.getShortCode(), domainName != null ? domainName : "default", userId);

        return mapToResponse(savedEntity, 0L, domainName);
    }

    @Transactional(readOnly = true)
    public Page<LinkResponse> getLinks(UUID userId, Pageable pageable) {
        Page<Link> links = linkRepository.findByUserId(userId, pageable);
        Map<UUID, String> domainNames = loadUserDomainNames(userId);
        log.debug("Fetched {} links (page={}, size={}, total={}) for userId={}",
                links.getNumberOfElements(), pageable.getPageNumber(), pageable.getPageSize(),
                links.getTotalElements(), userId);
        return links.map(link -> {
            long clicks = clickEventRepository.countByLinkId(link.getId());
            String domainName = link.getCustomDomainId() != null ? domainNames.get(link.getCustomDomainId()) : null;
            return mapToResponse(link, clicks, domainName);
        });
    }

    @Transactional(readOnly = true)
    public LinkResponse getLink(UUID id, UUID userId) {
        Link link = linkRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Link not found"));
        if (!link.getUserId().equals(userId)) {
            log.warn("Unauthorized link access attempt for linkId={} by userId={}", id, userId);
            throw new AccessDeniedException("You do not own this link");
        }
        long clicks = clickEventRepository.countByLinkId(link.getId());
        String domainName = resolveDomainName(link.getCustomDomainId());
        log.debug("Fetched link id={} shortCode='{}' for userId={}", id, link.getShortCode(), userId);
        return mapToResponse(link, clicks, domainName);
    }

    @Transactional
    public LinkResponse updateLink(UUID id, LinkCreateRequest request, UUID userId) {
        Link link = linkRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Link not found"));
        if (!link.getUserId().equals(userId)) {
            log.warn("Unauthorized link update attempt for linkId={} by userId={}", id, userId);
            throw new AccessDeniedException("You do not own this link");
        }

        link.setDestinationUrl(request.destinationUrl());
        if (request.title() != null && !request.title().isBlank()) {
            link.setTitle(request.title().trim());
        } else if (link.getTitle() == null || link.getTitle().isBlank()) {
            link.setTitle(deriveTitle(request.destinationUrl()));
        }
        link.setExpirationDate(request.expirationDate());
        link.setPasswordProtected(request.isPasswordProtected());
        if (!request.isPasswordProtected()) {
            link.setPasswordHash(null);
        } else if (request.password() != null && !request.password().isBlank()) {
            link.setPasswordHash(passwordEncoder.encode(request.password()));
        } else if (link.getPasswordHash() == null) {
            throw new IllegalArgumentException("Password is required when enabling password protection");
        }
        link.setTags(request.tags());

        Link updated = linkRepository.save(link);
        String domainName = resolveDomainName(updated.getCustomDomainId());
        syncCache(updated, domainName);
        log.info("Updated link id={} shortCode='{}' active={} userId={}",
                updated.getId(), updated.getShortCode(), updated.isActive(), userId);

        long clicks = clickEventRepository.countByLinkId(updated.getId());
        return mapToResponse(updated, clicks, domainName);
    }

    @Transactional
    public void deleteLink(UUID id, UUID userId) {
        Link link = linkRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Link not found"));
        if (!link.getUserId().equals(userId)) {
            log.warn("Unauthorized link delete attempt for linkId={} by userId={}", id, userId);
            throw new AccessDeniedException("You do not own this link");
        }

        String domainName = resolveDomainName(link.getCustomDomainId());
        linkRepository.delete(link);
        evictCache(link.getShortCode(), domainName);
        log.info("Deleted link id={} shortCode='{}' userId={}", id, link.getShortCode(), userId);
    }

    @Transactional
    public LinkResponse toggleStatus(UUID id, UUID userId) {
        Link link = linkRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Link not found"));
        if (!link.getUserId().equals(userId)) {
            log.warn("Unauthorized link status toggle attempt for linkId={} by userId={}", id, userId);
            throw new AccessDeniedException("You do not own this link");
        }

        link.setActive(!link.isActive());
        Link updated = linkRepository.save(link);
        String domainName = resolveDomainName(updated.getCustomDomainId());
        syncCache(updated, domainName);
        log.info("Toggled link id={} shortCode='{}' active={} userId={}",
                updated.getId(), updated.getShortCode(), updated.isActive(), userId);

        long clicks = clickEventRepository.countByLinkId(updated.getId());
        return mapToResponse(updated, clicks, domainName);
    }

    @Transactional(readOnly = true)
    public List<LinkResponse> getAllLinksForExport(UUID userId) {
        List<Link> links = linkRepository.findAllByUserIdOrderByCreatedAtDesc(userId);
        Map<UUID, String> domainNames = loadUserDomainNames(userId);
        log.info("Exporting {} links for userId={}", links.size(), userId);
        return links.stream()
                .map(link -> {
                    long clicks = clickEventRepository.countByLinkId(link.getId());
                    String domainName = link.getCustomDomainId() != null ? domainNames.get(link.getCustomDomainId()) : null;
                    return mapToResponse(link, clicks, domainName);
                })
                .collect(Collectors.toList());
    }

    public String generateUniqueShortCode() {
        return generateUniqueShortCode(null);
    }

    public String generateUniqueShortCode(UUID customDomainId) {
        int maxRetries = 5;
        for (int i = 0; i < maxRetries; i++) {
            String code = generateRandomCode();
            if (!existsForScope(code, customDomainId)) {
                return code;
            }
        }
        throw new IllegalStateException("Failed to generate unique shortcode after " + maxRetries + " retries");
    }

    public void syncCache(Link link, String domainName) {
        String key = buildCacheKey(domainName, link.getShortCode());
        if (!link.isActive()) {
            redisTemplate.delete(key);
            return;
        }
        try {
            LinkCachePayload payload = new LinkCachePayload(
                    link.getId(),
                    link.getShortCode(),
                    link.getDestinationUrl(),
                    link.getExpirationDate(),
                    link.isActive(),
                    link.isPasswordProtected(),
                    link.getPasswordHash()
            );
            String json = objectMapper.writeValueAsString(payload);
            Duration ttl = DEFAULT_CACHE_TTL;
            if (link.getExpirationDate() != null) {
                Duration untilExpiry = Duration.between(
                        java.time.Instant.now(),
                        link.getExpirationDate().plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC)
                );
                if (!untilExpiry.isNegative() && !untilExpiry.isZero()) {
                    ttl = untilExpiry.compareTo(DEFAULT_CACHE_TTL) < 0 ? untilExpiry : DEFAULT_CACHE_TTL;
                } else {
                    redisTemplate.delete(key);
                    return;
                }
            }
            redisTemplate.opsForValue().set(key, json, ttl);
        } catch (JsonProcessingException e) {
            log.warn("Failed to serialize cache payload for shortCode='{}': {}", link.getShortCode(), e.getMessage());
        }
    }

    public void evictCache(String shortCode, String domainName) {
        redisTemplate.delete(buildCacheKey(domainName, shortCode));
    }

    private boolean existsForScope(String shortCode, UUID customDomainId) {
        if (customDomainId != null) {
            return linkRepository.existsByShortCodeAndCustomDomainId(shortCode, customDomainId);
        }
        return linkRepository.existsByShortCodeAndCustomDomainIdIsNull(shortCode);
    }

    private CustomDomain resolveOwnedDomain(UUID customDomainId, UUID userId) {
        if (customDomainId == null) {
            return null;
        }
        CustomDomain domain = customDomainRepository.findById(customDomainId)
                .orElseThrow(() -> new ResourceNotFoundException("Custom domain not found"));
        if (!domain.getUserId().equals(userId)) {
            throw new AccessDeniedException("You do not own this custom domain");
        }
        return domain;
    }

    private String resolveDomainName(UUID customDomainId) {
        if (customDomainId == null) {
            return null;
        }
        return customDomainRepository.findById(customDomainId)
                .map(CustomDomain::getDomainName)
                .orElse(null);
    }

    private Map<UUID, String> loadUserDomainNames(UUID userId) {
        return customDomainRepository.findByUserId(userId).stream()
                .collect(Collectors.toMap(CustomDomain::getId, CustomDomain::getDomainName));
    }

    private String generateRandomCode() {
        StringBuilder sb = new StringBuilder(CODE_LENGTH);
        for (int i = 0; i < CODE_LENGTH; i++) {
            sb.append(CHARS.charAt(random.nextInt(CHARS.length())));
        }
        return sb.toString();
    }

    private String deriveTitle(String destinationUrl) {
        if (destinationUrl == null || destinationUrl.isBlank()) {
            return "Link";
        }
        String stripped = destinationUrl.replaceFirst("^https?://(www\\.)?", "");
        int slash = stripped.indexOf('/');
        return slash > 0 ? stripped.substring(0, slash) : stripped;
    }

    private LinkResponse mapToResponse(Link link, long clickCount, String customDomainName) {
        return new LinkResponse(
                link.getId(),
                link.getShortCode(),
                link.getDestinationUrl(),
                link.getCustomAlias(),
                link.getTitle() != null ? link.getTitle() : deriveTitle(link.getDestinationUrl()),
                link.getUserId(),
                link.getCustomDomainId(),
                customDomainName,
                link.getExpirationDate(),
                link.isActive(),
                link.isPasswordProtected(),
                link.getTags(),
                link.getCreatedAt(),
                clickCount
        );
    }
}
