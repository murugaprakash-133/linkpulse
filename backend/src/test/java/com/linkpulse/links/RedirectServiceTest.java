package com.linkpulse.links;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.linkpulse.analytics.AnalyticsService;
import com.linkpulse.domains.CustomDomainRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class RedirectServiceTest {

    @Mock
    private LinkRepository linkRepository;

    @Mock
    private CustomDomainRepository customDomainRepository;

    @Mock
    private LinkService linkService;

    @Mock
    private AnalyticsService analyticsService;

    @Mock
    private StringRedisTemplate redisTemplate;

    @Mock
    private ValueOperations<String, String> valueOperations;

    @Spy
    private PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @Spy
    private ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

    @InjectMocks
    private RedirectService redirectService;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(redirectService, "frontendUrl", "http://localhost:3000");
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
    }

    @Test
    void testResolveRedirect_CacheHit() throws Exception {
        UUID linkId = UUID.randomUUID();
        LinkCachePayload payload = new LinkCachePayload(
                linkId, "abc1234", "https://example.com", null, true, false, null
        );
        String json = objectMapper.writeValueAsString(payload);
        when(valueOperations.get("link:default:abc1234")).thenReturn(json);

        RedirectService.ResolutionResult result = redirectService.resolveRedirect(
                "abc1234", "localhost:8080", "1.2.3.4", "Mozilla/5.0 Chrome/120", "https://google.com", "US"
        );

        assertEquals(RedirectService.ResolutionType.REDIRECT, result.type());
        assertEquals("https://example.com", result.targetUrl());
        verify(analyticsService, times(1)).recordRedirectClick(
                eq(linkId), eq("abc1234"), eq("1.2.3.4"), any(), any(), eq("US")
        );
    }

    @Test
    void testResolveRedirect_ExpiredRedirectsToNotFound() throws Exception {
        LinkCachePayload payload = new LinkCachePayload(
                UUID.randomUUID(), "old1", "https://example.com", LocalDate.now().minusDays(1), true, false, null
        );
        String json = objectMapper.writeValueAsString(payload);
        when(valueOperations.get("link:default:old1")).thenReturn(json);

        RedirectService.ResolutionResult result = redirectService.resolveRedirect(
                "old1", "localhost:8080", "1.2.3.4", "Mozilla/5.0", null, null
        );

        assertEquals(RedirectService.ResolutionType.NOT_FOUND, result.type());
        assertEquals("http://localhost:3000/not-found", result.targetUrl());
        verifyNoInteractions(analyticsService);
    }

    @Test
    void testResolveRedirect_PasswordProtectedAndVerify() throws Exception {
        UUID linkId = UUID.randomUUID();
        String hash = passwordEncoder.encode("open-sesame");
        LinkCachePayload payload = new LinkCachePayload(
                linkId, "secret1", "https://private.example.com", null, true, true, hash
        );
        String json = objectMapper.writeValueAsString(payload);
        when(valueOperations.get("link:default:secret1")).thenReturn(json);

        RedirectService.ResolutionResult result = redirectService.resolveRedirect(
                "secret1", "localhost:8080", "1.2.3.4", "Mozilla/5.0", null, null
        );

        assertEquals(RedirectService.ResolutionType.PASSWORD_REQUIRED, result.type());
        assertEquals("http://localhost:3000/unlock/secret1", result.targetUrl());

        assertThrows(IllegalArgumentException.class, () ->
                redirectService.verifyPasswordAndResolve("secret1", "wrong", null, "1.2.3.4", "ua", null, null)
        );

        String resolved = redirectService.verifyPasswordAndResolve(
                "secret1", "open-sesame", null, "1.2.3.4", "ua", null, null
        );
        assertEquals("https://private.example.com", resolved);
    }

    @Test
    void testResolveRedirect_DbFallbackWhenCacheMiss() {
        UUID linkId = UUID.randomUUID();
        when(valueOperations.get("link:default:miss123")).thenReturn(null);
        Link dbLink = Link.builder()
                .id(linkId)
                .shortCode("miss123")
                .destinationUrl("https://spring.io")
                .isActive(true)
                .isPasswordProtected(false)
                .build();
        when(linkRepository.findByShortCodeAndCustomDomainIdIsNull("miss123")).thenReturn(Optional.of(dbLink));

        RedirectService.ResolutionResult result = redirectService.resolveRedirect(
                "miss123", "localhost:8080", "1.2.3.4", "Mozilla/5.0", null, null
        );

        assertEquals(RedirectService.ResolutionType.REDIRECT, result.type());
        assertEquals("https://spring.io", result.targetUrl());
        verify(linkService, times(1)).syncCache(dbLink, null);
    }
}
