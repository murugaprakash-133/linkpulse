package com.linkpulse.analytics;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "click_events")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ClickEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false)
    private UUID linkId;

    @Column(nullable = false, length = 15)
    private String shortCode;

    @Column(nullable = false, updatable = false)
    private Instant timestamp;

    @Column(nullable = false, length = 64)
    private String ipHash;

    @Column(length = 100)
    private String country;

    @Column(length = 100)
    private String city;

    @Column(length = 50)
    private String deviceType;

    @Column(length = 50)
    private String browser;

    @Column(length = 512)
    private String referrer;

    @Column(length = 1024)
    private String userAgent;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, Object> metadata;

    @PrePersist
    protected void onCreate() {
        if (timestamp == null) {
            timestamp = Instant.now();
        }
    }
}
