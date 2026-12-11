package com.linkpulse.links;

import com.linkpulse.dto.LinkCreateRequest;
import com.linkpulse.dto.LinkResponse;
import com.linkpulse.analytics.ClickEventRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;

import java.util.ArrayList;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class LinkServiceTest {

    @Mock
    private LinkRepository linkRepository;

    @Mock
    private ClickEventRepository clickEventRepository;

    @Mock
    private StringRedisTemplate redisTemplate;

    @Mock
    private ValueOperations<String, String> valueOperations;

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
                false,
                null,
                new ArrayList<>()
        );

        when(linkRepository.existsByShortCode(any(String.class))).thenReturn(false);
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
        verify(valueOperations, times(1)).set(eq(response.shortCode()), eq("https://google.com"));
    }

    @Test
    void testCreateLink_CollisionResolution() {
        LinkCreateRequest request = new LinkCreateRequest(
                "https://yahoo.com",
                null,
                null,
                null,
                false,
                null,
                new ArrayList<>()
        );

        when(linkRepository.existsByShortCode(any(String.class)))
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
        verify(linkRepository, times(2)).existsByShortCode(any(String.class));
        verify(valueOperations, times(1)).set(eq(response.shortCode()), eq("https://yahoo.com"));
    }

    @Test
    void testCreateLink_CustomAlias_Success() {
        LinkCreateRequest request = new LinkCreateRequest(
                "https://github.com",
                "myalias",
                null,
                null,
                false,
                null,
                new ArrayList<>()
        );

        when(linkRepository.existsByShortCode("myalias")).thenReturn(false);
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        when(linkRepository.save(any(Link.class))).thenAnswer(invocation -> {
            Link l = invocation.getArgument(0);
            l.setId(UUID.randomUUID());
            return l;
        });

        LinkResponse response = linkService.createLink(request, userId);

        assertNotNull(response);
        assertEquals("myalias", response.shortCode());
        verify(valueOperations, times(1)).set(eq("myalias"), eq("https://github.com"));
    }
}
