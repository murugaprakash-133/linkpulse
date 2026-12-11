package com.linkpulse.analytics;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Repository
public interface ClickEventRepository extends JpaRepository<ClickEvent, UUID> {

    // Projection for simple key-value results
    interface KeyValueProjection {
        String getLabel();
        Long getCount();
    }

    // Projection for timeseries results
    interface TimeSeriesProjection {
        String getDateStr();
        Long getCount();
    }

    Long countByLinkId(UUID linkId);

    @Query("SELECT COUNT(DISTINCT c.ipHash) FROM ClickEvent c WHERE c.linkId = :linkId")
    Long countUniqueVisitorsByLinkId(@Param("linkId") UUID linkId);

    @Query(value = "SELECT country FROM click_events WHERE link_id = :linkId GROUP BY country ORDER BY COUNT(*) DESC LIMIT 1", nativeQuery = true)
    String findTopCountryByLinkId(@Param("linkId") UUID linkId);

    @Query(value = "SELECT TO_CHAR(DATE_TRUNC('day', timestamp), 'YYYY-MM-DD') AS dateStr, COUNT(*) AS count " +
            "FROM click_events " +
            "WHERE link_id = :linkId AND timestamp >= :startDate " +
            "GROUP BY DATE_TRUNC('day', timestamp) " +
            "ORDER BY DATE_TRUNC('day', timestamp) ASC", nativeQuery = true)
    List<TimeSeriesProjection> findTimeseriesStats(@Param("linkId") UUID linkId, @Param("startDate") Instant startDate);

    @Query(value = "SELECT country AS label, COUNT(*) AS count " +
            "FROM click_events " +
            "WHERE link_id = :linkId " +
            "GROUP BY country " +
            "ORDER BY count DESC", nativeQuery = true)
    List<KeyValueProjection> findGeographyStats(@Param("linkId") UUID linkId);

    @Query(value = "SELECT device_type AS label, COUNT(*) AS count " +
            "FROM click_events " +
            "WHERE link_id = :linkId " +
            "GROUP BY device_type " +
            "ORDER BY count DESC", nativeQuery = true)
    List<KeyValueProjection> findDeviceStats(@Param("linkId") UUID linkId);

    @Query(value = "SELECT referrer AS label, COUNT(*) AS count " +
            "FROM click_events " +
            "WHERE link_id = :linkId " +
            "GROUP BY referrer " +
            "ORDER BY count DESC", nativeQuery = true)
    List<KeyValueProjection> findReferrerStats(@Param("linkId") UUID linkId);
}
