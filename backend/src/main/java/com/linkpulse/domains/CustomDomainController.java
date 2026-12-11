package com.linkpulse.domains;

import com.linkpulse.dto.DomainRequest;
import com.linkpulse.dto.DomainResponse;
import com.linkpulse.security.SecurityUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/domains")
@RequiredArgsConstructor
public class CustomDomainController {

    private final CustomDomainService customDomainService;

    @PostMapping
    public ResponseEntity<DomainResponse> addDomain(@Valid @RequestBody DomainRequest request) {
        UUID userId = SecurityUtils.getCurrentUserId();
        DomainResponse response = customDomainService.addDomain(request, userId);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<DomainResponse>> getDomains() {
        UUID userId = SecurityUtils.getCurrentUserId();
        List<DomainResponse> response = customDomainService.getDomains(userId);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/verify")
    public ResponseEntity<DomainResponse> verifyDomain(@PathVariable UUID id) {
        UUID userId = SecurityUtils.getCurrentUserId();
        DomainResponse response = customDomainService.verifyDomain(id, userId);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDomain(@PathVariable UUID id) {
        UUID userId = SecurityUtils.getCurrentUserId();
        customDomainService.deleteDomain(id, userId);
        return ResponseEntity.noContent().build();
    }
}
