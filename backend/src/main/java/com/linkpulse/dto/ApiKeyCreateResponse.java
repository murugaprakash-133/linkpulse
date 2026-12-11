package com.linkpulse.dto;

import java.time.Instant;
import java.util.UUID;

public record ApiKeyCreateResponse(
    UUID id,
    UUID userId,
    String label,
    String rawKey,
    Instant createdAt
) {}
