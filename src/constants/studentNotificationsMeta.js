/**
 * Motafawweq — Student Notifications Category & Type Metadata Registry
 * Single source of truth for bilingual labels, Lucide icons, accents, and relative timestamps.
 */

import {
  Bell,
  Users,
  BookOpen,
  ClipboardList,
  FileText,
  CalendarClock,
  Trophy,
  CreditCard,
  ShieldAlert,
  Sparkles,
  Award,
  Flame,
  Megaphone,
  UserCheck,
  AlertTriangle,
  Crown,
} from 'lucide-react';

export const DEFAULT_NOTIFICATION_PREFERENCES = {
  groups: true,
  lessons: true,
  exams: true,
  homeworks: true,
  schedule: true,
  gamification: true,
  billing: true,
  system: true,
};

export const NOTIFICATION_CATEGORIES = [
  {
    key: 'all',
    labelAr: 'الكل',
    labelEn: 'All',
    descAr: 'جميع إشعاراتك وتنبيهاتك',
    descEn: 'All notifications and alerts',
    icon: Bell,
    color: 'var(--primary)',
    softBg: 'var(--primary-surface)',
    mutable: false,
  },
  {
    key: 'groups',
    labelAr: 'المجموعات والإعلانات',
    labelEn: 'Groups & Notices',
    descAr: 'دعوات المجموعات، قبول أو رفض طلبات الانضمام، وإعلانات المعلمين',
    descEn: 'Group invitations, enrollment updates, and teacher announcements',
    icon: Users,
    color: '#0284C7',
    softBg: 'rgba(2, 132, 199, 0.12)',
    mutable: true,
  },
  {
    key: 'lessons',
    labelAr: 'الحصص والذكاء الاصطناعي',
    labelEn: 'Lessons & AI',
    descAr: 'نشر حصص جديدة وجاهزية تحويل المحاضرات الذكية بالـ AI',
    descEn: 'New published lessons and AI Smart Lecture completion alerts',
    icon: BookOpen,
    color: '#7C3AED',
    softBg: 'rgba(124, 58, 237, 0.12)',
    mutable: true,
  },
  {
    key: 'exams',
    labelAr: 'الامتحانات والنتائج',
    labelEn: 'Exams & Results',
    descAr: 'نشر الامتحانات، إعلان النتائج وتصحيح المقالي، وتذكيرات قرب الإغلاق',
    descEn: 'Published exams, graded results, and upcoming deadline reminders',
    icon: ClipboardList,
    color: '#EA580C',
    softBg: 'rgba(234, 88, 12, 0.12)',
    mutable: true,
  },
  {
    key: 'homeworks',
    labelAr: 'الواجبات المنزلية',
    labelEn: 'Homeworks',
    descAr: 'الواجبات الجديدة، تصحيح وتسليمات الواجبات، وتذكيرات مواعيد التسليم',
    descEn: 'New assignments, graded feedback, and due-date reminders',
    icon: FileText,
    color: '#0D9488',
    softBg: 'rgba(13, 148, 136, 0.12)',
    mutable: true,
  },
  {
    key: 'schedule',
    labelAr: 'الحضور والجدول',
    labelEn: 'Schedule & Attendance',
    descAr: 'تنبيهات الغياب والتأخير وتعديلات مواعيد أو قاعات المجموعات',
    descEn: 'Absence/late alerts and timetable or hall changes',
    icon: CalendarClock,
    color: '#D97706',
    softBg: 'rgba(217, 119, 6, 0.12)',
    mutable: true,
  },
  {
    key: 'gamification',
    labelAr: 'الدوريات والشهادات',
    labelEn: 'Leagues & Honors',
    descAr: 'نقاط البونص وتتويج الدوريات، الشهادات المعتمدة، الاستريك، ولوحة الشرف',
    descEn: 'Bonus XP, league crowning, certificates, streak reminders, and Honor Roll',
    icon: Trophy,
    color: '#16A34A',
    softBg: 'rgba(22, 163, 74, 0.12)',
    mutable: true,
  },
  {
    key: 'billing',
    labelAr: 'الاشتراكات والباقات',
    labelEn: 'Subscriptions',
    descAr: 'الموافقة أو الرفض على طلبات الترقية وتنبيهات قرب انتهاء الباقة',
    descEn: 'Subscription request reviews and renewal reminders',
    icon: CreditCard,
    color: '#2563EB',
    softBg: 'rgba(37, 99, 235, 0.12)',
    mutable: true,
  },
  {
    key: 'system',
    labelAr: 'الأمان والحساب',
    labelEn: 'Security & Account',
    descAr: 'تنبيهات تسجيل الدخول من جهاز جديد وتغيير كلمة المرور (مفعّلة دائماً لحمايتك)',
    descEn: 'New-device sign-in and password change alerts (always active for safety)',
    icon: ShieldAlert,
    color: '#DC2626',
    softBg: 'rgba(220, 38, 38, 0.12)',
    mutable: false,
  },
];

