import { createContext, useContext } from 'react';
import { DEFAULT_ADMIN_NOTIFICATION_PREFERENCES } from '../constants/adminNotificationsMeta';

export const AdminNotificationsContext = createContext(null);

const FALLBACK_ADMIN_NOTIFICATIONS = {
  isEnabled: false,
  isLiveConnected: false,
  liveRevision: 0,
  unreadCount: 0,
  unreadByCategory: {},
  recentItems: [],
  liveToasts: [],
  hasActiveAlarm: false,
  activeAlarmCount: 0,
  activeAlarmItem: null,
  isAlarmRinging: false,
  loadingRecent: false,
  recentError: null,
  preferences: DEFAULT_ADMIN_NOTIFICATION_PREFERENCES,
  preferencesLoaded: false,
  soundEnabled: true,
  subscriptionAlarmEnabled: true,
  toggleSound: () => {},
  toggleSubscriptionAlarm: async () => {},
  playTestSound: () => false,
  playTestAlarm: () => false,
  stopAlarm: async () => false,
  dismissToast: () => {},
  refreshUnreadCount: async () => {},
  loadRecent: async () => null,
  markRead: async () => false,
  markAllRead: async () => false,
  deleteNotification: async () => false,
  clearRead: async () => false,
  loadPreferences: async () => DEFAULT_ADMIN_NOTIFICATION_PREFERENCES,
  updatePreferences: async () => DEFAULT_ADMIN_NOTIFICATION_PREFERENCES,
  syncUnreadMeta: () => {},
};

export const useAdminNotifications = () => {
  const ctx = useContext(AdminNotificationsContext);
  return ctx || FALLBACK_ADMIN_NOTIFICATIONS;
};
