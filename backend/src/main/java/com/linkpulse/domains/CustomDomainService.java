package com.linkpulse.domains;

import com.linkpulse.dto.DomainRequest;
import com.linkpulse.dto.DomainResponse;
import com.linkpulse.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.naming.NamingEnumeration;
import javax.naming.NamingException;
import javax.naming.directory.Attribute;
import javax.naming.directory.Attributes;
import javax.naming.directory.DirContext;
import javax.naming.directory.InitialDirContext;
import java.time.Instant;
import java.util.Hashtable;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class CustomDomainService {

    private final CustomDomainRepository customDomainRepository;

    @Value("${linkpulse.redirect.cname-target:localhost}")
    private String cnameTarget;

    @Transactional
    public DomainResponse addDomain(DomainRequest request, UUID userId) {
        String domainName = normalizeDomain(request.domainName());
        if (domainName.isBlank() || !domainName.contains(".")) {
            throw new IllegalArgumentException("Please enter a valid domain name (e.g. go.example.com)");
        }
        if (customDomainRepository.existsByDomainName(domainName)) {
            log.warn("Duplicate custom domain registration attempt domain='{}' by userId={}", domainName, userId);
            throw new IllegalArgumentException("Domain is already configured");
        }

        String token = "linkpulse-verify=" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);

        CustomDomain domain = CustomDomain.builder()
                .userId(userId)
                .domainName(domainName)
                .verificationStatus("Pending DNS")
                .verificationToken(token)
                .build();

        CustomDomain saved = customDomainRepository.save(domain);
        log.info("Added custom domain id={} domain='{}' userId={}", saved.getId(), saved.getDomainName(), userId);
        return mapToResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<DomainResponse> getDomains(UUID userId) {
        List<CustomDomain> domains = customDomainRepository.findByUserId(userId);
        log.debug("Fetched {} custom domains for userId={}", domains.size(), userId);
        return domains.stream().map(this::mapToResponse).collect(Collectors.toList());
    }

    @Transactional
    public DomainResponse verifyDomain(UUID id, UUID userId) {
        CustomDomain domain = customDomainRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Domain not found"));
        if (!domain.getUserId().equals(userId)) {
            log.warn("Unauthorized custom domain verify attempt domainId={} by userId={}", id, userId);
            throw new AccessDeniedException("You do not own this domain");
        }

        if ("Active".equalsIgnoreCase(domain.getVerificationStatus())) {
            return mapToResponse(domain);
        }

        String expectedToken = domain.getVerificationToken();
        if (expectedToken == null || expectedToken.isBlank()) {
            expectedToken = "linkpulse-verify=" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
            domain.setVerificationToken(expectedToken);
        }

        String txtHost = "_linkpulse-verify." + domain.getDomainName();
        boolean verified = hasMatchingTxtRecord(txtHost, expectedToken)
                || hasMatchingTxtRecord(domain.getDomainName(), expectedToken);

        if (!verified) {
            log.info("DNS verification pending for domain='{}' txtHost='{}'", domain.getDomainName(), txtHost);
            throw new IllegalArgumentException(
                    "DNS TXT record not found yet at " + txtHost + ". Add TXT value '" + expectedToken + "' and retry after propagation."
            );
        }

        domain.setVerificationStatus("Active");
        domain.setVerifiedAt(Instant.now());
        CustomDomain updated = customDomainRepository.save(domain);
        log.info("Verified custom domain id={} domain='{}' userId={}", updated.getId(), updated.getDomainName(), userId);
        return mapToResponse(updated);
    }

    @Transactional
    public void deleteDomain(UUID id, UUID userId) {
        CustomDomain domain = customDomainRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Domain not found"));
        if (!domain.getUserId().equals(userId)) {
            log.warn("Unauthorized custom domain delete attempt domainId={} by userId={}", id, userId);
            throw new AccessDeniedException("You do not own this domain");
        }
        customDomainRepository.delete(domain);
        log.info("Deleted custom domain id={} domain='{}' userId={}", id, domain.getDomainName(), userId);
    }

    protected boolean hasMatchingTxtRecord(String host, String expectedToken) {
        Hashtable<String, String> env = new Hashtable<>();
        env.put("java.naming.factory.initial", "com.sun.jndi.dns.DnsContextFactory");
        env.put("com.sun.jndi.dns.timeout.initial", "3000");
        env.put("com.sun.jndi.dns.timeout.retries", "1");
        try {
            DirContext ctx = new InitialDirContext(env);
            Attributes attrs = ctx.getAttributes(host, new String[]{"TXT"});
            Attribute txtAttr = attrs.get("TXT");
            if (txtAttr == null) {
                return false;
            }
            NamingEnumeration<?> values = txtAttr.getAll();
            while (values.hasMore()) {
                String raw = String.valueOf(values.next()).replace("\"", "").trim();
                if (raw.contains(expectedToken)) {
                    return true;
                }
            }
        } catch (NamingException ex) {
            log.debug("DNS TXT lookup did not match for host='{}': {}", host, ex.getMessage());
        }
        return false;
    }

    private String normalizeDomain(String raw) {
        return raw.trim()
                .toLowerCase()
                .replaceFirst("^https?://", "")
                .replaceAll("/.*$", "")
                .replaceAll(":\\d+$", "");
    }

    private DomainResponse mapToResponse(CustomDomain domain) {
        return new DomainResponse(
                domain.getId(),
                domain.getUserId(),
                domain.getDomainName(),
                domain.getVerificationStatus(),
                domain.getVerificationToken(),
                cnameTarget,
                domain.getVerifiedAt(),
                domain.getCreatedAt()
        );
    }
}
