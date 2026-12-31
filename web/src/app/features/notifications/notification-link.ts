import { AppNotification, NotificationType } from '../../shared/models/notification';

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  REPORT_NEW: 'New report',
  REPORT_STATUS: 'Report',
  CATEGORY_SUGGESTION_NEW: 'New suggestion',
  CATEGORY_SUGGESTION_STATUS: 'Suggestion',
  INGREDIENT_EXPIRY: 'Ingredient',
  SHOPPING_REMINDER: 'Shopping',
  TIMER: 'Timer',
};

export function notificationLink(notification: AppNotification, isAdmin: boolean): string | null {
  switch (notification.targetType) {
    case 'CATEGORY_SUGGESTION':
      return isAdmin ? '/admin/category-suggestions' : '/category-suggestions';
    case 'REPORT':
      return isAdmin ? '/admin/reports' : '/my-reports';
    case 'USER_INGREDIENT':
      return '/my-ingredients';
    case 'RECIPE':
      return notification.targetId !== null ? `/recipes/${notification.targetId}` : null;
    default:
      return null;
  }
}

export function notificationLinkParams(notification: AppNotification): { id: number } | null {
  const withId =
    notification.targetType === 'CATEGORY_SUGGESTION' ||
    notification.targetType === 'REPORT' ||
    notification.targetType === 'USER_INGREDIENT';
  return withId && notification.targetId !== null ? { id: notification.targetId } : null;
}