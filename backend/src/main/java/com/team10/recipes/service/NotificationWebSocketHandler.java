package com.team10.recipes.service;

import com.team10.recipes.dto.NotificationMessage;
import com.team10.recipes.dto.UnreadCountResponse;
import com.team10.recipes.repository.NotificationRepository;
import jakarta.websocket.Session;
import org.apache.tomcat.websocket.Constants;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.adapter.NativeWebSocketSession;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class NotificationWebSocketHandler extends TextWebSocketHandler {

    public static final String USER_ID_ATTRIBUTE = "userId";
    public static final String NOTIFICATION_EVENT = "notification";
    public static final String UNREAD_COUNT_EVENT = "unread-count";

    private static final long IDLE_TIMEOUT_MS = Duration.ofMinutes(30).toMillis();
    private static final int SEND_TIME_LIMIT_MS = 5000;
    private static final int SEND_BUFFER_LIMIT_BYTES = 64 * 1024;

    private final Map<Long, Map<String, WebSocketSession>> sessions = new ConcurrentHashMap<>();
    private final NotificationRepository notificationRepository;
    private final JsonMapper jsonMapper;

    public NotificationWebSocketHandler(NotificationRepository notificationRepository, JsonMapper jsonMapper) {
        this.notificationRepository = notificationRepository;
        this.jsonMapper = jsonMapper;
    }

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        Long userId = userIdOf(session);
        applyTimeouts(session);
        WebSocketSession safeSession = new ConcurrentWebSocketSessionDecorator(
                session, SEND_TIME_LIMIT_MS, SEND_BUFFER_LIMIT_BYTES);
        sessions.compute(userId, (id, userSessions) -> {
            Map<String, WebSocketSession> map = userSessions != null ? userSessions : new ConcurrentHashMap<>();
            map.put(safeSession.getId(), safeSession);
            return map;
        });
        long unreadCount = notificationRepository.countByUser_IdAndReadFalse(userId);
        send(userId, safeSession, toMessage(UNREAD_COUNT_EVENT, new UnreadCountResponse(unreadCount)));
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        remove(userIdOf(session), session);
    }

    public boolean isConnected(Long userId) {
        return sessions.containsKey(userId);
    }

    public void send(Long userId, String type, Object data) {
        Map<String, WebSocketSession> userSessions = sessions.get(userId);
        if (userSessions == null) {
            return;
        }
        TextMessage message = toMessage(type, data);
        for (WebSocketSession session : userSessions.values()) {
            send(userId, session, message);
        }
    }

    private void send(Long userId, WebSocketSession session, TextMessage message) {
        try {
            session.sendMessage(message);
        } catch (IOException | RuntimeException e) {
            remove(userId, session);
            close(session);
        }
    }

    private void close(WebSocketSession session) {
        try {
            session.close(CloseStatus.SESSION_NOT_RELIABLE);
        } catch (IOException | RuntimeException ignored) {
        }
    }

    private void remove(Long userId, WebSocketSession session) {
        sessions.computeIfPresent(userId, (id, userSessions) -> {
            userSessions.remove(session.getId());
            return userSessions.isEmpty() ? null : userSessions;
        });
    }

    private void applyTimeouts(WebSocketSession session) {
        if (session instanceof NativeWebSocketSession nativeSession) {
            Session standardSession = nativeSession.getNativeSession(Session.class);
            if (standardSession != null) {
                standardSession.setMaxIdleTimeout(IDLE_TIMEOUT_MS);
                standardSession.getUserProperties()
                        .put(Constants.BLOCKING_SEND_TIMEOUT_PROPERTY, (long) SEND_TIME_LIMIT_MS);
            }
        }
    }

    private TextMessage toMessage(String type, Object data) {
        return new TextMessage(jsonMapper.writeValueAsString(new NotificationMessage(type, data)));
    }

    private Long userIdOf(WebSocketSession session) {
        return (Long) session.getAttributes().get(USER_ID_ATTRIBUTE);
    }
}
