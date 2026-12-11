package com.linkpulse.domains;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CustomDomainRepository extends JpaRepository<CustomDomain, UUID> {
    List<CustomDomain> findByUserId(UUID userId);
    Optional<CustomDomain> findByIdAndUserId(UUID id, UUID userId);
    Optional<CustomDomain> findByDomainNameIgnoreCaseAndVerificationStatus(String domainName, String verificationStatus);
    boolean existsByDomainName(String domainName);
}
