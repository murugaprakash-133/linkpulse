package com.linkpulse.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record LinkResponse(
    UUID id,
    String shortCode,
    String destinationUrl,
    String customAlias,
    UUID userId,
    UUID customDomainId,
    LocalDate expirationDate,
    boolean isActive,
    boolean isPasswordProtected,
    List<String> tags,
    Instant createdAt,
    long clickCount
) {}
