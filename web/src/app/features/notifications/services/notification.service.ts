import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, Subject, tap } from 'rxjs';
import { AuthService } from '../../../services/auth.service';
import { API_URL, WS_URL } from '../../../shared/api';
import {
  AppNotification,
  NotificationMessage,
  UnreadCount,
} from '../../../shared/models/notification';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly url = `${API_URL}/notifications`;
  private readonly auth = inject(AuthService);
  private readonly retryDelayMs = 5000;

  private socket: WebSocket | null = null;
  private socketToken: string | null = null;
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
    if (!token || (this.socket && this.socketToken === token)) {
      return;
    }
    this.disconnect();
    const socket = new WebSocket(`${WS_URL}/notifications?token=${encodeURIComponent(token)}`);
    socket.onmessage = (event: MessageEvent<string>) => {
      this.handleMessage(JSON.parse(event.data) as NotificationMessage);
    };
    socket.onclose = () => {
      this.disconnect();
      this.refreshUnreadCount();
      this.retryTimer = setTimeout(() => {
        this.retryTimer = null;
        if (this.auth.isLoggedIn()) {
          this.connect();
        }
      }, this.retryDelayMs);
    };
    this.socket = socket;
    this.socketToken = token;
  }

  disconnect(): void {
    if (this.retryTimer !== null) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    if (this.socket) {
      this.socket.onmessage = null;
      this.socket.onclose = null;
      this.socket.close();
    }
    this.socket = null;
    this.socketToken = null;
  }

  private handleMessage(message: NotificationMessage): void {
    switch (message.type) {
      case 'notification':
        this.unreadCount.set(message.data.unreadCount);
        this.incoming.next(message.data.notification);
        break;
      case 'unread-count':
        this.unreadCount.set(message.data.count);
        break;
    }
  }
}
