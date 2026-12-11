package com.linkpulse.dto;

import jakarta.validation.constraints.NotBlank;
import java.util.Map;

public record ClickEventRequest(
    @NotBlank(message = "LinkId is required")
    String linkId,
    @NotBlank(message = "Shortcode is required")
    String shortCode,
    String ipAddress,
    String country,
    String city,
    String deviceType,
    String browser,
    String referrer,
    String userAgent,
    Map<String, Object> metadata
) {}
