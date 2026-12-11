package com.linkpulse.links;

import java.time.LocalDate;
import java.util.UUID;

public record LinkCachePayload(
    UUID linkId,
    String shortCode,
    String destinationUrl,
    LocalDate expirationDate,
    boolean isActive,
    boolean isPasswordProtected,
    String passwordHash
) {}
