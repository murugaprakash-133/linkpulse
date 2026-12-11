package com.linkpulse.analytics;

import com.linkpulse.dto.AnalyticsSummaryResponse;
import com.linkpulse.dto.ClickEventRequest;
import com.linkpulse.exception.ResourceNotFoundException;
import com.linkpulse.links.Link;
import com.linkpulse.links.LinkRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AnalyticsService {

    private final ClickEventRepository clickEventRepository;
    private final LinkRepository linkRepository;

    @Transactional
    public void logClickEvent(ClickEventRequest request) {
        UUID linkId = UUID.fromString(request.linkId());
        Link link = linkRepository.findById(linkId)
                .orElseThrow(() -> new ResourceNotFoundException("Link not found"));

        if (!link.isActive()) {
            throw new IllegalArgumentException("Link is inactive, cannot log click");
        }

        String hashedIp = hashIp(request.ipAddress());

        ClickEvent event = ClickEvent.builder()
                .linkId(linkId)
                .shortCode(request.shortCode())
                .timestamp(Instant.now())
                .ipHash(hashedIp)
                .country(request.country() != null ? request.country() : "Unknown")
                .city(request.city() != null ? request.city() : "Unknown")
                .deviceType(request.deviceType() != null ? request.deviceType() : "Desktop")
                .browser(request.browser() != null ? request.browser() : "Unknown")
                .referrer(request.referrer() != null && !request.referrer().isBlank() ? request.referrer() : "Direct")
                .userAgent(request.userAgent())
                .metadata(request.metadata())
                .build();

        clickEventRepository.save(event);
    }

    @Transactional(readOnly = true)
    public AnalyticsSummaryResponse getSummary(UUID linkId, UUID userId) {
        Link link = linkRepository.findById(linkId)
                .orElseThrow(() -> new ResourceNotFoundException("Link not found"));
        if (!link.getUserId().equals(userId)) {
            throw new AccessDeniedException("You do not own this link");
        }

        long totalClicks = clickEventRepository.countByLinkId(linkId);
        long uniqueVisitors = clickEventRepository.countUniqueVisitorsByLinkId(linkId);
        double ctr = totalClicks > 0 ? Math.round(((double) uniqueVisitors / totalClicks) * 100.0 * 10.0) / 10.0 : 0.0;
        String topCountry = clickEventRepository.findTopCountryByLinkId(linkId);
        if (topCountry == null) {
            topCountry = "None";
        }

        // Timeseries default range 30d
        Instant startDate = Instant.now().minus(30, ChronoUnit.DAYS);
        List<AnalyticsSummaryResponse.TimeSeriesPoint> timeseries = getTimeseriesStats(linkId, "30d");
        List<AnalyticsSummaryResponse.StatPoint> countries = getGeographyStats(linkId);
        List<AnalyticsSummaryResponse.StatPoint> devices = getDeviceStats(linkId);
        List<AnalyticsSummaryResponse.StatPoint> referrers = getReferrerStats(linkId);

        return new AnalyticsSummaryResponse(
                totalClicks,
                uniqueVisitors,
                ctr,
                topCountry,
                timeseries,
                countries,
                devices,
                referrers
        );
    }

    @Transactional(readOnly = true)
    public List<AnalyticsSummaryResponse.TimeSeriesPoint> getTimeseriesStats(UUID linkId, String range) {
        int days = 30;
        if ("7d".equalsIgnoreCase(range)) {
            days = 7;
        } else if ("90d".equalsIgnoreCase(range)) {
            days = 90;
        }
        Instant startDate = Instant.now().minus(days, ChronoUnit.DAYS);

        List<ClickEventRepository.TimeSeriesProjection> results = clickEventRepository.findTimeseriesStats(linkId, startDate);
        return results.stream()
                .map(p -> new AnalyticsSummaryResponse.TimeSeriesPoint(p.getDateStr(), p.getCount()))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<AnalyticsSummaryResponse.StatPoint> getGeographyStats(UUID linkId) {
        List<ClickEventRepository.KeyValueProjection> results = clickEventRepository.findGeographyStats(linkId);
        return results.stream()
                .map(p -> new AnalyticsSummaryResponse.StatPoint(p.getLabel(), p.getCount()))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<AnalyticsSummaryResponse.StatPoint> getDeviceStats(UUID linkId) {
        List<ClickEventRepository.KeyValueProjection> results = clickEventRepository.findDeviceStats(linkId);
        return results.stream()
                .map(p -> new AnalyticsSummaryResponse.StatPoint(p.getLabel(), p.getCount()))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<AnalyticsSummaryResponse.StatPoint> getReferrerStats(UUID linkId) {
        List<ClickEventRepository.KeyValueProjection> results = clickEventRepository.findReferrerStats(linkId);
        return results.stream()
                .map(p -> new AnalyticsSummaryResponse.StatPoint(p.getLabel(), p.getCount()))
                .collect(Collectors.toList());
    }

    private String hashIp(String ipAddress) {
        if (ipAddress == null || ipAddress.isBlank()) {
            return "anonymous";
        }
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(ipAddress.getBytes(StandardCharsets.UTF_8));
            StringBuilder hexString = new StringBuilder();
            for (byte b : hash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) hexString.append('0');
                hexString.append(hex);
            }
            return hexString.toString();
        } catch (NoSuchAlgorithmException e) {
            return String.valueOf(ipAddress.hashCode());
        }
    }
}
