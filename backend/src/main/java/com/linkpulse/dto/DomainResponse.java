package com.linkpulse.dto;

import java.time.Instant;
import java.util.UUID;

public record DomainResponse(
    UUID id,
    UUID userId,
    String domainName,
    String verificationStatus,
    String verificationToken,
    String cnameTarget,
    Instant verifiedAt,
    Instant createdAt
) {}
