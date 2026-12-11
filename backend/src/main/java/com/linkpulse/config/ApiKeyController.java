package com.linkpulse.config;

import com.linkpulse.dto.ApiKeyRequest;
import com.linkpulse.dto.ApiKeyResponse;
import com.linkpulse.dto.ApiKeyCreateResponse;
import com.linkpulse.security.SecurityUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/keys")
@RequiredArgsConstructor
public class ApiKeyController {

    private final ApiKeyService apiKeyService;

    @PostMapping
    public ResponseEntity<ApiKeyCreateResponse> generateKey(@Valid @RequestBody ApiKeyRequest request) {
        UUID userId = SecurityUtils.getCurrentUserId();
        ApiKeyCreateResponse response = apiKeyService.generateKey(request, userId);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<ApiKeyResponse>> getKeys() {
        UUID userId = SecurityUtils.getCurrentUserId();
        List<ApiKeyResponse> response = apiKeyService.getKeys(userId);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> revokeKey(@PathVariable UUID id) {
        UUID userId = SecurityUtils.getCurrentUserId();
        apiKeyService.revokeKey(id, userId);
        return ResponseEntity.noContent().build();
    }
}
