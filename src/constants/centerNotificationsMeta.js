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
import { formatRelativeTime } from './studentNotificationsMeta';

export { formatRelativeTime };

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
    labelEn: 'Students & Cohorts',
    descAr: 'طلبات الانضمام بالكود، ردود دعوات الطلاب، المغادرة، وتنبيهات اكتمال سعة المجموعات.',
    descEn: 'Join requests, invitation replies, student departures, and cohort capacity alerts.',
    icon: Users,
    color: '#1588C7',
    softBg: 'rgba(21, 136, 199, 0.12)',
    mutable: true,
  },
  {
    key: 'teachers',
    labelAr: 'المعلمون والدعوات',
    labelEn: 'Faculty & Invites',
    descAr: 'قبول أو اعتذار المعلمين عن دعوات الانضمام للسنتر والتذكير بالدعوات المعلّقة.',
    descEn: 'Teacher responses to center invitations and reminders for pending invites.',
    icon: GraduationCap,
    color: '#2563EB',
    softBg: 'rgba(37, 99, 235, 0.12)',
    mutable: true,
  },
  {
    key: 'attendance',
    labelAr: 'الحضور والمهام التشغيلية',
    labelEn: 'Attendance & Tasks',
    descAr: 'تنبيهات ارتفاع الغياب اليومي عبر مجموعات السنتر والمهام التشغيلية المتأخرة عن موعدها.',
    descEn: 'Daily student absence spikes across cohorts and overdue operational tasks.',
    icon: CalendarX2,
    color: '#D97706',
    softBg: 'rgba(217, 119, 6, 0.12)',
    mutable: true,
  },
  {
    key: 'parents',
    labelAr: 'أولياء الأمور',
    labelEn: 'Parents & Inquiries',
    descAr: 'الاستفسارات والرسائل الواردة من أولياء الأمور لإدارة السنتر.',
    descEn: 'Incoming parent inquiries and messages directed to center management.',
    icon: MessageSquare,
    color: '#7C3AED',
    softBg: 'rgba(124, 58, 237, 0.12)',
    mutable: true,
  },
  {
    key: 'financials',
    labelAr: 'الماليات والمتأخرات',
    labelEn: 'Financials & Dues',
    descAr: 'إيصالات سداد الطلاب الجديدة، ملخص المتأخرات اليومي، وحالة طلبات سحب مستحقات السنتر.',
    descEn: 'New student payment receipts, daily overdue tuition summaries, and payout status updates.',
    icon: Wallet,
    color: '#059669',
    softBg: 'rgba(5, 150, 105, 0.12)',
    mutable: true,
  },
  {
    key: 'billing',
    labelAr: 'الباقة وحدود السعة',
    labelEn: 'Plan & Quotas',
    descAr: 'نتيجة طلبات ترقية الباقة، تنبيه قرب انتهاء الاشتراك، والاقتراب من حدود السعة (مستخدمين/فروع/قاعات).',
    descEn: 'Subscription approvals/rejections, expiry reminders, and plan resource quota alerts.',
    icon: CreditCard,
    color: '#0284C7',
    softBg: 'rgba(2, 132, 199, 0.12)',
    mutable: true,
  },
  {
    key: 'system',
    labelAr: 'التوثيق والأمان والمنصة',
    labelEn: 'Verification & Security',
    descAr: 'توثيق السنتر رسمياً، إعلانات إدارة المنصة، وتنبيهات الأمان وتسجيل الدخول (مفعّلة دائماً).',
    descEn: 'Official center verification, platform announcements, and account security alerts (always active).',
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
  const typeMeta = CENTER_NOTIFICATION_TYPE_META[notification?.type];
  if (typeMeta) return typeMeta;
  const catMeta = CENTER_CATEGORY_MAP[notification?.category];
  if (catMeta) {
    return { icon: catMeta.icon, color: catMeta.color, softBg: catMeta.softBg };
  }
  return { icon: Bell, color: 'var(--primary)', softBg: 'var(--primary-surface)' };
}
