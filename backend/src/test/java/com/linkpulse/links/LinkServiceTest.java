package com.linkpulse.links;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.linkpulse.analytics.ClickEventRepository;
import com.linkpulse.domains.CustomDomainRepository;
import com.linkpulse.dto.LinkCreateRequest;
import com.linkpulse.dto.LinkResponse;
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

import java.time.Duration;
import java.util.ArrayList;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class LinkServiceTest {

    @Mock
    private LinkRepository linkRepository;

    @Mock
    private ClickEventRepository clickEventRepository;

    @Mock
    private CustomDomainRepository customDomainRepository;

    @Mock
    private StringRedisTemplate redisTemplate;

    @Mock
    private ValueOperations<String, String> valueOperations;

    @Spy
    private PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @Spy
    private ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();

    @InjectMocks
    private LinkService linkService;

    private UUID userId;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
    }

    @Test
    void testCreateLink_Success() {
        LinkCreateRequest request = new LinkCreateRequest(
                "https://google.com",
                null,
                null,
                null,
                null,
                false,
                null,
                new ArrayList<>()
        );

        when(linkRepository.existsByShortCodeAndCustomDomainIdIsNull(any(String.class))).thenReturn(false);
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(linkRepository.save(any(Link.class))).thenAnswer(invocation -> {
            Link l = invocation.getArgument(0);
            l.setId(UUID.randomUUID());
            return l;
        });

        LinkResponse response = linkService.createLink(request, userId);

        assertNotNull(response);
        assertNotNull(response.id());
        assertNotNull(response.shortCode());
        assertEquals(7, response.shortCode().length());
        assertEquals("https://google.com", response.destinationUrl());
        assertEquals("google.com", response.title());
        verify(valueOperations, times(1)).set(
                eq("link:default:" + response.shortCode()),
                contains("https://google.com"),
                any(Duration.class)
        );
    }

    @Test
    void testCreateLink_CollisionResolution() {
        LinkCreateRequest request = new LinkCreateRequest(
                "https://yahoo.com",
                null,
                "Yahoo Search",
                null,
                null,
                false,
                null,
                new ArrayList<>()
        );

        when(linkRepository.existsByShortCodeAndCustomDomainIdIsNull(any(String.class)))
                .thenReturn(true)
                .thenReturn(false);

        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(linkRepository.save(any(Link.class))).thenAnswer(invocation -> {
            Link l = invocation.getArgument(0);
            l.setId(UUID.randomUUID());
            return l;
        });

        LinkResponse response = linkService.createLink(request, userId);

        assertNotNull(response);
        assertNotNull(response.shortCode());
        assertEquals("Yahoo Search", response.title());
        verify(linkRepository, times(2)).existsByShortCodeAndCustomDomainIdIsNull(any(String.class));
        verify(valueOperations, times(1)).set(
                eq("link:default:" + response.shortCode()),
                contains("https://yahoo.com"),
                any(Duration.class)
        );
    }

    @Test
    void testCreateLink_CustomAliasAndPasswordHashed() {
        LinkCreateRequest request = new LinkCreateRequest(
                "https://github.com",
                "myalias",
                "GitHub",
                null,
                null,
                true,
                "secret123",
                new ArrayList<>()
        );

        when(linkRepository.existsByShortCodeAndCustomDomainIdIsNull("myalias")).thenReturn(false);
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(linkRepository.save(any(Link.class))).thenAnswer(invocation -> {
            Link l = invocation.getArgument(0);
            assertTrue(l.isPasswordProtected());
            assertNotEquals("secret123", l.getPasswordHash());
            assertTrue(passwordEncoder.matches("secret123", l.getPasswordHash()));
            l.setId(UUID.randomUUID());
            return l;
        });

        LinkResponse response = linkService.createLink(request, userId);

        assertNotNull(response);
        assertEquals("myalias", response.shortCode());
        assertTrue(response.isPasswordProtected());
        verify(valueOperations, times(1)).set(
                eq("link:default:myalias"),
                contains("https://github.com"),
                any(Duration.class)
        );
    }
}
