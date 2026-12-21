import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, Subject, tap } from 'rxjs';
import { AuthService } from '../../../services/auth.service';
import { API_URL } from '../../../shared/api';
import {
  AppNotification,
  NotificationEvent,
  UnreadCount,
} from '../../../shared/models/notification';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/notifications`;
  private readonly auth = inject(AuthService);
  private readonly retryDelayMs = 5000;

  private source: EventSource | null = null;
  private sourceToken: string | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly incoming = new Subject<AppNotification>();

  readonly unreadCount = signal(0);
  readonly incoming$ = this.incoming.asObservable();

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

  connect(): void {
    const token = this.auth.getToken();
    if (!token || (this.source && this.sourceToken === token)) {
      return;
    }
    this.disconnect();
    const source = new EventSource(`${this.url}/stream?token=${encodeURIComponent(token)}`);
    source.addEventListener('notification', (event) => {
      const data = JSON.parse((event as MessageEvent<string>).data) as NotificationEvent;
      this.unreadCount.set(data.unreadCount);
      this.incoming.next(data.notification);
    });
    source.addEventListener('unread-count', (event) => {
      const data = JSON.parse((event as MessageEvent<string>).data) as UnreadCount;
      this.unreadCount.set(data.count);
    });
    source.onerror = () => {
      if (source.readyState !== EventSource.CLOSED) {
        return;
      }
      this.disconnect();
      this.refreshUnreadCount();
      this.retryTimer = setTimeout(() => {
        this.retryTimer = null;
        if (this.auth.isLoggedIn()) {
          this.connect();
        }
      }, this.retryDelayMs);
    };
    this.source = source;
    this.sourceToken = token;
  }

  disconnect(): void {
    if (this.retryTimer !== null) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    this.source?.close();
    this.source = null;
    this.sourceToken = null;
  }
}
