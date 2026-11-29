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
  BookmarkCheck,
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
    descAr: 'جميع إشعاراتك الدراسية',
    descEn: 'All study notifications',
    icon: Bell,
    color: 'var(--primary)',
    softBg: 'var(--primary-surface)',
    mutable: false,
  },
  {
    key: 'groups',
    labelAr: 'المجموعات والإعلانات',
    labelEn: 'Groups & Notices',
    descAr: 'دعوات المجموعات، حالة طلبات الانضمام، وإعلانات المعلمين',
    descEn: 'Group invitations, join updates, and teacher announcements',
    icon: Users,
    color: '#0284C7',
    softBg: 'rgba(2, 132, 199, 0.11)',
    mutable: true,
  },
  {
    key: 'lessons',
    labelAr: 'الحصص والمحاضرات',
    labelEn: 'Lessons & Lectures',
    descAr: 'الحصص الجديدة المضافة لمقرراتك وتجهيز شروحات محاضراتك',
    descEn: 'Newly published course lessons and prepared lecture notes',
    icon: BookOpen,
    color: '#7C3AED',
    softBg: 'rgba(124, 58, 237, 0.11)',
    mutable: true,
  },
  {
    key: 'exams',
    labelAr: 'الامتحانات والنتائج',
    labelEn: 'Exams & Results',
    descAr: 'الامتحانات الجديدة، الدرجات المعتمدة، وتذكيرات مواعيد الإغلاق',
    descEn: 'Published exams, released grades, and closing reminders',
    icon: ClipboardList,
    color: '#EA580C',
    softBg: 'rgba(234, 88, 12, 0.11)',
    mutable: true,
  },
  {
    key: 'homeworks',
    labelAr: 'الواجبات',
    labelEn: 'Homeworks',
    descAr: 'الواجبات الجديدة، التقييم والملاحظات، ومواعيد التسليم',
    descEn: 'New assignments, teacher feedback, and due dates',
    icon: FileText,
    color: '#0D9488',
    softBg: 'rgba(13, 148, 136, 0.11)',
    mutable: true,
  },
  {
    key: 'schedule',
    labelAr: 'الحضور والجدول',
    labelEn: 'Attendance & Schedule',
    descAr: 'إشعارات الحضور والغياب وتعديلات مواعيد أو قاعات المجموعات',
    descEn: 'Attendance updates and group timetable or hall changes',
    icon: CalendarClock,
    color: '#D97706',
    softBg: 'rgba(217, 119, 6, 0.11)',
    mutable: true,
  },
  {
    key: 'gamification',
    labelAr: 'الدوريات والشهادات',
    labelEn: 'Leagues & Certificates',
    descAr: 'نقاط الدوريات، الترتيب النهائي، الشهادات المعتمدة، ولوحة الشرف',
    descEn: 'League points, standings, verified certificates, and Honor Roll',
    icon: Trophy,
    color: '#16A34A',
    softBg: 'rgba(22, 163, 74, 0.11)',
    mutable: true,
  },
  {
    key: 'billing',
    labelAr: 'الاشتراكات',
    labelEn: 'Subscriptions',
    descAr: 'حالة طلبات الاشتراك ومواعيد تجديد الباقة',
    descEn: 'Subscription updates and renewal notices',
    icon: CreditCard,
    color: '#2563EB',
    softBg: 'rgba(37, 99, 235, 0.11)',
    mutable: true,
  },
  {
    key: 'system',
    labelAr: 'الأمان والحساب',
    labelEn: 'Account & Security',
    descAr: 'تنبيهات الدخول من جهاز جديد وتغيير كلمة المرور لحماية حسابك',
    descEn: 'New-device logins and password updates to protect your account',
    icon: ShieldAlert,
    color: '#DC2626',
    softBg: 'rgba(220, 38, 38, 0.11)',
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
  smart_lecture_ready: BookmarkCheck,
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

const EMOJI_RE = /\p{Extended_Pictographic}|\uFE0E|\uFE0F|\u200D|\u20E3/gu;

export function cleanNotificationText(text) {
  if (!text) return '';
  return String(text).replace(EMOJI_RE, '').replace(/\s{2,}/g, ' ').trim();
}

export function getNotificationVisual(notification) {
  const category = CATEGORY_MAP[notification?.category] || CATEGORY_MAP.all;
  const IconComponent = TYPE_ICON_OVERRIDES[notification?.type] || category.icon || Bell;
  const isUrgent = notification?.priority === 'urgent';

  return {
    Icon: IconComponent,
    icon: IconComponent,
    color: isUrgent && notification?.category === 'system' ? '#DC2626' : category.color,
    softBg: isUrgent && notification?.category === 'system' ? 'rgba(220, 38, 38, 0.11)' : category.softBg,
    categoryLabelAr: category.labelAr,
    categoryLabelEn: category.labelEn,
  };
}

export function groupNotificationsByDate(items, lang = 'ar') {
  const isAr = lang === 'ar';
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 86400000;
  const startOfWeek = startOfToday - 6 * 86400000;

  const bucketDefs = [
    { key: 'today', label: isAr ? 'اليوم' : 'Today', items: [] },
    { key: 'yesterday', label: isAr ? 'أمس' : 'Yesterday', items: [] },
    { key: 'week', label: isAr ? 'هذا الأسبوع' : 'This Week', items: [] },
    { key: 'earlier', label: isAr ? 'سابقاً' : 'Earlier', items: [] },
  ];

  (items || []).forEach((item) => {
    const ts = item?.createdAt ? new Date(item.createdAt).getTime() : 0;
    if (!ts || Number.isNaN(ts)) {
      bucketDefs[3].items.push(item);
    } else if (ts >= startOfToday) {
      bucketDefs[0].items.push(item);
    } else if (ts >= startOfYesterday) {
      bucketDefs[1].items.push(item);
    } else if (ts >= startOfWeek) {
      bucketDefs[2].items.push(item);
    } else {
      bucketDefs[3].items.push(item);
    }
  });

  return bucketDefs.filter((b) => b.items.length > 0);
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
