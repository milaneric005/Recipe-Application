package com.team10.recipes.service;

import com.team10.recipes.model.NotificationTargetType;
import com.team10.recipes.model.NotificationType;
import com.team10.recipes.model.UserIngredient;
import com.team10.recipes.repository.UserIngredientRepository;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

// Sends a notification one week before an ingredient in the user's list expires.
// Every item gets the notification only once (expiry_notified_at).
@Service
public class ExpiryReminderService {

    private static final int DAYS_BEFORE = 7;
    private static final DateTimeFormatter DATE_FORMAT = DateTimeFormatter.ofPattern("dd.MM.yyyy.");

    private final UserIngredientRepository userIngredientRepository;
    private final NotificationService notificationService;

    public ExpiryReminderService(UserIngredientRepository userIngredientRepository,
                                 NotificationService notificationService) {
        this.userIngredientRepository = userIngredientRepository;
        this.notificationService = notificationService;
    }

    // Once when the backend starts, so the demo does not have to wait until the morning
    @EventListener(ApplicationReadyEvent.class)
    public void checkOnStartup() {
        checkExpiringIngredients();
    }

    // Every day at the time from app.reminders.expiry-cron (default 08:00)
    @Scheduled(cron = "${app.reminders.expiry-cron:0 0 8 * * *}")
    @Transactional
    public void checkExpiringIngredients() {
        LocalDate today = LocalDate.now();
        List<UserIngredient> expiring =
                userIngredientRepository.findExpiringNotNotified(today, today.plusDays(DAYS_BEFORE));

        OffsetDateTime now = OffsetDateTime.now();
        for (UserIngredient item : expiring) {
            String message = "\"" + item.getIngredient().getName() + "\" in your ingredients expires on "
                    + item.getExpiryDate().format(DATE_FORMAT) + ".";
            notificationService.notify(item.getUser(), NotificationType.INGREDIENT_EXPIRY, message,
                    NotificationTargetType.USER_INGREDIENT, item.getId());
            item.setExpiryNotifiedAt(now);
            userIngredientRepository.save(item);
        }
    }
}