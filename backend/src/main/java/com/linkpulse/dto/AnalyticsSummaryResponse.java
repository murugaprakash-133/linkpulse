package com.linkpulse.dto;

import java.util.List;

public record AnalyticsSummaryResponse(
    long totalClicks,
    long uniqueVisitors,
    double clickThroughRate,
    String topCountry,
    List<TimeSeriesPoint> clicksOverTime,
    List<StatPoint> countriesBreakdown,
    List<StatPoint> deviceBreakdown,
    List<StatPoint> topReferrers
) {
    public record TimeSeriesPoint(String date, long clicks) {}
    public record StatPoint(String name, long value) {}
}
