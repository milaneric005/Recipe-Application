import { Component, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { AuthService } from '../../../../services/auth.service';
import { AppNotification } from '../../../../shared/models/notification';
import {
  NOTIFICATION_TYPE_LABELS,
  notificationLink,
  notificationLinkParams,
} from '../../notification-link';
import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-notification-toast',
  templateUrl: './notification-toast.html',
  styleUrl: './notification-toast.css',
})
export class NotificationToast {
  private readonly notificationService = inject(NotificationService);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);

  private readonly maxToasts = 3;
  private readonly lifetimeMs = 6000;
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();

  readonly toasts = signal<AppNotification[]>([]);

  constructor() {
    this.notificationService.incoming$
      .pipe(takeUntilDestroyed())
      .subscribe((notification) => this.show(notification));
    effect(() => {
      if (!this.auth.currentUser()) {
        untracked(() => this.clear());
      }
    });
    inject(DestroyRef).onDestroy(() => this.clear());
  }

  typeLabel(notification: AppNotification): string {
    return NOTIFICATION_TYPE_LABELS[notification.type];
  }

  show(notification: AppNotification): void {
    if (this.toasts().some((n) => n.id === notification.id)) {
      return;
    }
    const list = [...this.toasts(), notification];
    while (list.length > this.maxToasts) {
      const oldest = list.shift();
      if (oldest) {
        this.stopTimer(oldest.id);
      }
    }
    this.toasts.set(list);
    this.startTimer(notification.id);
  }

  dismiss(id: number): void {
    this.stopTimer(id);
    this.toasts.update((list) => list.filter((n) => n.id !== id));
  }

  pause(id: number): void {
    this.stopTimer(id);
  }

  resume(id: number): void {
    if (this.toasts().some((n) => n.id === id)) {
      this.startTimer(id);
    }
  }

  open(notification: AppNotification): void {
    this.dismiss(notification.id);
    if (!notification.read) {
      this.notificationService.markRead(notification.id).subscribe({ error: () => undefined });
    }
    const url = notificationLink(notification, this.auth.currentUser()?.role === 'ADMIN');
    if (url) {
      this.router.navigate([url], { queryParams: notificationLinkParams(notification) ?? {} });
    }
  }

  private startTimer(id: number): void {
    this.stopTimer(id);
    this.timers.set(
      id,
      setTimeout(() => this.dismiss(id), this.lifetimeMs),
    );
  }

  private stopTimer(id: number): void {
    const timer = this.timers.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
  }

  private clear(): void {
    this.timers.forEach((timer) => clearTimeout(timer));
    this.timers.clear();
    this.toasts.set([]);
  }
}
