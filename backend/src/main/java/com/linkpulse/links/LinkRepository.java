package com.linkpulse.links;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface LinkRepository extends JpaRepository<Link, UUID> {
    Optional<Link> findByShortCodeAndCustomDomainIdIsNull(String shortCode);
    Optional<Link> findByShortCodeAndCustomDomainId(String shortCode, UUID customDomainId);
    boolean existsByShortCodeAndCustomDomainIdIsNull(String shortCode);
    boolean existsByShortCodeAndCustomDomainId(String shortCode, UUID customDomainId);
    Page<Link> findByUserId(UUID userId, Pageable pageable);
    List<Link> findAllByUserIdOrderByCreatedAtDesc(UUID userId);
    Optional<Link> findByIdAndUserId(UUID id, UUID userId);
}
