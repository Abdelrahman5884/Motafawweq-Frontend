import { createContext, useContext } from 'react';
import { DEFAULT_TEACHER_NOTIFICATION_PREFERENCES } from '../constants/teacherNotificationsMeta';

export const TeacherNotificationsContext = createContext(null);

export const useTeacherNotifications = () => {
  const ctx = useContext(TeacherNotificationsContext);
  if (!ctx) {
    return {
      isEnabled: false,
      unreadCount: 0,
      unreadByCategory: {},
      recentItems: [],
      loadingRecent: false,
      recentError: null,
      preferences: DEFAULT_TEACHER_NOTIFICATION_PREFERENCES,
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
      loadPreferences: async () => DEFAULT_TEACHER_NOTIFICATION_PREFERENCES,
      updatePreferences: async () => DEFAULT_TEACHER_NOTIFICATION_PREFERENCES,
      syncUnreadMeta: () => {},
    };
  }
  return ctx;
};
