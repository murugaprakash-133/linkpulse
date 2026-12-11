package com.linkpulse.dto;

import jakarta.validation.constraints.NotBlank;

public record ApiKeyRequest(
    @NotBlank(message = "Label is required")
    String label
) {}
