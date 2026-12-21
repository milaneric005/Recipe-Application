import { Component, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { NotificationService } from '../../features/notifications/services/notification.service';
import { NotificationToast } from '../../features/notifications/components/notification-toast/notification-toast';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, ConfirmDialog, NotificationToast],
  templateUrl: './navbar.html',
  styleUrl: './navbar.css'
})
export class Navbar {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly notifications = inject(NotificationService);

  readonly confirmingLogout = signal(false);

  constructor() {
    effect(() => {
      if (this.auth.currentUser()) {
        this.notifications.refreshUnreadCount();
        this.notifications.connect();
      } else {
        this.notifications.clearUnreadCount();
        this.notifications.disconnect();
      }
    });
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        if (this.auth.isLoggedIn()) {
          this.notifications.refreshUnreadCount();
        }
      });
  }

  logout(): void {
    this.confirmingLogout.set(true);
  }

  confirmLogout(): void {
    this.confirmingLogout.set(false);
    this.auth.logout();
    this.router.navigate(['/']);
  }
}