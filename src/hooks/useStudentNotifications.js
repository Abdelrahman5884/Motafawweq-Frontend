import { createContext, useContext } from 'react';
import { DEFAULT_NOTIFICATION_PREFERENCES } from '../constants/studentNotificationsMeta';

export const StudentNotificationsContext = createContext(null);

export const useStudentNotifications = () => {
  const ctx = useContext(StudentNotificationsContext);
  if (!ctx) {
    return {
      isEnabled: false,
      unreadCount: 0,
      unreadByCategory: {},
      recentItems: [],
      loadingRecent: false,
      recentError: null,
      preferences: DEFAULT_NOTIFICATION_PREFERENCES,
      preferencesLoaded: false,
      soundEnabled: true,
      toggleSound: () => {},
      playTestSound: () => false,
      refreshUnreadCount: async () => {},
      loadRecent: async () => null,
      markRead: async () => false,
      markAllRead: async () => false,
      deleteNotification: async () => false,
      clearRead: async () => false,
      loadPreferences: async () => DEFAULT_NOTIFICATION_PREFERENCES,
      updatePreferences: async () => DEFAULT_NOTIFICATION_PREFERENCES,
      syncUnreadMeta: () => {},
    };
  }
  return ctx;
};
