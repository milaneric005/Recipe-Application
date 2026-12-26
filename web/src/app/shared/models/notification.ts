export type NotificationType =
  | 'REPORT_NEW'
  | 'REPORT_STATUS'
  | 'CATEGORY_SUGGESTION_NEW'
  | 'CATEGORY_SUGGESTION_STATUS'
  | 'INGREDIENT_EXPIRY'
  | 'SHOPPING_REMINDER'
  | 'TIMER';

export type NotificationTargetType =
  'RECIPE' | 'COMMENT' | 'REPORT' | 'CATEGORY_SUGGESTION' | 'SHOPPING_LIST' | 'USER_INGREDIENT';

export interface AppNotification {
  id: number;
  type: NotificationType;
  message: string;
  targetType: NotificationTargetType | null;
  targetId: number | null;
  read: boolean;
  createdAt: string;
}

export interface UnreadCount {
  count: number;
}

export interface NotificationEvent {
  notification: AppNotification;
  unreadCount: number;
}

export type NotificationMessage =
  { type: 'notification'; data: NotificationEvent } | { type: 'unread-count'; data: UnreadCount };
