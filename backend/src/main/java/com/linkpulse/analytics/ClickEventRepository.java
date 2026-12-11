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

    interface KeyValueProjection {
        String getLabel();
        Long getCount();
    }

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

    // Workspace-wide aggregate queries (across all links owned by userId)
    @Query(value = "SELECT COUNT(c.id) FROM click_events c JOIN links l ON c.link_id = l.id WHERE l.user_id = :userId", nativeQuery = true)
    Long countByUserId(@Param("userId") UUID userId);

    @Query(value = "SELECT COUNT(DISTINCT c.ip_hash) FROM click_events c JOIN links l ON c.link_id = l.id WHERE l.user_id = :userId", nativeQuery = true)
    Long countUniqueVisitorsByUserId(@Param("userId") UUID userId);

    @Query(value = "SELECT c.country FROM click_events c JOIN links l ON c.link_id = l.id WHERE l.user_id = :userId GROUP BY c.country ORDER BY COUNT(*) DESC LIMIT 1", nativeQuery = true)
    String findTopCountryByUserId(@Param("userId") UUID userId);

    @Query(value = "SELECT TO_CHAR(DATE_TRUNC('day', c.timestamp), 'YYYY-MM-DD') AS dateStr, COUNT(*) AS count " +
            "FROM click_events c JOIN links l ON c.link_id = l.id " +
            "WHERE l.user_id = :userId AND c.timestamp >= :startDate " +
            "GROUP BY DATE_TRUNC('day', c.timestamp) " +
            "ORDER BY DATE_TRUNC('day', c.timestamp) ASC", nativeQuery = true)
    List<TimeSeriesProjection> findTimeseriesStatsByUserId(@Param("userId") UUID userId, @Param("startDate") Instant startDate);

    @Query(value = "SELECT c.country AS label, COUNT(*) AS count " +
            "FROM click_events c JOIN links l ON c.link_id = l.id " +
            "WHERE l.user_id = :userId " +
            "GROUP BY c.country " +
            "ORDER BY count DESC", nativeQuery = true)
    List<KeyValueProjection> findGeographyStatsByUserId(@Param("userId") UUID userId);

    @Query(value = "SELECT c.device_type AS label, COUNT(*) AS count " +
            "FROM click_events c JOIN links l ON c.link_id = l.id " +
            "WHERE l.user_id = :userId " +
            "GROUP BY c.device_type " +
            "ORDER BY count DESC", nativeQuery = true)
    List<KeyValueProjection> findDeviceStatsByUserId(@Param("userId") UUID userId);

    @Query(value = "SELECT c.referrer AS label, COUNT(*) AS count " +
            "FROM click_events c JOIN links l ON c.link_id = l.id " +
            "WHERE l.user_id = :userId " +
            "GROUP BY c.referrer " +
            "ORDER BY count DESC", nativeQuery = true)
    List<KeyValueProjection> findReferrerStatsByUserId(@Param("userId") UUID userId);
}
