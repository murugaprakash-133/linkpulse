package com.linkpulse.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record LinkCreateRequest(
    @NotBlank(message = "Destination URL is required")
    @Pattern(regexp = "^https?://.*", message = "Invalid URL format")
    String destinationUrl,
    
    String customAlias,
    
    UUID customDomainId,
    
    LocalDate expirationDate,
    
    boolean isPasswordProtected,
    
    String password,
    
    List<String> tags
) {}
