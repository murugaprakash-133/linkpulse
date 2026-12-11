package com.linkpulse.domains;

import com.linkpulse.dto.DomainRequest;
import com.linkpulse.dto.DomainResponse;
import com.linkpulse.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CustomDomainService {

    private final CustomDomainRepository customDomainRepository;

    @Transactional
    public DomainResponse addDomain(DomainRequest request, UUID userId) {
        String domainName = request.domainName().trim().toLowerCase();
        if (customDomainRepository.existsByDomainName(domainName)) {
            throw new IllegalArgumentException("Domain is already configured");
        }

        CustomDomain domain = CustomDomain.builder()
                .userId(userId)
                .domainName(domainName)
                .verificationStatus("Pending DNS")
                .build();

        CustomDomain saved = customDomainRepository.save(domain);
        return mapToResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<DomainResponse> getDomains(UUID userId) {
        List<CustomDomain> domains = customDomainRepository.findByUserId(userId);
        return domains.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Transactional
    public void deleteDomain(UUID id, UUID userId) {
        CustomDomain domain = customDomainRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Domain not found"));
        if (!domain.getUserId().equals(userId)) {
            throw new AccessDeniedException("You do not own this domain");
        }
        customDomainRepository.delete(domain);
    }

    private DomainResponse mapToResponse(CustomDomain domain) {
        return new DomainResponse(
                domain.getId(),
                domain.getUserId(),
                domain.getDomainName(),
                domain.getVerificationStatus(),
                domain.getCreatedAt()
        );
    }
}
