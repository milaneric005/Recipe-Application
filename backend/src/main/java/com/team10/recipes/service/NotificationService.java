package com.team10.recipes.service;

import com.team10.recipes.dto.NotificationEvent;
import com.team10.recipes.dto.NotificationResponse;
import com.team10.recipes.dto.UnreadCountResponse;
import com.team10.recipes.model.Notification;
import com.team10.recipes.model.NotificationTargetType;
import com.team10.recipes.model.NotificationType;
import com.team10.recipes.model.User;
import com.team10.recipes.repository.NotificationRepository;
import com.team10.recipes.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final NotificationStreamService streamService;

    public NotificationService(NotificationRepository notificationRepository, UserRepository userRepository,
                               NotificationStreamService streamService) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.streamService = streamService;
    }

    @Transactional
    public Notification notify(User user, NotificationType type, String message,
                               NotificationTargetType targetType, Long targetId) {
        Notification notification = new Notification();
        notification.setUser(user);
        notification.setType(type);
        notification.setMessage(message);
        notification.setTargetType(targetType);
        notification.setTargetId(targetId);
        Notification saved = notificationRepository.save(notification);
        Long userId = user.getId();
        afterCommit(() -> pushNotification(userId, saved));
        return saved;
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> getMine(String username) {
        User user = findUser(username);
        return notificationRepository.findByUser_IdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(NotificationResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public long countUnread(String username) {
        return notificationRepository.countByUser_IdAndReadFalse(findUser(username).getId());
    }

    @Transactional
    public NotificationResponse setRead(String username, Long notificationId, boolean read) {
        User user = findUser(username);
        Notification notification = notificationRepository.findByIdAndUser_Id(notificationId, user.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found"));
        notification.setRead(read);
        long unreadCount = notificationRepository.countByUser_IdAndReadFalse(user.getId());
        afterCommit(() -> pushUnreadCount(user.getId(), unreadCount));
        return NotificationResponse.from(notification);
    }

    @Transactional
    public long markAllRead(String username) {
        User user = findUser(username);
        notificationRepository.markAllReadByUserId(user.getId());
        long unreadCount = notificationRepository.countByUser_IdAndReadFalse(user.getId());
        afterCommit(() -> pushUnreadCount(user.getId(), unreadCount));
        return unreadCount;
    }

    @Transactional(readOnly = true)
    public SseEmitter subscribe(String username) {
        User user = findUser(username);
        return streamService.subscribe(user.getId(), notificationRepository.countByUser_IdAndReadFalse(user.getId()));
    }

    private void pushNotification(Long userId, Notification notification) {
        if (!streamService.isConnected(userId)) {
            return;
        }
        long unreadCount = notificationRepository.countByUser_IdAndReadFalse(userId);
        streamService.send(userId, NotificationStreamService.NOTIFICATION_EVENT,
                NotificationEvent.of(notification, unreadCount));
    }

    private void pushUnreadCount(Long userId, long unreadCount) {
        streamService.send(userId, NotificationStreamService.UNREAD_COUNT_EVENT, new UnreadCountResponse(unreadCount));
    }

    private void afterCommit(Runnable action) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            action.run();
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                action.run();
            }
        });
    }

    private User findUser(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
    }
}