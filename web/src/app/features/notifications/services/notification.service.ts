import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { API_URL } from '../../../shared/api';
import { AppNotification, UnreadCount } from '../../../shared/models/notification';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/notifications`;

  readonly unreadCount = signal(0);

  getMine(): Observable<AppNotification[]> {
    return this.http
      .get<AppNotification[]>(this.url)
      .pipe(
        tap((notifications) => this.unreadCount.set(notifications.filter((n) => !n.read).length)),
      );
  }

  markRead(id: number): Observable<AppNotification> {
    return this.http
      .put<AppNotification>(`${this.url}/${id}/read`, {})
      .pipe(tap(() => this.refreshUnreadCount()));
  }

  markUnread(id: number): Observable<AppNotification> {
    return this.http
      .put<AppNotification>(`${this.url}/${id}/unread`, {})
      .pipe(tap(() => this.refreshUnreadCount()));
  }

  markAllRead(): Observable<UnreadCount> {
    return this.http
      .put<UnreadCount>(`${this.url}/read-all`, {})
      .pipe(tap((result) => this.unreadCount.set(result.count)));
  }

  refreshUnreadCount(): void {
    this.http.get<UnreadCount>(`${this.url}/unread-count`).subscribe({
      next: (result) => this.unreadCount.set(result.count),
      error: () => this.unreadCount.set(0),
    });
  }

  clearUnreadCount(): void {
    this.unreadCount.set(0);
  }
}
