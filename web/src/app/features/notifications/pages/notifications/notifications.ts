import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../services/auth.service';
import { apiErrorMessage } from '../../../../shared/api-error';
import { AppNotification } from '../../../../shared/models/notification';
import {
  NOTIFICATION_TYPE_LABELS,
  notificationLink,
  notificationLinkParams,
} from '../../notification-link';
import { NotificationService } from '../../services/notification.service';

type Filter = 'ALL' | 'UNREAD';

@Component({
  selector: 'app-notifications',
  imports: [DatePipe, RouterLink],
  templateUrl: './notifications.html',
  styleUrl: './notifications.css',
})
export class Notifications {
  private readonly notificationService = inject(NotificationService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly notifications = signal<AppNotification[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly actionError = signal('');
  readonly busy = signal(false);

  readonly filter = signal<Filter>('ALL');
  readonly filters: { key: Filter; label: string }[] = [
    { key: 'ALL', label: 'All' },
    { key: 'UNREAD', label: 'Unread' },
  ];

  readonly unreadCount = computed(() => this.notifications().filter((n) => !n.read).length);

  readonly visibleNotifications = computed(() =>
    this.filter() === 'UNREAD' ? this.notifications().filter((n) => !n.read) : this.notifications(),
  );

  constructor() {
    this.load();
    this.notificationService.incoming$
      .pipe(takeUntilDestroyed())
      .subscribe((notification) =>
        this.notifications.update((list) =>
          list.some((n) => n.id === notification.id) ? list : [notification, ...list],
        ),
      );
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set('');
    this.notificationService.getMine().subscribe({
      next: (notifications) => {
        this.notifications.set(notifications);
        this.loading.set(false);
      },
      error: (err) => {
        this.notifications.set([]);
        this.loadError.set(apiErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  typeLabel(notification: AppNotification): string {
    return NOTIFICATION_TYPE_LABELS[notification.type];
  }

  link(notification: AppNotification): string | null {
    return notificationLink(notification, this.auth.currentUser()?.role === 'ADMIN');
  }

  linkParams(notification: AppNotification): { id: number } | null {
    return notificationLinkParams(notification);
  }

  open(notification: AppNotification): void {
    if (!notification.read) {
      this.notificationService.markRead(notification.id).subscribe({ error: () => undefined });
    }
  }

  openCard(notification: AppNotification): void {
    const url = this.link(notification);
    if (!url) {
      return;
    }
    this.open(notification);
    this.router.navigate([url], { queryParams: this.linkParams(notification) ?? {} });
  }

  toggleRead(notification: AppNotification): void {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.actionError.set('');
    const request = notification.read
      ? this.notificationService.markUnread(notification.id)
      : this.notificationService.markRead(notification.id);
    request.subscribe({
      next: (updated) => {
        this.notifications.update((list) => list.map((n) => (n.id === updated.id ? updated : n)));
        this.busy.set(false);
      },
      error: (err) => {
        this.actionError.set(apiErrorMessage(err));
        this.busy.set(false);
      },
    });
  }

  markAllRead(): void {
    if (this.busy() || this.unreadCount() === 0) {
      return;
    }
    this.busy.set(true);
    this.actionError.set('');
    this.notificationService.markAllRead().subscribe({
      next: () => {
        this.notifications.update((list) => list.map((n) => ({ ...n, read: true })));
        this.busy.set(false);
      },
      error: (err) => {
        this.actionError.set(apiErrorMessage(err));
        this.busy.set(false);
      },
    });
  }
}
