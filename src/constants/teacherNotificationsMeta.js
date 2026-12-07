import {
  Bell,
  Users,
  UserPlus,
  UserCheck,
  UserMinus,
  Gauge,
  ClipboardList,
  FileCheck2,
  CheckCircle2,
  Clock,
  FileText,
  Sparkles,
  BookOpen,
  Building2,
  CalendarClock,
  Landmark,
  Wallet,
  Banknote,
  CreditCard,
  AlertTriangle,
  MessageSquare,
  ShieldAlert,
  Trophy,
  Award,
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

export const TEACHER_SOUND_STORAGE_KEY = 'motafawweq_teacher_notif_sound';

export const DEFAULT_TEACHER_NOTIFICATION_PREFERENCES = {
  students: true,
  exams: true,
  homeworks: true,
  studio: true,
  centers: true,
  financials: true,
  alerts: true,
  leagues: true,
  system: true,
};

export const TEACHER_NOTIFICATION_CATEGORIES = [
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
    descAr: 'طلبات الانضمام بالكود، ردود الدعوات، مغادرة الطلاب، وتنبيهات اكتمال سعة المجموعات.',
    descEn: 'Join code requests, invitation responses, departures, and group capacity alerts.',
    icon: Users,
    color: '#1588C7',
    softBg: 'rgba(21, 136, 199, 0.12)',
    mutable: true,
  },
  {
    key: 'exams',
    labelAr: 'الامتحانات والتصحيح',
    labelEn: 'Exams & Grading',
    descAr: 'تسليمات الأسئلة المقالية بانتظار التصحيح، إتمام الامتحانات الإلكترونية، والتذكير اليومي بالتصحيح.',
    descEn: 'Essay submissions awaiting grading, auto-graded completions, and daily grading reminders.',
    icon: ClipboardList,
    color: '#D97706',
    softBg: 'rgba(217, 119, 6, 0.12)',
    mutable: true,
  },
  {
    key: 'homeworks',
    labelAr: 'الواجبات المنزلية',
    labelEn: 'Homeworks',
    descAr: 'تسليمات الواجبات الجديدة وإعادة الرفع، والتذكير بالواجبات المعلّقة.',
    descEn: 'New homework submissions, resubmissions, and pending review reminders.',
    icon: FileText,
    color: '#7C3AED',
    softBg: 'rgba(124, 58, 237, 0.12)',
    mutable: true,
  },
  {
    key: 'studio',
    labelAr: 'الاستوديو والـ AI',
    labelEn: 'Studio & AI',
    descAr: 'اكتمال أو تعثر المعالجة الذكية للحصص (تفريغ/فصول/خريطة) وتحديثات مراجعة ونشر الكورسات.',
    descEn: 'Lesson AI processing results (STT, chapters, mind map) and course moderation updates.',
    icon: Sparkles,
    color: '#0D9488',
    softBg: 'rgba(13, 148, 136, 0.12)',
    mutable: true,
  },
  {
    key: 'centers',
    labelAr: 'السناتر التعليمية',
    labelEn: 'Educational Centers',
    descAr: 'دعوات السناتر التعليمية، تعديلات جداول وقاعات السنتر، واعتماد التسويات المالية.',
    descEn: 'Center collaboration invitations, schedule/hall changes, and approved commission settlements.',
    icon: Building2,
    color: '#2563EB',
    softBg: 'rgba(37, 99, 235, 0.12)',
    mutable: true,
  },
  {
    key: 'financials',
    labelAr: 'الماليات والاشتراكات',
    labelEn: 'Financials & Billing',
    descAr: 'إيصالات الدفع المباشر من الطلاب، سحب الأرباح، ترقية الباقة، وتنبيهات انتهاء الاشتراك والحدود.',
    descEn: 'Student direct payment receipts, payout status, subscription reviews, expiry & quota alerts.',
    icon: Wallet,
    color: '#059669',
    softBg: 'rgba(5, 150, 105, 0.12)',
    mutable: true,
  },
  {
    key: 'alerts',
    labelAr: 'أولياء الأمور والرادار',
    labelEn: 'Parents & Risk Radar',
    descAr: 'استفسارات أولياء الأمور وتنبيهات رادار الطلاب المتعثرين ومراقبة الامتحانات.',
    descEn: 'Parent inquiries, early-warning at-risk student alerts, and exam proctoring flags.',
    icon: ShieldAlert,
    color: '#DC2626',
    softBg: 'rgba(220, 38, 38, 0.12)',
    mutable: true,
  },
  {
    key: 'leagues',
    labelAr: 'الدوريات والشهادات',
    labelEn: 'Leagues & Certificates',
    descAr: 'تنبيهات قرب انتهاء أو جاهزية تتويج دوري الكورس وإصدار الطلاب لشهادات إتمام الكورسات.',
    descEn: 'Course league closing/crowning reminders and student course completion certificates.',
    icon: Trophy,
    color: '#CA8A04',
    softBg: 'rgba(202, 138, 4, 0.14)',
    mutable: true,
  },
  {
    key: 'system',
    labelAr: 'التوثيق والأمان والمنصة',
    labelEn: 'Verification & Security',
    descAr: 'توثيق حساب المعلم (KYC)، إعلانات إدارة المنصة، وتنبيهات تسجيل الدخول وتغيير كلمة المرور (مفعّلة دائماً).',
    descEn: 'Educator verification (KYC), platform announcements, and account security alerts (always active).',
    icon: Shield,
    color: '#0F172A',
    softBg: 'rgba(15, 23, 42, 0.10)',
    mutable: false,
  },
];

