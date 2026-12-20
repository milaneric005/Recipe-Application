package com.team10.recipes.controller;

import com.team10.recipes.dto.NotificationResponse;
import com.team10.recipes.dto.UnreadCountResponse;
import com.team10.recipes.service.JwtService;
import com.team10.recipes.service.NotificationService;
import io.jsonwebtoken.JwtException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;
    private final JwtService jwtService;

    public NotificationController(NotificationService notificationService, JwtService jwtService) {
        this.notificationService = notificationService;
        this.jwtService = jwtService;
    }

    @GetMapping
    public List<NotificationResponse> getMine(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        return notificationService.getMine(currentUsername(authHeader));
    }

    @GetMapping("/unread-count")
    public UnreadCountResponse getUnreadCount(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        return new UnreadCountResponse(notificationService.countUnread(currentUsername(authHeader)));
    }

    @PutMapping("/{id}/read")
    public NotificationResponse markRead(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id) {
        return notificationService.setRead(currentUsername(authHeader), id, true);
    }

    @PutMapping("/{id}/unread")
    public NotificationResponse markUnread(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id) {
        return notificationService.setRead(currentUsername(authHeader), id, false);
    }

    @PutMapping("/read-all")
    public UnreadCountResponse markAllRead(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        return new UnreadCountResponse(notificationService.markAllRead(currentUsername(authHeader)));
    }

    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public ResponseEntity<SseEmitter> stream(@RequestParam(value = "token", required = false) String token) {
        String authHeader = token == null || token.isBlank() ? null : "Bearer " + token;
        try {
            return ResponseEntity.ok(notificationService.subscribe(currentUsername(authHeader)));
        } catch (ResponseStatusException e) {
            return ResponseEntity.status(e.getStatusCode()).build();
        }
    }

    private String currentUsername(String authHeader) {
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Missing token");
        }
        try {
            return jwtService.extractUsername(authHeader.substring(7));
        } catch (JwtException | IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or expired token");
        }
    }
}
