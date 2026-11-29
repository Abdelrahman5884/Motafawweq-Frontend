import { createContext, useContext } from 'react';
import { DEFAULT_PARENT_NOTIFICATION_PREFERENCES } from '../constants/parentNotificationsMeta';

export const ParentNotificationsContext = createContext(null);

const FALLBACK_PARENT_NOTIFICATIONS = {
  isEnabled: false,
  isLiveConnected: false,
  liveRevision: 0,
  unreadCount: 0,
  unreadByCategory: {},
  linkedChildren: [],
  recentItems: [],
  liveToasts: [],
  loadingRecent: false,
  recentError: null,
  preferences: DEFAULT_PARENT_NOTIFICATION_PREFERENCES,
  preferencesLoaded: false,
  soundEnabled: true,
  toggleSound: () => {},
  playTestSound: () => false,
  dismissToast: () => {},
  refreshUnreadCount: async () => {},
  loadRecent: async () => null,
  markRead: async () => false,
  markAllRead: async () => false,
  deleteNotification: async () => false,
  clearRead: async () => false,
  loadPreferences: async () => DEFAULT_PARENT_NOTIFICATION_PREFERENCES,
  updatePreferences: async () => DEFAULT_PARENT_NOTIFICATION_PREFERENCES,
  syncUnreadMeta: () => {},
};

export const useParentNotifications = () => {
  const ctx = useContext(ParentNotificationsContext);
  return ctx || FALLBACK_PARENT_NOTIFICATIONS;
};
