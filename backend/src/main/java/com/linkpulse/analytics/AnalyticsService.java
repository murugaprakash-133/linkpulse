package com.linkpulse.analytics;

import com.linkpulse.dto.AnalyticsSummaryResponse;
import com.linkpulse.dto.ClickEventRequest;
import com.linkpulse.exception.ResourceNotFoundException;
import com.linkpulse.links.Link;
import com.linkpulse.links.LinkRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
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
            log.warn("Rejected click event for inactive linkId={} shortCode='{}'", linkId, request.shortCode());
            throw new IllegalArgumentException("Link is inactive, cannot log click");
        }

        persistClickEvent(
                linkId,
                request.shortCode(),
                request.ipAddress(),
                request.country(),
                request.city(),
                request.deviceType(),
                request.browser(),
                request.referrer(),
                request.userAgent(),
                request.metadata()
        );
    }

    @Async
    @Transactional
    public void recordRedirectClick(
            UUID linkId,
            String shortCode,
            String ipAddress,
            String userAgent,
            String referer,
            String country
    ) {
        try {
            persistClickEvent(
                    linkId,
                    shortCode,
                    ipAddress,
                    (country != null && !country.isBlank()) ? country : "Unknown",
                    "Unknown",
                    detectDeviceType(userAgent),
                    detectBrowser(userAgent),
                    normalizeReferrer(referer),
                    userAgent,
                    null
            );
        } catch (Exception ex) {
            log.error("Failed async click recording for linkId={} shortCode='{}': {}", linkId, shortCode, ex.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public AnalyticsSummaryResponse getWorkspaceOverview(UUID userId, String range) {
        long totalClicks = clickEventRepository.countByUserId(userId);
        long uniqueVisitors = clickEventRepository.countUniqueVisitorsByUserId(userId);
        double ctr = totalClicks > 0 ? Math.round(((double) uniqueVisitors / totalClicks) * 100.0 * 10.0) / 10.0 : 0.0;
        String topCountry = clickEventRepository.findTopCountryByUserId(userId);
        if (topCountry == null) {
            topCountry = "None";
        }

        Instant startDate = computeStartDate(range);
        List<AnalyticsSummaryResponse.TimeSeriesPoint> timeseries = clickEventRepository
                .findTimeseriesStatsByUserId(userId, startDate)
                .stream()
                .map(p -> new AnalyticsSummaryResponse.TimeSeriesPoint(p.getDateStr(), p.getCount()))
                .collect(Collectors.toList());

        List<AnalyticsSummaryResponse.StatPoint> countries = toStatPoints(clickEventRepository.findGeographyStatsByUserId(userId));
        List<AnalyticsSummaryResponse.StatPoint> devices = toStatPoints(clickEventRepository.findDeviceStatsByUserId(userId));
        List<AnalyticsSummaryResponse.StatPoint> referrers = toStatPoints(clickEventRepository.findReferrerStatsByUserId(userId));

        log.debug("Computed workspace analytics overview for userId={} range='{}': totalClicks={} uniqueVisitors={}",
                userId, range, totalClicks, uniqueVisitors);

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
    public AnalyticsSummaryResponse getSummary(UUID linkId, UUID userId) {
        Link link = linkRepository.findById(linkId)
                .orElseThrow(() -> new ResourceNotFoundException("Link not found"));
        if (!link.getUserId().equals(userId)) {
            log.warn("Unauthorized analytics summary access for linkId={} by userId={}", linkId, userId);
            throw new AccessDeniedException("You do not own this link");
        }

        long totalClicks = clickEventRepository.countByLinkId(linkId);
        long uniqueVisitors = clickEventRepository.countUniqueVisitorsByLinkId(linkId);
        double ctr = totalClicks > 0 ? Math.round(((double) uniqueVisitors / totalClicks) * 100.0 * 10.0) / 10.0 : 0.0;
        String topCountry = clickEventRepository.findTopCountryByLinkId(linkId);
        if (topCountry == null) {
            topCountry = "None";
        }

        List<AnalyticsSummaryResponse.TimeSeriesPoint> timeseries = getTimeseriesStats(linkId, "30d");
        List<AnalyticsSummaryResponse.StatPoint> countries = getGeographyStats(linkId);
        List<AnalyticsSummaryResponse.StatPoint> devices = getDeviceStats(linkId);
        List<AnalyticsSummaryResponse.StatPoint> referrers = getReferrerStats(linkId);

        log.debug("Computed analytics summary for linkId={} userId={}: totalClicks={} uniqueVisitors={} ctr={}",
                linkId, userId, totalClicks, uniqueVisitors, ctr);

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
        Instant startDate = computeStartDate(range);
        List<ClickEventRepository.TimeSeriesProjection> results = clickEventRepository.findTimeseriesStats(linkId, startDate);
        log.debug("Fetched {} timeseries points for linkId={} range='{}'", results.size(), linkId, range);
        return results.stream()
                .map(p -> new AnalyticsSummaryResponse.TimeSeriesPoint(p.getDateStr(), p.getCount()))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<AnalyticsSummaryResponse.StatPoint> getGeographyStats(UUID linkId) {
        List<AnalyticsSummaryResponse.StatPoint> stats = toStatPoints(clickEventRepository.findGeographyStats(linkId));
        log.debug("Fetched {} geography stat points for linkId={}", stats.size(), linkId);
        return stats;
    }

    @Transactional(readOnly = true)
    public List<AnalyticsSummaryResponse.StatPoint> getDeviceStats(UUID linkId) {
        List<AnalyticsSummaryResponse.StatPoint> stats = toStatPoints(clickEventRepository.findDeviceStats(linkId));
        log.debug("Fetched {} device stat points for linkId={}", stats.size(), linkId);
        return stats;
    }

    @Transactional(readOnly = true)
    public List<AnalyticsSummaryResponse.StatPoint> getReferrerStats(UUID linkId) {
        List<AnalyticsSummaryResponse.StatPoint> stats = toStatPoints(clickEventRepository.findReferrerStats(linkId));
        log.debug("Fetched {} referrer stat points for linkId={}", stats.size(), linkId);
        return stats;
    }

    private void persistClickEvent(
            UUID linkId,
            String shortCode,
            String ipAddress,
            String country,
            String city,
            String deviceType,
            String browser,
            String referrer,
            String userAgent,
            java.util.Map<String, Object> metadata
    ) {
        String hashedIp = hashIp(ipAddress);
        ClickEvent event = ClickEvent.builder()
                .linkId(linkId)
                .shortCode(shortCode)
                .timestamp(Instant.now())
                .ipHash(hashedIp)
                .country(country != null && !country.isBlank() ? country : "Unknown")
                .city(city != null && !city.isBlank() ? city : "Unknown")
                .deviceType(deviceType != null && !deviceType.isBlank() ? deviceType : "Desktop")
                .browser(browser != null && !browser.isBlank() ? browser : "Unknown")
                .referrer(referrer != null && !referrer.isBlank() ? referrer : "Direct")
                .userAgent(userAgent != null && userAgent.length() > 1024 ? userAgent.substring(0, 1024) : userAgent)
                .metadata(metadata)
                .build();

        clickEventRepository.save(event);
        log.info("Logged click event id={} linkId={} shortCode='{}' country='{}' device='{}' referrer='{}'",
                event.getId(), linkId, event.getShortCode(), event.getCountry(), event.getDeviceType(), event.getReferrer());
    }

    private Instant computeStartDate(String range) {
        int days = 30;
        if ("7d".equalsIgnoreCase(range)) {
            days = 7;
        } else if ("90d".equalsIgnoreCase(range)) {
            days = 90;
        }
        return Instant.now().minus(days, ChronoUnit.DAYS);
    }

    private List<AnalyticsSummaryResponse.StatPoint> toStatPoints(List<ClickEventRepository.KeyValueProjection> results) {
        return results.stream()
                .map(p -> new AnalyticsSummaryResponse.StatPoint(p.getLabel(), p.getCount()))
                .collect(Collectors.toList());
    }

    private String detectDeviceType(String userAgent) {
        if (userAgent == null || userAgent.isBlank()) return "Desktop";
        String ua = userAgent.toLowerCase(Locale.ROOT);
        if (ua.contains("ipad") || ua.contains("tablet")) return "Tablet";
        if (ua.contains("mobile") || ua.contains("iphone") || ua.contains("android")) return "Mobile";
        return "Desktop";
    }

    private String detectBrowser(String userAgent) {
        if (userAgent == null || userAgent.isBlank()) return "Unknown";
        String ua = userAgent.toLowerCase(Locale.ROOT);
        if (ua.contains("edg/")) return "Edge";
        if (ua.contains("chrome") && !ua.contains("edg/")) return "Chrome";
        if (ua.contains("firefox")) return "Firefox";
        if (ua.contains("safari") && !ua.contains("chrome")) return "Safari";
        return "Other";
    }

    private String normalizeReferrer(String referer) {
        if (referer == null || referer.isBlank()) return "Direct";
        try {
            URI uri = URI.create(referer.trim());
            String host = uri.getHost();
            if (host == null || host.isBlank()) return "Direct";
            String clean = host.toLowerCase(Locale.ROOT).replaceFirst("^www\\.", "");
            if (clean.contains("t.co") || clean.contains("twitter.com") || clean.contains("x.com")) return "Twitter / X";
            if (clean.contains("linkedin.com")) return "LinkedIn";
            return clean;
        } catch (Exception e) {
            return "Direct";
        }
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
