package com.linkpulse.config;

import com.linkpulse.dto.ApiKeyCreateResponse;
import com.linkpulse.dto.ApiKeyRequest;
import com.linkpulse.dto.ApiKeyResponse;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
public class ApiKeyServiceTest {

    @Mock
    private ApiKeyRepository apiKeyRepository;

    @InjectMocks
    private ApiKeyService apiKeyService;

    @Test
    void testGenerateAndListKeys() {
        UUID userId = UUID.randomUUID();
        when(apiKeyRepository.save(any(ApiKey.class))).thenAnswer(inv -> {
            ApiKey k = inv.getArgument(0);
            k.setId(UUID.randomUUID());
            return k;
        });

        ApiKeyCreateResponse created = apiKeyService.generateKey(new ApiKeyRequest("CLI"), userId);
        assertTrue(created.rawKey().startsWith("lp_live_"));
        assertEquals("CLI", created.label());

        when(apiKeyRepository.findByUserId(userId)).thenReturn(List.of(
                ApiKey.builder()
                        .id(created.id())
                        .userId(userId)
                        .label("CLI")
                        .keyPrefix(created.rawKey().substring(0, 12))
                        .keyHash(ApiKeyService.hashKey(created.rawKey()))
                        .build()
        ));

        List<ApiKeyResponse> keys = apiKeyService.getKeys(userId);
        assertEquals(1, keys.size());
        assertTrue(keys.get(0).maskedKey().startsWith(created.rawKey().substring(0, 12)));
    }
}
