import {
  Bell,
  BellRing,
  CreditCard,
  Wallet,
  UserPlus,
  UserCheck,
  BookOpen,
  Trophy,
  ShieldAlert,
  AlertTriangle,
  XCircle,
  Clock,
  Activity,
} from 'lucide-react';

export const ADMIN_SOUND_STORAGE_KEY = 'motafawweq_admin_notif_sound';
export const ADMIN_ALARM_STORAGE_KEY = 'motafawweq_admin_sub_alarm';

export const DEFAULT_ADMIN_NOTIFICATION_PREFERENCES = {
  subscriptions: true,
  financials: true,
  users: true,
  content: true,
  security: true,
};

export const ADMIN_NOTIFICATION_CATEGORIES = [
  { key: 'all', ar: 'الكل', en: 'All', descAr: 'جميع إشعارات السوبر أدمن', descEn: 'All Super Admin notifications' },
  {
    key: 'subscriptions',
    ar: 'طلبات الاشتراك',
    en: 'Subscriptions',
    descAr: 'طلبات ترقية الباقات (مع منبه رنين مستمر) والإلغاءات',
    descEn: 'Subscription upgrade requests (with continuous alarm) & cancellations',
  },
  {
    key: 'financials',
    ar: 'الماليات والسحب',
    en: 'Financials & Payouts',
    descAr: 'طلبات سحب المستحقات والتنبيهات المالية العاجلة',
    descEn: 'Teacher/Center payout requests and urgent financial alerts',
  },
  {
    key: 'users',
    ar: 'المستخدمون والتوثيق',
    en: 'Users & KYC',
    descAr: 'تسجيل المعلمين والسناتر الجدد وقائمة التوثيق',
    descEn: 'New Teacher/Center registrations and KYC queue alerts',
  },
  {
    key: 'content',
    ar: 'المقررات والدوريات',
    en: 'Content & Leagues',
    descAr: 'الكورسات الجديدة ومواسم دوري أبطال الجمهورية',
    descEn: 'New courses submitted and Republic League closing alerts',
  },
  {
    key: 'security',
    ar: 'الأمان والنظام',
    en: 'Security & System',
    descAr: 'تنبيهات الأمان الحرجة وصحة النظام (مفعّلة دائماً)',
    descEn: 'Critical security & system alerts (always enabled)',
    locked: true,
  },
];

const TYPE_VISUALS = {
  subscription_request_received: {
    icon: BellRing,
    color: '#DC2626',
    bg: 'rgba(220, 38, 38, 0.14)',
    labelAr: 'طلب اشتراك (منبه)',
    labelEn: 'Subscription Request (Alarm)',
  },
  subscription_cancelled: {
    icon: XCircle,
    color: '#64748B',
    bg: 'rgba(100, 116, 139, 0.14)',
    labelAr: 'إلغاء اشتراك',
    labelEn: 'Subscription Cancelled',
  },
  pending_subscriptions_reminder: {
    icon: Clock,
    color: '#EA580C',
    bg: 'rgba(234, 88, 12, 0.14)',
    labelAr: 'تذكير طلبات معلّقة',
    labelEn: 'Pending Subscriptions',
  },
  payout_request_received: {
    icon: Wallet,
    color: '#059669',
    bg: 'rgba(5, 150, 105, 0.14)',
    labelAr: 'طلب سحب مستحقات',
    labelEn: 'Payout Request',
  },
  pending_payouts_reminder: {
    icon: CreditCard,
    color: '#D97706',
    bg: 'rgba(217, 119, 6, 0.14)',
    labelAr: 'تسويات معلّقة',
    labelEn: 'Pending Payouts',
  },
  new_user_registered: {
    icon: UserPlus,
    color: '#2563EB',
    bg: 'rgba(37, 99, 235, 0.14)',
    labelAr: 'تسجيل حساب جديد',
    labelEn: 'New Registration',
  },
  kyc_queue_pending: {
    icon: UserCheck,
    color: '#7C3AED',
    bg: 'rgba(124, 58, 237, 0.14)',
    labelAr: 'قائمة التوثيق',
    labelEn: 'KYC Queue',
  },
  new_course_submitted: {
    icon: BookOpen,
    color: '#0284C7',
    bg: 'rgba(2, 132, 199, 0.14)',
    labelAr: 'كورس جديد',
    labelEn: 'New Course',
  },
  republic_league_closing: {
    icon: Trophy,
    color: '#D97706',
    bg: 'rgba(217, 119, 6, 0.15)',
    labelAr: 'دوري الجمهورية',
    labelEn: 'Republic League',
  },
  admin_security_alert: {
    icon: ShieldAlert,
    color: '#DC2626',
    bg: 'rgba(220, 38, 38, 0.14)',
    labelAr: 'تنبيه أمني حرج',
    labelEn: 'Admin Security',
  },
  suspicious_activity_alert: {
    icon: AlertTriangle,
    color: '#B91C1C',
    bg: 'rgba(185, 28, 28, 0.14)',
    labelAr: 'نشاط مشبوه',
    labelEn: 'Suspicious Activity',
  },
  system_alert: {
    icon: Activity,
    color: '#4F46E5',
    bg: 'rgba(79, 70, 229, 0.14)',
    labelAr: 'تنبيه النظام',
    labelEn: 'System Alert',
  },
};

export function getAdminNotificationVisual(typeOrItem) {
  const type = typeof typeOrItem === 'string' ? typeOrItem : typeOrItem?.type;
  const entry = TYPE_VISUALS[type] || {
    icon: Bell,
    color: '#4F46E5',
    bg: 'rgba(79, 70, 229, 0.12)',
    labelAr: 'إشعار إداري',
    labelEn: 'Admin Alert',
  };
  return {
    ...entry,
    softBg: entry.bg,
  };
}

export function formatRelativeTime(isoString, isAr = true) {
  if (!isoString) return '';
  const date = new Date(isoString);
  const ts = date.getTime();
  if (Number.isNaN(ts)) return '';

  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return isAr ? 'الآن' : 'Just now';

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return isAr ? `منذ ${diffMin} دقيقة` : `${diffMin}m ago`;
  }

  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) {
    return isAr ? `منذ ${diffHr} ساعة` : `${diffHr}h ago`;
  }

  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return isAr ? 'أمس' : 'Yesterday';
  if (diffDay < 7) {
    return isAr ? `منذ ${diffDay} أيام` : `${diffDay}d ago`;
  }

  return date.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: diffDay > 330 ? 'numeric' : undefined,
  });
}
