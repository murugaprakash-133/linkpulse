package com.linkpulse.links;

import com.linkpulse.dto.LinkCreateRequest;
import com.linkpulse.dto.LinkResponse;
import com.linkpulse.exception.ResourceNotFoundException;
import com.linkpulse.analytics.ClickEventRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class LinkService {

    private final LinkRepository linkRepository;
    private final ClickEventRepository clickEventRepository;
    private final StringRedisTemplate redisTemplate;

    private static final String CHARS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    private static final int CODE_LENGTH = 7;
    private final SecureRandom random = new SecureRandom();

    @Transactional
    public LinkResponse createLink(LinkCreateRequest request, UUID userId) {
        String shortCode;

        if (request.customAlias() != null && !request.customAlias().isBlank()) {
            String alias = request.customAlias().trim();
            if (linkRepository.existsByShortCode(alias)) {
                throw new IllegalArgumentException("Custom alias is already in use");
            }
            shortCode = alias;
        } else {
            shortCode = generateUniqueShortCode();
        }

        Link link = Link.builder()
                .destinationUrl(request.destinationUrl())
                .shortCode(shortCode)
                .customAlias(request.customAlias() != null && !request.customAlias().isBlank() ? request.customAlias().trim() : null)
                .userId(userId)
                .customDomainId(request.customDomainId())
                .expirationDate(request.expirationDate())
                .isActive(true)
                .isPasswordProtected(request.isPasswordProtected())
                .passwordHash(request.password() != null && !request.password().isBlank() ? request.password() : null) // simple hash or raw for placeholder
                .tags(request.tags())
                .build();

        Link savedEntity = linkRepository.save(link);

        // Sync mapping to Redis
        redisTemplate.opsForValue().set(savedEntity.getShortCode(), savedEntity.getDestinationUrl());

        return mapToResponse(savedEntity, 0L);
    }

    @Transactional(readOnly = true)
    public Page<LinkResponse> getLinks(UUID userId, Pageable pageable) {
        Page<Link> links = linkRepository.findByUserId(userId, pageable);
        return links.map(link -> {
            long clicks = clickEventRepository.countByLinkId(link.getId());
            return mapToResponse(link, clicks);
        });
    }

    @Transactional(readOnly = true)
    public LinkResponse getLink(UUID id, UUID userId) {
        Link link = linkRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Link not found"));
        if (!link.getUserId().equals(userId)) {
            throw new AccessDeniedException("You do not own this link");
        }
        long clicks = clickEventRepository.countByLinkId(link.getId());
        return mapToResponse(link, clicks);
    }

    @Transactional
    public LinkResponse updateLink(UUID id, LinkCreateRequest request, UUID userId) {
        Link link = linkRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Link not found"));
        if (!link.getUserId().equals(userId)) {
            throw new AccessDeniedException("You do not own this link");
        }

        link.setDestinationUrl(request.destinationUrl());
        link.setExpirationDate(request.expirationDate());
        link.setPasswordProtected(request.isPasswordProtected());
        if (request.password() != null && !request.password().isBlank()) {
            link.setPasswordHash(request.password());
        }
        link.setTags(request.tags());

        Link updated = linkRepository.save(link);

        // Update Redis mapping if active
        if (updated.isActive()) {
            redisTemplate.opsForValue().set(updated.getShortCode(), updated.getDestinationUrl());
        } else {
            redisTemplate.delete(updated.getShortCode());
        }

        long clicks = clickEventRepository.countByLinkId(updated.getId());
        return mapToResponse(updated, clicks);
    }

    @Transactional
    public void deleteLink(UUID id, UUID userId) {
        Link link = linkRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Link not found"));
        if (!link.getUserId().equals(userId)) {
            throw new AccessDeniedException("You do not own this link");
        }

        linkRepository.delete(link);
        redisTemplate.delete(link.getShortCode());
    }

    @Transactional
    public LinkResponse toggleStatus(UUID id, UUID userId) {
        Link link = linkRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Link not found"));
        if (!link.getUserId().equals(userId)) {
            throw new AccessDeniedException("You do not own this link");
        }

        link.setActive(!link.isActive());
        Link updated = linkRepository.save(link);

        if (updated.isActive()) {
            redisTemplate.opsForValue().set(updated.getShortCode(), updated.getDestinationUrl());
        } else {
            redisTemplate.delete(updated.getShortCode());
        }

        long clicks = clickEventRepository.countByLinkId(updated.getId());
        return mapToResponse(updated, clicks);
    }

    // Helper for collision checking
    public String generateUniqueShortCode() {
        int maxRetries = 5;
        for (int i = 0; i < maxRetries; i++) {
            String code = generateRandomCode();
            if (!linkRepository.existsByShortCode(code)) {
                return code;
            }
        }
        throw new IllegalStateException("Failed to generate unique shortcode after " + maxRetries + " retries");
    }

    private String generateRandomCode() {
        StringBuilder sb = new StringBuilder(CODE_LENGTH);
        for (int i = 0; i < CODE_LENGTH; i++) {
            sb.append(CHARS.charAt(random.nextInt(CHARS.length())));
        }
        return sb.toString();
    }

    private LinkResponse mapToResponse(Link link, long clickCount) {
        return new LinkResponse(
                link.getId(),
                link.getShortCode(),
                link.getDestinationUrl(),
                link.getCustomAlias(),
                link.getUserId(),
                link.getCustomDomainId(),
                link.getExpirationDate(),
                link.isActive(),
                link.isPasswordProtected(),
                link.getTags(),
                link.getCreatedAt(),
                clickCount
        );
    }
}
