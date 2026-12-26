package com.team10.recipes.dto;

import com.team10.recipes.model.Notification;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;

public record NotificationEvent(NotificationResponse notification, long unreadCount) {

    public static NotificationEvent of(Notification notification, long unreadCount) {
        NotificationResponse response = NotificationResponse.from(notification);
        if (response.createdAt() == null) {
            response = new NotificationResponse(
                    response.id(),
                    response.type(),
                    response.message(),
                    response.targetType(),
                    response.targetId(),
                    response.read(),
                    OffsetDateTime.now(ZoneOffset.UTC)
            );
        }
        return new NotificationEvent(response, unreadCount);
    }
}
