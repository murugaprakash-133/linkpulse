package com.linkpulse.links;

import com.linkpulse.dto.LinkCreateRequest;
import com.linkpulse.dto.LinkResponse;
import com.linkpulse.security.SecurityUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/links")
@RequiredArgsConstructor
public class LinkController {

    private final LinkService linkService;

    @PostMapping
    public ResponseEntity<LinkResponse> createLink(@Valid @RequestBody LinkCreateRequest request) {
        UUID userId = SecurityUtils.getCurrentUserId();
        LinkResponse response = linkService.createLink(request, userId);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<Page<LinkResponse>> getLinks(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String direction
    ) {
        UUID userId = SecurityUtils.getCurrentUserId();
        Sort.Direction dir = "asc".equalsIgnoreCase(direction) ? Sort.Direction.ASC : Sort.Direction.DESC;
        PageRequest pageRequest = PageRequest.of(page, size, Sort.by(dir, sortBy));
        Page<LinkResponse> response = linkService.getLinks(userId, pageRequest);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<LinkResponse> getLink(@PathVariable UUID id) {
        UUID userId = SecurityUtils.getCurrentUserId();
        LinkResponse response = linkService.getLink(id, userId);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}")
    public ResponseEntity<LinkResponse> updateLink(
            @PathVariable UUID id,
            @Valid @RequestBody LinkCreateRequest request
    ) {
        UUID userId = SecurityUtils.getCurrentUserId();
        LinkResponse response = linkService.updateLink(id, request, userId);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteLink(@PathVariable UUID id) {
        UUID userId = SecurityUtils.getCurrentUserId();
        linkService.deleteLink(id, userId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/toggle-status")
    public ResponseEntity<LinkResponse> toggleStatus(@PathVariable UUID id) {
        UUID userId = SecurityUtils.getCurrentUserId();
        LinkResponse response = linkService.toggleStatus(id, userId);
        return ResponseEntity.ok(response);
    }
}
