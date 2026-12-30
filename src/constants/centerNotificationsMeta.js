import {
  Bell,
  Users,
  UserPlus,
  UserCheck,
  UserMinus,
  Gauge,
  GraduationCap,
  Clock,
  CalendarX2,
  ClipboardCheck,
  MessageSquare,
  Wallet,
  Banknote,
  Receipt,
  CreditCard,
  AlertTriangle,
  BadgeCheck,
  Megaphone,
  Shield,
} from 'lucide-react';
import {
  formatRelativeTime,
  cleanNotificationText,
  groupNotificationsByDate,
} from './studentNotificationsMeta';

export { formatRelativeTime, cleanNotificationText, groupNotificationsByDate };

export const CENTER_SOUND_STORAGE_KEY = 'motafawweq_center_notif_sound';

export const DEFAULT_CENTER_NOTIFICATION_PREFERENCES = {
  students: true,
  teachers: true,
  attendance: true,
  parents: true,
  financials: true,
  billing: true,
  system: true,
};

export const CENTER_NOTIFICATION_CATEGORIES = [
  {
    key: 'all',
    labelAr: 'الكل',
    labelEn: 'All',
    icon: Bell,
    color: 'var(--primary)',
    softBg: 'var(--primary-surface)',
    mutable: false,
  },
  {
    key: 'students',
    labelAr: 'الطلاب والمجموعات',
    labelEn: 'Students & Groups',
    descAr: 'طلبات الانضمام والردود وسعة المجموعات',
    descEn: 'Join requests, replies & capacity',
    icon: Users,
    color: '#1588C7',
    softBg: 'rgba(21, 136, 199, 0.12)',
    mutable: true,
  },
  {
    key: 'teachers',
    labelAr: 'المعلمون',
    labelEn: 'Teachers',
    descAr: 'ردود دعوات المعلمين والدعوات المعلّقة',
    descEn: 'Teacher invite replies & reminders',
    icon: GraduationCap,
    color: '#2563EB',
    softBg: 'rgba(37, 99, 235, 0.12)',
    mutable: true,
  },
  {
    key: 'attendance',
    labelAr: 'الحضور والمهام',
    labelEn: 'Attendance & Tasks',
    descAr: 'تنبيهات الغياب اليومي والمهام المتأخرة',
    descEn: 'Absence alerts & overdue tasks',
    icon: CalendarX2,
    color: '#D97706',
    softBg: 'rgba(217, 119, 6, 0.12)',
    mutable: true,
  },
  {
    key: 'parents',
    labelAr: 'أولياء الأمور',
    labelEn: 'Parents',
    descAr: 'رسائل واستفسارات أولياء الأمور',
    descEn: 'Parent messages & inquiries',
    icon: MessageSquare,
    color: '#7C3AED',
    softBg: 'rgba(124, 58, 237, 0.12)',
    mutable: true,
  },
  {
    key: 'financials',
    labelAr: 'الماليات',
    labelEn: 'Financials',
    descAr: 'المدفوعات والمتأخرات والسحب',
    descEn: 'Payments, dues & payouts',
    icon: Wallet,
    color: '#059669',
    softBg: 'rgba(5, 150, 105, 0.12)',
    mutable: true,
  },
  {
    key: 'billing',
    labelAr: 'الاشتراك والحدود',
    labelEn: 'Plan & Limits',
    descAr: 'حالة الاشتراك واقتراب حدود الباقة',
    descEn: 'Subscription status & quota alerts',
    icon: CreditCard,
    color: '#0284C7',
    softBg: 'rgba(2, 132, 199, 0.12)',
    mutable: true,
  },
  {
    key: 'system',
    labelAr: 'الأمان والنظام',
    labelEn: 'Security & System',
    descAr: 'التوثيق وإعلانات المنصة والأمان',
    descEn: 'Verification, updates & security',
    icon: Shield,
    color: '#0F172A',
    softBg: 'rgba(15, 23, 42, 0.10)',
    mutable: false,
  },
];

export const CENTER_CATEGORY_MAP = Object.fromEntries(
  CENTER_NOTIFICATION_CATEGORIES.map((cat) => [cat.key, cat])
);

export const CENTER_NOTIFICATION_TYPE_META = {
  student_join_request: { icon: UserPlus, color: '#1588C7', softBg: 'rgba(21, 136, 199, 0.12)' },
  student_invitation_response: { icon: UserCheck, color: '#0284C7', softBg: 'rgba(2, 132, 199, 0.12)' },
  student_left_group: { icon: UserMinus, color: '#64748B', softBg: 'rgba(100, 116, 139, 0.12)' },
  group_capacity_alert: { icon: Gauge, color: '#D97706', softBg: 'rgba(217, 119, 6, 0.14)' },

  teacher_invitation_response: { icon: GraduationCap, color: '#2563EB', softBg: 'rgba(37, 99, 235, 0.14)' },
  teacher_invite_stale: { icon: Clock, color: '#D97706', softBg: 'rgba(217, 119, 6, 0.12)' },

  absence_spike_alert: { icon: CalendarX2, color: '#DC2626', softBg: 'rgba(220, 38, 38, 0.14)' },
  task_overdue_alert: { icon: ClipboardCheck, color: '#EA580C', softBg: 'rgba(234, 88, 12, 0.14)' },

  parent_inquiry_received: { icon: MessageSquare, color: '#7C3AED', softBg: 'rgba(124, 58, 237, 0.14)' },

  student_payment_received: { icon: Banknote, color: '#059669', softBg: 'rgba(5, 150, 105, 0.14)' },
  outstanding_dues_reminder: { icon: Receipt, color: '#D97706', softBg: 'rgba(217, 119, 6, 0.14)' },
  payout_status_updated: { icon: Wallet, color: '#059669', softBg: 'rgba(5, 150, 105, 0.14)' },

  subscription_status_updated: { icon: CreditCard, color: '#0284C7', softBg: 'rgba(2, 132, 199, 0.14)' },
  subscription_expiring: { icon: AlertTriangle, color: '#DC2626', softBg: 'rgba(220, 38, 38, 0.14)' },
  plan_quota_near_limit: { icon: Gauge, color: '#D97706', softBg: 'rgba(217, 119, 6, 0.14)' },

  center_verification_status: { icon: BadgeCheck, color: '#0284C7', softBg: 'rgba(2, 132, 199, 0.14)' },
  platform_announcement: { icon: Megaphone, color: '#1588C7', softBg: 'rgba(21, 136, 199, 0.14)' },
  security_alert: { icon: Shield, color: '#DC2626', softBg: 'rgba(220, 38, 38, 0.14)' },
};

export function getCenterNotificationVisual(notification) {
  const catMeta = CENTER_CATEGORY_MAP[notification?.category] || CENTER_CATEGORY_MAP.all;
  const typeMeta = CENTER_NOTIFICATION_TYPE_META[notification?.type];
  const base = typeMeta || catMeta || { icon: Bell, color: 'var(--primary)', softBg: 'var(--primary-surface)' };
  return {
    icon: base.icon,
    color: base.color,
    softBg: base.softBg,
    categoryLabelAr: catMeta?.labelAr || 'النظام',
    categoryLabelEn: catMeta?.labelEn || 'System',
  };
}
