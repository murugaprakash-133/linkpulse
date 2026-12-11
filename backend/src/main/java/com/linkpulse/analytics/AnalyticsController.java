package com.linkpulse.analytics;

import com.linkpulse.dto.AnalyticsSummaryResponse;
import com.linkpulse.dto.ClickEventRequest;
import com.linkpulse.links.LinkService;
import com.linkpulse.security.SecurityUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/analytics")
@RequiredArgsConstructor
public class AnalyticsController {

    private final AnalyticsService analyticsService;
    private final LinkService linkService;

    @GetMapping("/overview")
    public ResponseEntity<AnalyticsSummaryResponse> getOverview(
            @RequestParam(defaultValue = "30d") String range
    ) {
        UUID userId = SecurityUtils.getCurrentUserId();
        AnalyticsSummaryResponse overview = analyticsService.getWorkspaceOverview(userId, range);
        return ResponseEntity.ok(overview);
    }

    @GetMapping("/links/{id}/summary")
    public ResponseEntity<AnalyticsSummaryResponse> getSummary(@PathVariable UUID id) {
        UUID userId = SecurityUtils.getCurrentUserId();
        AnalyticsSummaryResponse summary = analyticsService.getSummary(id, userId);
        return ResponseEntity.ok(summary);
    }

    @GetMapping("/links/{id}/timeseries")
    public ResponseEntity<List<AnalyticsSummaryResponse.TimeSeriesPoint>> getTimeseries(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "30d") String range
    ) {
        UUID userId = SecurityUtils.getCurrentUserId();
        linkService.getLink(id, userId);
        List<AnalyticsSummaryResponse.TimeSeriesPoint> points = analyticsService.getTimeseriesStats(id, range);
        return ResponseEntity.ok(points);
    }

    @GetMapping("/links/{id}/geography")
    public ResponseEntity<List<AnalyticsSummaryResponse.StatPoint>> getGeography(@PathVariable UUID id) {
        UUID userId = SecurityUtils.getCurrentUserId();
        linkService.getLink(id, userId);
        List<AnalyticsSummaryResponse.StatPoint> points = analyticsService.getGeographyStats(id);
        return ResponseEntity.ok(points);
    }

    @GetMapping("/links/{id}/devices")
    public ResponseEntity<List<AnalyticsSummaryResponse.StatPoint>> getDevices(@PathVariable UUID id) {
        UUID userId = SecurityUtils.getCurrentUserId();
        linkService.getLink(id, userId);
        List<AnalyticsSummaryResponse.StatPoint> points = analyticsService.getDeviceStats(id);
        return ResponseEntity.ok(points);
    }

    @GetMapping("/links/{id}/referrers")
    public ResponseEntity<List<AnalyticsSummaryResponse.StatPoint>> getReferrers(@PathVariable UUID id) {
        UUID userId = SecurityUtils.getCurrentUserId();
        linkService.getLink(id, userId);
        List<AnalyticsSummaryResponse.StatPoint> points = analyticsService.getReferrerStats(id);
        return ResponseEntity.ok(points);
    }

    @PostMapping("/events")
    public ResponseEntity<Void> logEvent(@Valid @RequestBody ClickEventRequest request) {
        analyticsService.logClickEvent(request);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }
}