export const CATEGORY_MAP = Object.fromEntries(
  NOTIFICATION_CATEGORIES.map((cat) => [cat.key, cat])
);

const TYPE_ICON_OVERRIDES = {
  group_invite: Users,
  group_enrollment_status: UserCheck,
  group_announcement: Megaphone,
  new_lesson: BookOpen,
  smart_lecture_ready: Sparkles,
  exam_published: ClipboardList,
  exam_result_ready: Award,
  exam_deadline_reminder: AlertTriangle,
  homework_assigned: FileText,
  homework_graded: Award,
  homework_deadline_reminder: AlertTriangle,
  attendance_alert: AlertTriangle,
  schedule_updated: CalendarClock,
  league_xp_awarded: Trophy,
  certificate_issued: Award,
  streak_at_risk: Flame,
  champion_honored: Crown,
  subscription_status: CreditCard,
  subscription_expiring: CreditCard,
  security_alert: ShieldAlert,
};

export function getNotificationVisual(notification) {
  const category = CATEGORY_MAP[notification?.category] || CATEGORY_MAP.all;
  const IconComponent = TYPE_ICON_OVERRIDES[notification?.type] || category.icon || Bell;
  const isUrgent = notification?.priority === 'urgent';

  return {
    Icon: IconComponent,
    color: isUrgent && notification?.category === 'system' ? '#DC2626' : category.color,
    softBg: isUrgent && notification?.category === 'system' ? 'rgba(220, 38, 38, 0.12)' : category.softBg,
    categoryLabelAr: category.labelAr,
    categoryLabelEn: category.labelEn,
  };
}

export function formatRelativeTime(isoString, lang = 'ar') {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';

  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  const isAr = lang === 'ar';

  if (diffSec < 45) return isAr ? 'الآن' : 'Just now';

  const mins = Math.floor(diffSec / 60);
  if (mins < 60) {
    if (isAr) return mins === 1 ? 'منذ دقيقة' : mins === 2 ? 'منذ دقيقتين' : `منذ ${mins} د`;
    return `${mins}m ago`;
  }

  const hours = Math.floor(mins / 60);
  if (hours < 24) {
    if (isAr) return hours === 1 ? 'منذ ساعة' : hours === 2 ? 'منذ ساعتين' : `منذ ${hours} س`;
    return `${hours}h ago`;
  }

  const days = Math.floor(hours / 24);
  if (days === 1) return isAr ? 'أمس' : 'Yesterday';
  if (days < 7) return isAr ? `منذ ${days} أيام` : `${days}d ago`;

  try {
    return date.toLocaleDateString(isAr ? 'ar-EG' : 'en-US', {
      day: 'numeric',
      month: 'short',
    });
  } catch {
    return isoString.slice(0, 10);
  }
}
