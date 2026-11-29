import {
  Bell,
  UserCheck,
  UserX,
  Clock,
  FileCheck2,
  ClipboardCheck,
  AlertTriangle,
  ShieldAlert,
  Award,
  Wallet,
  CheckCircle2,
  CreditCard,
  Link2,
  Megaphone,
} from 'lucide-react';

export const PARENT_SOUND_STORAGE_KEY = 'motafawweq_parent_notif_sound';

export const DEFAULT_PARENT_NOTIFICATION_PREFERENCES = {
  attendance: true,
  academics: true,
  achievements: true,
  financials: true,
  system: true,
};

export const PARENT_NOTIFICATION_CATEGORIES = [
  { key: 'all', ar: 'الكل', en: 'All', descAr: 'جميع إشعارات ولي الأمر والأبناء', descEn: 'All parent & children alerts' },
  {
    key: 'attendance',
    ar: 'الحضور والغياب',
    en: 'Attendance',
    descAr: 'وصول الابن للسنتر عبر البوابة الذكية وتنبيهات الغياب والتأخير',
    descEn: 'Safe gate check-ins, late arrivals, and absence alerts',
  },
  {
    key: 'academics',
    ar: 'الدرجات والواجبات',
    en: 'Exams & Homework',
    descAr: 'نتائج الامتحانات وتقييم الواجبات والواجبات المتأخرة ومراقبة الأداء',
    descEn: 'Exam scores, graded/overdue homework, and academic risk alerts',
  },
  {
    key: 'achievements',
    ar: 'الإنجازات والشهادات',
    en: 'Achievements',
    descAr: 'شهادات التقدير وإتمام الكورسات المعتمدة للأبناء',
    descEn: 'Verified certificates and honors awarded to your children',
  },
  {
    key: 'financials',
    ar: 'المصروفات والاشتراكات',
    en: 'Tuition & Plans',
    descAr: 'تذكيرات المصروفات، تأكيد السداد، وحالة باقات الأبناء وتجديدها',
    descEn: 'Tuition reminders, payment confirmations, and subscription status',
  },
  {
    key: 'system',
    ar: 'الأمان والمنصة',
    en: 'Security & Platform',
    descAr: 'ربط حسابات الأبناء، إعلانات المنصة، وتنبيهات الأمان (مفعّلة دائماً)',
    descEn: 'Child links, platform announcements, and security alerts (always on)',
    locked: true,
  },
];

const TYPE_VISUALS = {
  child_checked_in: {
    icon: UserCheck,
    color: '#059669',
    bg: 'rgba(5, 150, 105, 0.14)',
    labelAr: 'وصول آمن للسنتر',
    labelEn: 'Safe Check-In',
  },
  child_absence_alert: {
    icon: UserX,
    color: '#DC2626',
    bg: 'rgba(220, 38, 38, 0.14)',
    labelAr: 'تنبيه غياب',
    labelEn: 'Absence Alert',
  },
  child_late_arrival: {
    icon: Clock,
    color: '#D97706',
    bg: 'rgba(217, 119, 6, 0.14)',
    labelAr: 'تأخير عن الحصة',
    labelEn: 'Late Arrival',
  },
  child_exam_result: {
    icon: FileCheck2,
    color: '#2563EB',
    bg: 'rgba(37, 99, 235, 0.14)',
    labelAr: 'نتيجة امتحان',
    labelEn: 'Exam Result',
  },
  child_homework_graded: {
    icon: ClipboardCheck,
    color: '#0284C7',
    bg: 'rgba(2, 132, 199, 0.14)',
    labelAr: 'تصحيح واجب',
    labelEn: 'Homework Graded',
  },
  child_homework_overdue: {
    icon: AlertTriangle,
    color: '#EA580C',
    bg: 'rgba(234, 88, 12, 0.14)',
    labelAr: 'واجب متأخر',
    labelEn: 'Overdue Homework',
  },
  child_risk_alert: {
    icon: ShieldAlert,
    color: '#B91C1C',
    bg: 'rgba(185, 28, 28, 0.14)',
    labelAr: 'تنبيه مراقبة',
    labelEn: 'Academic Risk',
  },
  child_certificate_issued: {
    icon: Award,
    color: '#D97706',
    bg: 'rgba(217, 119, 6, 0.15)',
    labelAr: 'شهادة معتمدة',
    labelEn: 'Certificate',
  },
  tuition_due_reminder: {
    icon: Wallet,
    color: '#DC2626',
    bg: 'rgba(220, 38, 38, 0.14)',
    labelAr: 'مستحقات مصروفات',
    labelEn: 'Tuition Due',
  },
  tuition_paid_confirmed: {
    icon: CheckCircle2,
    color: '#059669',
    bg: 'rgba(5, 150, 105, 0.14)',
    labelAr: 'تأكيد سداد',
    labelEn: 'Payment Confirmed',
  },
  child_subscription_updated: {
    icon: CreditCard,
    color: '#7C3AED',
    bg: 'rgba(124, 58, 237, 0.14)',
    labelAr: 'اشتراك الباقة',
    labelEn: 'Subscription',
  },
  child_link_updated: {
    icon: Link2,
    color: '#1588C7',
    bg: 'rgba(21, 136, 199, 0.14)',
    labelAr: 'ربط حساب طالب',
    labelEn: 'Child Account Link',
  },
  platform_announcement: {
    icon: Megaphone,
    color: '#4F46E5',
    bg: 'rgba(79, 70, 229, 0.14)',
    labelAr: 'إعلان المنصة',
    labelEn: 'Announcement',
  },
  security_alert: {
    icon: ShieldAlert,
    color: '#DC2626',
    bg: 'rgba(220, 38, 38, 0.14)',
    labelAr: 'تنبيه أمني',
    labelEn: 'Security Alert',
  },
};

export function getParentNotificationVisual(typeOrItem) {
  const type = typeof typeOrItem === 'string' ? typeOrItem : typeOrItem?.type;
  const entry = TYPE_VISUALS[type] || {
    icon: Bell,
    color: '#1588C7',
    bg: 'rgba(21, 136, 199, 0.12)',
    labelAr: 'إشعار',
    labelEn: 'Notification',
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
