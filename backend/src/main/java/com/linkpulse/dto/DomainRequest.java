package com.linkpulse.dto;

import jakarta.validation.constraints.NotBlank;

public record DomainRequest(
    @NotBlank(message = "Domain name is required")
    String domainName
) {}
