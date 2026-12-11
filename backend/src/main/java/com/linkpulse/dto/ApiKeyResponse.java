package com.linkpulse.dto;

import java.time.Instant;
import java.util.UUID;

public record ApiKeyResponse(
    UUID id,
    UUID userId,
    String label,
    String maskedKey,
    Instant createdAt,
    Instant lastUsedAt,
    boolean revoked
) {}