export const TEACHER_CATEGORY_MAP = Object.fromEntries(
  TEACHER_NOTIFICATION_CATEGORIES.map((cat) => [cat.key, cat])
);

export const TEACHER_NOTIFICATION_TYPE_META = {
  student_join_request: { icon: UserPlus, color: '#1588C7', softBg: 'rgba(21, 136, 199, 0.12)' },
  invitation_response: { icon: UserCheck, color: '#0284C7', softBg: 'rgba(2, 132, 199, 0.12)' },
  student_left_group: { icon: UserMinus, color: '#64748B', softBg: 'rgba(100, 116, 139, 0.12)' },
  group_capacity_alert: { icon: Gauge, color: '#D97706', softBg: 'rgba(217, 119, 6, 0.14)' },

  exam_essay_submitted: { icon: FileCheck2, color: '#EA580C', softBg: 'rgba(234, 88, 12, 0.14)' },
  exam_submitted_auto: { icon: CheckCircle2, color: '#16A34A', softBg: 'rgba(22, 163, 74, 0.12)' },
  pending_exam_grading_reminder: { icon: Clock, color: '#D97706', softBg: 'rgba(217, 119, 6, 0.12)' },

  homework_submitted: { icon: FileText, color: '#7C3AED', softBg: 'rgba(124, 58, 237, 0.12)' },
  pending_homework_grading_reminder: { icon: Clock, color: '#7C3AED', softBg: 'rgba(124, 58, 237, 0.12)' },

  lesson_ai_processed: { icon: Sparkles, color: '#0D9488', softBg: 'rgba(13, 148, 136, 0.14)' },
  course_moderation_updated: { icon: BookOpen, color: '#0284C7', softBg: 'rgba(2, 132, 199, 0.12)' },

  center_invitation_received: { icon: Building2, color: '#2563EB', softBg: 'rgba(37, 99, 235, 0.14)' },
  center_schedule_updated: { icon: CalendarClock, color: '#2563EB', softBg: 'rgba(37, 99, 235, 0.12)' },
  center_settlement_approved: { icon: Landmark, color: '#059669', softBg: 'rgba(5, 150, 105, 0.14)' },

  direct_payment_received: { icon: Banknote, color: '#059669', softBg: 'rgba(5, 150, 105, 0.14)' },
  payout_status_updated: { icon: Wallet, color: '#059669', softBg: 'rgba(5, 150, 105, 0.14)' },
  subscription_status_updated: { icon: CreditCard, color: '#0284C7', softBg: 'rgba(2, 132, 199, 0.14)' },
  subscription_expiring: { icon: AlertTriangle, color: '#DC2626', softBg: 'rgba(220, 38, 38, 0.14)' },
  plan_quota_near_limit: { icon: Gauge, color: '#D97706', softBg: 'rgba(217, 119, 6, 0.14)' },

  parent_inquiry_received: { icon: MessageSquare, color: '#7C3AED', softBg: 'rgba(124, 58, 237, 0.12)' },
  at_risk_student_alert: { icon: ShieldAlert, color: '#DC2626', softBg: 'rgba(220, 38, 38, 0.14)' },

  league_ending_or_ready_to_crown: { icon: Trophy, color: '#CA8A04', softBg: 'rgba(202, 138, 4, 0.16)' },
  course_certificate_claimed: { icon: Award, color: '#059669', softBg: 'rgba(5, 150, 105, 0.14)' },

  kyc_verification_status: { icon: BadgeCheck, color: '#0284C7', softBg: 'rgba(2, 132, 199, 0.14)' },
  platform_announcement: { icon: Megaphone, color: '#1588C7', softBg: 'rgba(21, 136, 199, 0.14)' },
  security_alert: { icon: Shield, color: '#DC2626', softBg: 'rgba(220, 38, 38, 0.14)' },
};

export function getTeacherNotificationVisual(notification) {
  const catMeta = TEACHER_CATEGORY_MAP[notification?.category] || TEACHER_CATEGORY_MAP.all;
  const typeMeta = TEACHER_NOTIFICATION_TYPE_META[notification?.type];
  const base = typeMeta || (catMeta
    ? { icon: catMeta.icon, color: catMeta.color, softBg: catMeta.softBg }
    : { icon: Bell, color: 'var(--primary)', softBg: 'var(--primary-surface)' });

  return {
    ...base,
    Icon: base.icon,
    categoryLabelAr: catMeta?.labelAr || 'إشعار',
    categoryLabelEn: catMeta?.labelEn || 'Notice',
  };
}
