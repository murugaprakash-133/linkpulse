package com.linkpulse.config;

import com.linkpulse.dto.ApiKeyRequest;
import com.linkpulse.dto.ApiKeyResponse;
import com.linkpulse.dto.ApiKeyCreateResponse;
import com.linkpulse.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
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
        String rawKey = "lp_live_" + sb.toString();
        String hashedKey = hashKey(rawKey);

        ApiKey apiKey = ApiKey.builder()
                .userId(userId)
                .keyHash(hashedKey)
                .label(request.label())
                .revoked(false)
                .build();

        ApiKey saved = apiKeyRepository.save(apiKey);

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
        return keys.stream().map(key -> new ApiKeyResponse(
                key.getId(),
                key.getUserId(),
                key.getLabel(),
                "lp_live_••••" + (key.getKeyHash().length() >= 4 ? key.getKeyHash().substring(0, 4) : "xxxx") + "...",
                key.getCreatedAt(),
                key.getLastUsedAt(),
                key.isRevoked()
        )).collect(Collectors.toList());
    }

    @Transactional
    public void revokeKey(UUID id, UUID userId) {
        ApiKey apiKey = apiKeyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("API Key not found"));
        if (!apiKey.getUserId().equals(userId)) {
            throw new AccessDeniedException("You do not own this API key");
        }

        apiKey.setRevoked(true);
        apiKeyRepository.save(apiKey);
    }

    public String hashKey(String rawKey) {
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
