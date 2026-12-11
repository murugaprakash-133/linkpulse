package com.linkpulse.config;

import com.linkpulse.dto.ApiKeyCreateResponse;
import com.linkpulse.dto.ApiKeyRequest;
import com.linkpulse.dto.ApiKeyResponse;
import com.linkpulse.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class ApiKeyService {

    private final ApiKeyRepository apiKeyRepository;
    private final SecureRandom random = new SecureRandom();

    @Transactional
    public ApiKeyCreateResponse generateKey(ApiKeyRequest request, UUID userId) {
        String chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 32; i++) {
            sb.append(chars.charAt(random.nextInt(chars.length())));
        }
        String rawKey = "lp_live_" + sb;
        String hashedKey = hashKey(rawKey);
        String prefix = rawKey.substring(0, 12);

        ApiKey apiKey = ApiKey.builder()
                .userId(userId)
                .keyHash(hashedKey)
                .keyPrefix(prefix)
                .label(request.label().trim())
                .revoked(false)
                .build();

        ApiKey saved = apiKeyRepository.save(apiKey);
        log.info("Generated API key id={} label='{}' userId={}", saved.getId(), saved.getLabel(), userId);

        return new ApiKeyCreateResponse(
                saved.getId(),
                saved.getUserId(),
                saved.getLabel(),
                rawKey,
                saved.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public List<ApiKeyResponse> getKeys(UUID userId) {
        List<ApiKey> keys = apiKeyRepository.findByUserId(userId);
        log.debug("Fetched {} API keys for userId={}", keys.size(), userId);
        return keys.stream().map(key -> {
            String prefix = key.getKeyPrefix() != null ? key.getKeyPrefix() : "lp_live_";
            return new ApiKeyResponse(
                    key.getId(),
                    key.getUserId(),
                    key.getLabel(),
                    prefix + "••••••••••••••••",
                    key.getCreatedAt(),
                    key.getLastUsedAt(),
                    key.isRevoked()
            );
        }).collect(Collectors.toList());
    }

    @Transactional
    public void revokeKey(UUID id, UUID userId) {
        ApiKey apiKey = apiKeyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("API Key not found"));
        if (!apiKey.getUserId().equals(userId)) {
            log.warn("Unauthorized API key revoke attempt keyId={} by userId={}", id, userId);
            throw new AccessDeniedException("You do not own this API key");
        }

        apiKey.setRevoked(true);
        apiKeyRepository.save(apiKey);
        log.info("Revoked API key id={} label='{}' userId={}", id, apiKey.getLabel(), userId);
    }

    public static String hashKey(String rawKey) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(rawKey.getBytes(StandardCharsets.UTF_8));
            StringBuilder hexString = new StringBuilder();
            for (byte b : hash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) hexString.append('0');
                hexString.append(hex);
            }
            return hexString.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("Failed to hash API Key", e);
        }
    }
}
