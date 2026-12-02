import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  LayoutDashboard,
  BookOpen,
  PlayCircle,
  ClipboardList,
  FileText,
  Building2,
  Calendar,
  Mic,
  FolderCheck,
  Trophy,
  Flame,
  Award,
  CreditCard,
  Bell,
  Settings,
  X,
  ChevronLeft,
  ChevronRight,
  Compass,
  ArrowDown,
  CheckCircle2,
  MapPin,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { STUDENT_TOUR_EVENT, STUDENT_PAGE_GUIDE_EVENT } from '../../utils/studentTour';

const TOUR_DONE_PREFIX = 'mtfq_student_onboarding_done_';
const SEEN_PAGES_PREFIX = 'mtfq_student_seen_pages_';

const STUDENT_PAGE_GUIDES = [
  {
    path: '/student/dashboard',
    icon: LayoutDashboard,
    color: '#0284C7',
    shortAr: 'الرئيسية',
    shortEn: 'Home',
    titleAr: 'الرئيسية — لوحة متابعتك اليومية',
    titleEn: 'Home — Your Daily Study Dashboard',
    summaryAr: 'نظرة شاملة على التزامك اليومي، حصصك القادمة، ومستوى تقدمك في كل المواد.',
    summaryEn: 'A live overview of your study streak, upcoming classes, and mastery across subjects.',
    sections: [
      {
        scrollRatio: 0,
        titleAr: '١. ملخص الإنجاز وسلسلة الالتزام',
        titleEn: '1. Daily Streak & Quick Stats',
        bodyAr: 'في أعلى الصفحة ستجد عداد أيام الالتزام (Streak)، ساعات مذاكرتك، ونقاط XP التي جمعتها لتتابع نشاطك يومياً.',
        bodyEn: 'At the top, track your study streak, active hours, and XP points earned each day.',
      },
      {
        scrollRatio: 0.42,
        titleAr: '٢. الحصص والاختبارات القادمة',
        titleEn: '2. Upcoming Classes & Exams',
        bodyAr: 'انزل للوسط لترى أقرب حصصك ومواعيد امتحاناتك وواجباتك حتى لا يفوتك أي موعد مهم.',
        bodyEn: 'Scroll to the middle to see upcoming classes, exams, and homework deadlines at a glance.',
      },
      {
        scrollRatio: 0.85,
        titleAr: '٣. مستوى الإتقان والوصول السريع',
        titleEn: '3. Subject Mastery & Shortcuts',
        bodyAr: 'في الأسفل تتابع نسبة تقدمك في كل مقرر وتصل بسرعة لآخر درس كنت تذاكره بضغطة واحدة.',
        bodyEn: 'Near the bottom, review your mastery per subject and jump right back into your last lesson.',
      },
    ],
  },
  {
    path: '/student/groups',
    icon: Building2,
    color: '#0D9488',
    shortAr: 'مجموعاتي',
    shortEn: 'Groups',
    titleAr: 'مجموعاتي الدراسية والحضور',
    titleEn: 'My Study Groups & Attendance',
    summaryAr: 'انضم لمجموعات مدرسيك بكود الانضمام وتابع حضورك ومواعيد مجموعاتك.',
    summaryEn: 'Join teacher cohorts via Join Code and track your attendance records.',
    sections: [
      {
        scrollRatio: 0,
        titleAr: '١. الانضمام بكود المجموعة',
        titleEn: '1. Join by Group Code',
        bodyAr: 'اضغط زر «انضمام بكود مجموعة» في الأعلى وأدخل الكود الذي أرسله لك المعلم للانضمام فوراً.',
        bodyEn: 'Click "Join by Code" at the top and enter the code shared by your teacher.',
      },
      {
        scrollRatio: 0.48,
        titleAr: '٢. بطاقات مجموعاتك الحالية',
        titleEn: '2. Your Enrolled Groups',
        bodyAr: 'تظهر هنا كل المجموعات المنضم إليها مع اسم المعلم، المادة، المواعيد، وبطاقة QR للحضور.',
        bodyEn: 'View all your enrolled groups with teacher info, schedule, and your QR attendance pass.',
      },
      {
        scrollRatio: 0.88,
        titleAr: '٣. سجل الحضور والتفاصيل',
        titleEn: '3. Attendance History & Details',
        bodyAr: 'انزل لأسفل لمتابعة سجل حضورك وغيابك في الجلسات السابقة بكل وضوح.',
        bodyEn: 'Scroll down to review your past session attendance history.',
      },
    ],
  },
  {
    path: '/student/schedule',
    icon: Calendar,
    color: '#0891B2',
    shortAr: 'الجدول',
    shortEn: 'Schedule',
    titleAr: 'جدول المواعيد والمذاكرة الأسبوعي',
    titleEn: 'Weekly Class & Study Schedule',
    summaryAr: 'رتّب يومك بين حصص المدرسين وجلسات مذاكرتك الشخصية بدون تعارض.',
    summaryEn: 'Organize teacher classes and personal study sessions in one weekly planner.',
    sections: [
      {
        scrollRatio: 0,
        titleAr: '١. شريط الأيام وإضافة جلسة مذاكرة',
        titleEn: '1. Day Switcher & Add Study Session',
        bodyAr: 'تنقل بين أيام الأسبوع أو اضغط لإضافة جلسة مذاكرة جديدة وحدد المادة والوقت المناسب لك.',
        bodyEn: 'Switch between days or add a new personal study session with subject and time.',
      },
      {
        scrollRatio: 0.5,
        titleAr: '٢. جدول حصصك وجلساتك',
        titleEn: '2. Your Scheduled Blocks',
        bodyAr: 'تظهر مواعيد مجموعاتك الدراسية تلقائياً بجانب جلسات المذاكرة التي أضفتها بنفسك.',
        bodyEn: 'Your group classes appear automatically alongside your custom study blocks.',
      },
      {
        scrollRatio: 0.9,
        titleAr: '٣. ملاحظاتك وأهداف الأسبوع',
        titleEn: '3. Weekly Notes & Goals',
        bodyAr: 'سجّل ملاحظاتك اليومية وحدد المهام المكتملة لتبقى ملتزماً طوال الأسبوع.',
        bodyEn: 'Check off completed tasks and keep daily notes to stay on track all week.',
      },
    ],
  },
  {
    path: '/student/courses',
    icon: BookOpen,
    color: '#2563EB',
    shortAr: 'المقررات',
    shortEn: 'Courses',
    titleAr: 'المقررات الدراسية والمناهج',
    titleEn: 'Courses & Curricula',
    summaryAr: 'تصفح مقررات مدرسيك ومناهج الوزارة وافتح أي مقرر لبدء المذاكرة.',
    summaryEn: 'Browse enrolled teacher courses and official curricula to start studying.',
    sections: [
      {
        scrollRatio: 0,
        titleAr: '١. البحث والفلترة حسب المادة',
        titleEn: '1. Search & Subject Filters',
        bodyAr: 'استخدم شريط البحث والفلاتر في الأعلى للوصول السريع لأي مقرر أو مادة دراسية.',
        bodyEn: 'Use the search bar and filters at the top to locate any course quickly.',
      },
      {
        scrollRatio: 0.5,
        titleAr: '٢. قائمة مقرراتك المتاحة',
        titleEn: '2. Available Courses Grid',
        bodyAr: 'اضغط على أي مقرر لفتح حصصه، ملخصاته، والاختبارات المرتبطة به ومتابعة نسبة إنجازك.',
        bodyEn: 'Click any course card to open its lessons, attachments, and completion progress.',
      },
      {
        scrollRatio: 0.9,
        titleAr: '٣. متابعة التقدم في كل مقرر',
        titleEn: '3. Course Progress Tracking',
        bodyAr: 'كل حصة تنهيها ترفع شريط التقدم الخاص بالمقرر تلقائياً.',
        bodyEn: 'Every completed lesson automatically updates your course progress bar.',
      },
    ],
  },
  {
    path: '/student/lesson',
    icon: PlayCircle,
    color: '#1D4ED8',
    shortAr: 'حصصي',
    shortEn: 'Lessons',
    titleAr: 'حصصي والدرس التفاعلي',
    titleEn: 'Interactive Lesson Viewer',
    summaryAr: 'شاهد الشرح، استعرض الشرح الذكي وخريطة المفاهيم، واختبر فهمك بكويز فوري.',
    summaryEn: 'Watch lessons, inspect AI summaries & concept maps, and take instant practice quizzes.',
    sections: [
      {
        scrollRatio: 0,
        titleAr: '١. اختيار الحصة ومشغل الوسائط',
        titleEn: '1. Lesson Selector & Media Player',
        bodyAr: 'اختر الحصة من القائمة وشاهد الفيديو أو الصوت مع التحكم الكامل في السرعة والفصول الزمنية.',
        bodyEn: 'Select a lesson and watch or listen with full playback speed and chapter controls.',
      },
      {
        scrollRatio: 0.45,
        titleAr: '٢. تبويبات الشرح الذكي والملفات والملاحظات',
        titleEn: '2. Smart Summary, Files & Notes Tabs',
        bodyAr: 'انزل للتبويبات لتتصفح الشرح الذكي للحصة، خريطة المفاهيم، ملفات PDF، وتكتب ملاحظاتك الخاصة.',
        bodyEn: 'Use the tabs below the player for AI explanations, concept maps, PDFs, and personal notes.',
      },
      {
        scrollRatio: 0.88,
        titleAr: '٣. الكويز التقييمي التفاعلي',
        titleEn: '3. Interactive Practice Quiz',
        bodyAr: 'في تبويب «الأسئلة» يمكنك بدء كويز تدريبي فوري لتثبيت المعلومة مع التفسير النموذجي.',
        bodyEn: 'In the Questions tab, launch an instant practice quiz with explanations.',
      },
    ],
  },
  {
    path: '/student/smart-lecture',
    icon: Mic,
    color: '#7C3AED',
    shortAr: 'تحويل AI',
    shortEn: 'AI Converter',
    titleAr: 'تحويل المحاضرات بالذكاء الاصطناعي (AI)',
    titleEn: 'AI Smart Lecture Converter',
    summaryAr: 'أنشئ مقرراتك الشخصية ثم حوّل أي تسجيل أو ملف PDF أو صور سبورة إلى شرح منظم وكويز.',
    summaryEn: 'Create personal courses and turn recordings, PDFs, or board photos into structured notes & quizzes.',
    sections: [
      {
        scrollRatio: 0,
        titleAr: '١. إنشاء أو اختيار المقرر أولاً',
        titleEn: '1. Create or Pick a Course First',
        bodyAr: 'قبل التحويل، اختر المقرر (أو اضغط «مقرر جديد») حتى تُحفظ كل محاضراتك مرتبة حسب المادة.',
        bodyEn: 'Select or create a personal course first so every converted lecture stays neatly organized.',
      },
      {
        scrollRatio: 0.48,
        titleAr: '٢. رفع الصوت أو الملفات أو صور السبورة',
        titleEn: '2. Upload Audio, PDFs, or Board Photos',
        bodyAr: 'سجّل صوت المحاضرة مباشرة أو ارفع ملف صوتي/فيديو أو PDF أو صور السبورة ليحللها الذكاء الاصطناعي.',
        bodyEn: 'Record directly or upload audio, video, PDFs, or whiteboard images for AI processing.',
      },
      {
        scrollRatio: 0.88,
        titleAr: '٣. استلام الشرح والخريطة والأسئلة',
        titleEn: '3. Generated Summary, Mind Map & Quiz',
        bodyAr: 'بعد التحويل تحصل فوراً على شرح مرتب، نقاط رئيسية، خريطة ذهنية، وأسئلة مراجعة جاهزة للمذاكرة.',
        bodyEn: 'Receive a structured explanation, key points, mind map, and review questions automatically.',
      },
    ],
  },
  {
    path: '/student/converted-lectures',
    icon: FolderCheck,
    color: '#6D28D9',
    shortAr: 'المحاضرات المحولة',
    shortEn: 'Converted',
    titleAr: 'مكتبة المحاضرات المحولة',
    titleEn: 'Converted Lectures Library',
    summaryAr: 'كل المحاضرات التي حولتها بالذكاء الاصطناعي مرتبة داخل مقرراتك الشخصية.',
    summaryEn: 'All your AI-converted lectures organized cleanly inside your personal courses.',
    sections: [
      {
        scrollRatio: 0,
        titleAr: '١. تصفية المحاضرات حسب المقرر',
        titleEn: '1. Filter by Personal Course',
        bodyAr: 'استخدم بطاقات المقررات والبحث في الأعلى لعرض محاضرات مادة محددة فقط أو إنشاء مقرر جديد.',
        bodyEn: 'Filter lectures by personal course or search by title at the top.',
      },
      {
        scrollRatio: 0.55,
        titleAr: '٢. فتح المحاضرة والمراجعة الذكية',
        titleEn: '2. Open & Review Any Lecture',
        bodyAr: 'اضغط على أي محاضرة لمراجعة الشرح الذكي، خريطة المفاهيم، أو نقلها لمقرر آخر بسهولة.',
        bodyEn: 'Click any lecture to review its AI explanation, concept map, or reassign its course.',
      },
    ],
  },
  {
    path: '/student/exam',
    icon: ClipboardList,
    color: '#D97706',
    shortAr: 'الاختبارات',
    shortEn: 'Exams',
    titleAr: 'الاختبارات والتقييمات',
    titleEn: 'Exams & Assessments',
    summaryAr: 'أدِّ اختبارات مدرسيك بمؤقت دقيق واعرف نتيجتك ومراجعة إجاباتك فوراً.',
    summaryEn: 'Take timed teacher exams and review your scores and answers immediately.',
    sections: [
      {
        scrollRatio: 0,
        titleAr: '١. الاختبارات المتاحة والمكتملة',
        titleEn: '1. Available & Completed Exams',
        bodyAr: 'تصفح الاختبارات المتاحة لك وتنقل بين المتاح والمكتمل لمعرفة درجاتك السابقة.',
        bodyEn: 'Browse available exams or switch to completed ones to review past grades.',
      },
      {
        scrollRatio: 0.55,
        titleAr: '٢. بدء الاختبار ونظام التركيز',
        titleEn: '2. Starting an Exam & Focus Mode',
        bodyAr: 'عند بدء الاختبار يبدأ المؤقت الزمني تلقائياً، وعند التسليم تظهر النتيجة والتصحيح الفوري.',
        bodyEn: 'Starting an exam launches the timer in focus mode; submitting grades objective questions instantly.',
      },
    ],
  },
  {
    path: '/student/homework',
    icon: FileText,
    color: '#EA580C',
    shortAr: 'الواجبات',
    shortEn: 'Homework',
    titleAr: 'الواجبات المنزلية',
    titleEn: 'Homework Assignments',
    summaryAr: 'تابع الواجبات المطلوبة منك، ارفع حلك (نص أو صورة/ملف)، واطّلع على تقييم المعلم.',
    summaryEn: 'Track pending assignments, submit text or file answers, and read teacher feedback.',
    sections: [
      {
        scrollRatio: 0,
        titleAr: '١. حالة الواجبات ومواعيد التسليم',
        titleEn: '1. Assignment Status & Deadlines',
        bodyAr: 'في الأعلى ترى ملخص الواجبات المطلوبة والمسلّمة والمصحّحة مع مواعيد التسليم.',
        bodyEn: 'See pending, submitted, and graded homework counts and due dates at the top.',
      },
      {
        scrollRatio: 0.55,
        titleAr: '٢. تسليم الواجب وملاحظات المعلم',
        titleEn: '2. Submitting & Teacher Feedback',
        bodyAr: 'افتح أي واجب لكتابة إجابتك أو رفع صور الحل، وبعد التصحيح ستجد الدرجة وملاحظة المعلم هنا.',
        bodyEn: 'Open any assignment to submit your answer or upload files, and check grades once reviewed.',
      },
    ],
  },
  {
    path: '/student/league',
    icon: Trophy,
    color: '#CA8A04',
    shortAr: 'الدوري',
    shortEn: 'Leagues',
    titleAr: 'دوري المتفوقين ودوري الجمهورية',
    titleEn: 'Course & Republic Leagues',
    summaryAr: 'نافس زملاءك على المراكز الأولى واجمع النقاط لترتقي في الترتيب.',
    summaryEn: 'Compete on leaderboards and earn points to climb the rankings.',
    sections: [
      {
        scrollRatio: 0,
        titleAr: '١. ترتيبك الحالي ونقاطك',
        titleEn: '1. Your Current Rank & Points',
        bodyAr: 'تابع مركزك في دوري المقرر ودوري الجمهورية العام وكم نقطة تحتاج للصعود للمركز التالي.',
        bodyEn: 'Track your rank in course and Republic leagues and see how close you are to the next tier.',
      },
      {
        scrollRatio: 0.55,
        titleAr: '٢. لوحة المتصدرين',
        titleEn: '2. Leaderboard Standings',
        bodyAr: 'انزل لأسفل لتشاهد قائمة الأوائل — حل الاختبارات والالتزام اليومي يرفعان ترتيبك باستمرار.',
        bodyEn: 'Scroll down to view top students — completing exams and streaks boosts your rank.',
      },
    ],
  },
  {
    path: '/student/gamification',
    icon: Flame,
    color: '#E11D48',
    shortAr: 'الإنجازات',
    shortEn: 'Achievements',
    titleAr: 'التحديات والأوسمة والنقاط',
    titleEn: 'Challenges, Badges & XP',
    summaryAr: 'أكمل التحديات الأسبوعية واجمع الأوسمة لتحفيزك على المذاكرة المستمرة.',
    summaryEn: 'Complete weekly quests and unlock badges to keep your study momentum high.',
    sections: [
      {
        scrollRatio: 0,
        titleAr: '١. مستواك ونقاط الخبرة (XP)',
        titleEn: '1. Your Level & XP Progress',
        bodyAr: 'شاهد مستواك الحالي وسجل النقاط التي كسبتها من الدروس والاختبارات والواجبات.',
        bodyEn: 'View your current level and recent XP rewards earned across lessons and exams.',
      },
      {
        scrollRatio: 0.55,
        titleAr: '٢. الأوسمة والتحديات المفتوحة',
        titleEn: '2. Unlockable Badges & Quests',
        bodyAr: 'انزل لاستكشاف الأوسمة التي حصلت عليها والتحديات القريبة من الاكتمال.',
        bodyEn: 'Scroll down to inspect earned badges and challenges close to completion.',
      },
    ],
  },
  {
    path: '/student/certificates',
    icon: Award,
    color: '#059669',
    shortAr: 'الشهادات',
    shortEn: 'Certificates',
    titleAr: 'شهادات التفوق المعتمدة',
    titleEn: 'Verified Certificates',
    summaryAr: 'استعرض وحمّل شهادات التقدير والتفوق الخاصة بك مع كود QR للتحقق.',
    summaryEn: 'View, download, and share your QR-verified certificates of excellence.',
    sections: [
      {
        scrollRatio: 0,
        titleAr: '١. شهاداتك المكتسبة',
        titleEn: '1. Earned Certificates',
        bodyAr: 'كل شهادة تحصل عليها من المقررات أو الدوريات تظهر هنا جاهزة للطباعة أو التحميل.',
        bodyEn: 'Every certificate earned from courses or leagues appears here ready to download.',
      },
      {
        scrollRatio: 0.55,
        titleAr: '٢. رمز التحقق والمشاركة',
        titleEn: '2. QR Verification & Sharing',
        bodyAr: 'يمكنك مشاركة الشهادة أو التحقق من صحتها عبر كود QR المدمج بها.',
        bodyEn: 'Share your achievement or verify authenticity using the embedded QR code.',
      },
    ],
  },
  {
    path: '/student/billing',
    icon: CreditCard,
    color: '#0F766E',
    shortAr: 'الباقة',
    shortEn: 'Billing',
    titleAr: 'باقتي والمدفوعات',
    titleEn: 'My Plan & Payments',
    summaryAr: 'تابع باقتك الحالية، رصيد استخدام الذكاء الاصطناعي، وسجل مدفوعاتك.',
    summaryEn: 'Manage your subscription plan, AI quota, and payment receipts.',
    sections: [
      {
        scrollRatio: 0,
        titleAr: '١. تفاصيل باقتك الحالية',
        titleEn: '1. Current Plan Details',
        bodyAr: 'تعرّف على مميزات باقتك الحالية وتاريخ التجديد وخيارات الترقية المتاحة.',
        bodyEn: 'Review your active plan features, renewal date, and available upgrades.',
      },
      {
        scrollRatio: 0.55,
        titleAr: '٢. سجل المدفوعات والفواتير',
        titleEn: '2. Payment History & Receipts',
        bodyAr: 'انزل لأسفل لمراجعة جميع مدفوعاتك وحالة كل طلب دفع بوضوح.',
        bodyEn: 'Scroll down to review past payments and invoice statuses.',
      },
    ],
  },
  {
    path: '/student/notifications',
    icon: Bell,
    color: '#2563EB',
    shortAr: 'الإشعارات',
    shortEn: 'Notifications',
    titleAr: 'مركز الإشعارات والتنبيهات',
    titleEn: 'Notifications Center',
    summaryAr: 'تابع أحدث تنبيهات الحصص الجديدة، الاختبارات، الدرجات، ورسائل المدرسين.',
    summaryEn: 'Stay updated on new lessons, exams, grades, and teacher announcements.',
    sections: [
      {
        scrollRatio: 0,
        titleAr: '١. فلترة الإشعارات غير المقروءة',
        titleEn: '1. Filter Unread Alerts',
        bodyAr: 'يمكنك عرض الإشعارات الجديدة فقط أو تعليم الكل كمقروء بضغطة واحدة.',
        bodyEn: 'Filter unread notifications or mark everything as read in one click.',
      },
      {
        scrollRatio: 0.55,
        titleAr: '٢. الانتقال السريع من الإشعار',
        titleEn: '2. Jump Directly to Action',
        bodyAr: 'اضغط على أي إشعار لينقلك مباشرةً إلى الحصة أو الامتحان أو الواجب المرتبط به.',
        bodyEn: 'Click any notification to jump straight to its related lesson, exam, or assignment.',
      },
    ],
  },
  {
    path: '/student/settings',
    icon: Settings,
    color: '#475569',
    shortAr: 'الإعدادات',
    shortEn: 'Settings',
    titleAr: 'إعدادات حسابك وربط ولي الأمر',
    titleEn: 'Account Settings & Parent Link',
    summaryAr: 'حدّث بياناتك وصفك الدراسي وأهداف المذاكرة، واحصل على كود ربط ولي الأمر.',
    summaryEn: 'Update your profile, grade, daily goals, and share your Parent Link code.',
    sections: [
      {
        scrollRatio: 0,
        titleAr: '١. بياناتك الشخصية والصف الدراسي',
        titleEn: '1. Profile & Grade Settings',
        bodyAr: 'تأكد من صحة اسمك وصفك الدراسي حتى تظهر لك المناهج والمقررات المناسبة لك.',
        bodyEn: 'Keep your name and grade accurate so you see the right curricula and courses.',
      },
      {
        scrollRatio: 0.55,
        titleAr: '٢. كود الطالب لربط ولي الأمر والأمان',
        titleEn: '2. Parent Link Code & Security',
        bodyAr: 'انزل للأسفل لنسخ «كود الطالب» ومشاركته مع ولي أمرك، أو لتحديث كلمة المرور وإعدادات التنبيهات.',
        bodyEn: 'Scroll down to copy your Student Code for your parent, or update password and preferences.',
      },
    ],
  },
];

const readSeenPages = (key) => {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeSeenPages = (key, pages) => {
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(new Set(pages))));
  } catch {
    // ignore storage errors
  }
};

const resolveGuideIndex = (pathname) => {
  const exact = STUDENT_PAGE_GUIDES.findIndex((g) => pathname === g.path);
  if (exact !== -1) return exact;
  const prefix = STUDENT_PAGE_GUIDES.findIndex((g) => pathname.startsWith(`${g.path}/`));
  return prefix !== -1 ? prefix : 0;
};

const smoothScrollToRatio = (ratio) => {
  if (typeof window === 'undefined') return;
  const docEl = document.documentElement;
  const maxScroll = Math.max(0, docEl.scrollHeight - window.innerHeight);
  const targetY = Math.round(maxScroll * Math.max(0, Math.min(1, ratio)));
  window.scrollTo({ top: targetY, behavior: 'smooth' });
};

export const StudentOnboardingTour = () => {
  const { isAuthenticated, currentRole, currentUser } = useAuth();
  const { lang, isRtl } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const isAr = lang === 'ar';

  const isStudentPortal =
    isAuthenticated &&
    currentRole === 'student' &&
    location.pathname.startsWith('/student');

  const uid = currentUser?.id || currentUser?.uuid || currentUser?.email || 'default';
  const tourDoneKey = `${TOUR_DONE_PREFIX}${uid}`;
  const seenPagesKey = `${SEEN_PAGES_PREFIX}${uid}`;

  // mode: 'closed' | 'tour' (full guided multi-page walk) | 'page' (contextual current-page scroll guide)
  const [mode, setMode] = useState('closed');
  const [pageIdx, setPageIdx] = useState(() => resolveGuideIndex(location.pathname));
  const [sectionIdx, setSectionIdx] = useState(0);
  const [targetRect, setTargetRect] = useState(null);
  const [examFocusHidden, setExamFocusHidden] = useState(false);
  const [viewportW, setViewportW] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );

  const isAutoScrollingRef = useRef(false);
  const autoScrollTimerRef = useRef(null);
  const dismissedForVisitRef = useRef(new Set());
  const quickStripRef = useRef(null);

  const activeGuide = useMemo(() => {
    if (mode === 'tour') {
      return STUDENT_PAGE_GUIDES[pageIdx] || STUDENT_PAGE_GUIDES[0];
    }
    return STUDENT_PAGE_GUIDES[resolveGuideIndex(location.pathname)] || STUDENT_PAGE_GUIDES[0];
  }, [mode, pageIdx, location.pathname]);

  const activeGuideIndex = useMemo(
    () => STUDENT_PAGE_GUIDES.findIndex((g) => g.path === activeGuide.path),
    [activeGuide.path]
  );

  const sections = useMemo(() => activeGuide.sections || [], [activeGuide]);
  const safeSectionIdx = Math.min(sectionIdx, Math.max(0, sections.length - 1));
  const activeSection = sections[safeSectionIdx] || sections[0];

  // Detect active exam focus mode (sidebar hidden while taking timed exam)
  useEffect(() => {
    if (!isStudentPortal) return undefined;
    const onFocusChange = (e) => {
      setExamFocusHidden(Boolean(e?.detail?.active));
    };
    window.addEventListener('mtfq:exam-focus-mode', onFocusChange);
    return () => window.removeEventListener('mtfq:exam-focus-mode', onFocusChange);
  }, [isStudentPortal]);

  // Helper: mark current page as seen
  const markPageSeen = useCallback(
    (path) => {
      const seen = readSeenPages(seenPagesKey);
      if (!seen.includes(path)) {
        writeSeenPages(seenPagesKey, [...seen, path]);
      }
    },
    [seenPagesKey]
  );

  // Helper: perform controlled smooth scroll without triggering manual-scroll jump jitter
  const scrollToSection = useCallback((idx, guideSections) => {
    const list = guideSections || [];
    const sec = list[idx];
    if (!sec) return;
    setSectionIdx(idx);
    isAutoScrollingRef.current = true;
    if (autoScrollTimerRef.current) {
      window.clearTimeout(autoScrollTimerRef.current);
    }
    smoothScrollToRatio(sec.scrollRatio);
    autoScrollTimerRef.current = window.setTimeout(() => {
      isAutoScrollingRef.current = false;
    }, 650);
  }, []);

  // 1) Auto-open full tour on very first visit to Student Portal
  useEffect(() => {
    if (!isStudentPortal || !currentUser || examFocusHidden) return undefined;
    let tourDone = false;
    try {
      tourDone = localStorage.getItem(tourDoneKey) === '1';
    } catch {
      tourDone = false;
    }

    if (!tourDone) {
      const timer = window.setTimeout(() => {
        const idx = resolveGuideIndex(location.pathname);
        setPageIdx(idx);
        setSectionIdx(0);
        setMode('tour');
      }, 600);
      return () => window.clearTimeout(timer);
    }

    return undefined;
  }, [isStudentPortal, currentUser, tourDoneKey, examFocusHidden, location.pathname]);

  // 2) Whenever student navigates to a new page:
  //    - If in 'tour' mode, sync pageIdx & reset sectionIdx to 0
  //    - If tour already done & this page hasn't been seen yet, auto-open compact per-page guide!
  useEffect(() => {
    if (!isStudentPortal || !currentUser || examFocusHidden) return undefined;
    const currentIdx = resolveGuideIndex(location.pathname);
    const currentGuidePath = STUDENT_PAGE_GUIDES[currentIdx].path;

    let tourDone = false;
    try {
      tourDone = localStorage.getItem(tourDoneKey) === '1';
    } catch {
      tourDone = false;
    }

    if (mode === 'tour') {
      const syncTimer = window.setTimeout(() => {
        setPageIdx(currentIdx);
        setSectionIdx(0);
      }, 0);
      return () => window.clearTimeout(syncTimer);
    }

    if (!tourDone) return undefined;

    const seen = readSeenPages(seenPagesKey);
    const alreadySeen = seen.includes(currentGuidePath);
    const dismissedThisVisit = dismissedForVisitRef.current.has(currentGuidePath);

    if (!alreadySeen && !dismissedThisVisit) {
      const timer = window.setTimeout(() => {
        setPageIdx(currentIdx);
        setSectionIdx(0);
        setMode('page');
      }, 450);
      return () => window.clearTimeout(timer);
    }

    return undefined;
  }, [
    isStudentPortal,
    currentUser,
    examFocusHidden,
    location.pathname,
    mode,
    tourDoneKey,
    seenPagesKey,
  ]);

  // 3) Listen for manual triggers from Sidebar or anywhere
  useEffect(() => {
    const onStartTour = () => {
      if (!isAuthenticated || currentRole !== 'student') return;
      const idx = resolveGuideIndex(location.pathname);
      setPageIdx(idx);
      setSectionIdx(0);
      setMode('tour');
    };
    const onOpenPageGuide = () => {
      if (!isAuthenticated || currentRole !== 'student') return;
      const idx = resolveGuideIndex(location.pathname);
      setPageIdx(idx);
      setSectionIdx(0);
      setMode('page');
    };

    window.addEventListener(STUDENT_TOUR_EVENT, onStartTour);
    window.addEventListener(STUDENT_PAGE_GUIDE_EVENT, onOpenPageGuide);
    return () => {
      window.removeEventListener(STUDENT_TOUR_EVENT, onStartTour);
      window.removeEventListener(STUDENT_PAGE_GUIDE_EVENT, onOpenPageGuide);
    };
  }, [isAuthenticated, currentRole, location.pathname]);

  // 4) Live Scroll Sync:
  //    - While open, scrolling down smoothly updates active section explanation to match where the student is!
  //    - If minimized on an unseen page and the student starts scrolling, gently wake up the page guide!
  useEffect(() => {
    if (!isStudentPortal || examFocusHidden) return undefined;

    const onScroll = () => {
      if (isAutoScrollingRef.current) return;

      const docEl = document.documentElement;
      const maxScroll = Math.max(1, docEl.scrollHeight - window.innerHeight);
      const ratio = Math.max(0, Math.min(1, window.scrollY / maxScroll));

      // Wake up page guide when student starts scrolling on an unseen page
      if (mode === 'closed' && window.scrollY > 110) {
        const idx = resolveGuideIndex(location.pathname);
        const guidePath = STUDENT_PAGE_GUIDES[idx].path;
        const seen = readSeenPages(seenPagesKey);
        if (!seen.includes(guidePath) && !dismissedForVisitRef.current.has(guidePath)) {
          setPageIdx(idx);
          setMode('page');
        }
        return;
      }

      if (mode === 'closed') return;

      const list = activeGuide.sections || [];
      if (list.length <= 1) return;

      // Pick the closest section based on scroll ratio
      let bestIdx = 0;
      for (let i = 0; i < list.length; i += 1) {
        const threshold = i === 0 ? 0 : Math.max(0.08, list[i].scrollRatio - 0.18);
        if (ratio >= threshold) {
          bestIdx = i;
        }
      }
      setSectionIdx((prev) => (prev === bestIdx ? prev : bestIdx));
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isStudentPortal, examFocusHidden, mode, location.pathname, seenPagesKey, activeGuide]);

  // 5) Spotlight matching Sidebar link on desktop while guide is open
  const syncSidebarSpotlight = useCallback(() => {
    if (typeof window === 'undefined') return;
    setViewportW(window.innerWidth);

    if (mode === 'closed' || window.innerWidth < 992) {
      setTargetRect(null);
      return;
    }

    const sidebar = document.querySelector('.app-sidebar');
    if (!sidebar) {
      setTargetRect(null);
      return;
    }

    const link = sidebar.querySelector(`a[href="${activeGuide.path}"]`);
    if (!link) {
      setTargetRect(null);
      return;
    }

    link.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const rect = link.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      setTargetRect({
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      });
    } else {
      setTargetRect(null);
    }
  }, [mode, activeGuide]);

  useEffect(() => {
    if (mode === 'closed') return undefined;
    const raf = window.requestAnimationFrame(syncSidebarSpotlight);
    const settle = window.setTimeout(syncSidebarSpotlight, 240);
    window.addEventListener('resize', syncSidebarSpotlight);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(settle);
      window.removeEventListener('resize', syncSidebarSpotlight);
    };
  }, [mode, activeGuide, syncSidebarSpotlight]);

  // Keep active quick-jump pill visible inside the horizontal strip
  useEffect(() => {
    if (mode !== 'tour' || !quickStripRef.current) return;
    const activeChip = quickStripRef.current.querySelector('[data-active-chip="true"]');
    if (activeChip) {
      activeChip.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    }
  }, [mode, activeGuideIndex]);

  // Navigation helpers
  const goToGuidePage = useCallback(
    (idx, nextMode) => {
      const clamped = Math.max(0, Math.min(STUDENT_PAGE_GUIDES.length - 1, idx));
      const target = STUDENT_PAGE_GUIDES[clamped];
      if (!target) return;
      setPageIdx(clamped);
      setSectionIdx(0);
      if (nextMode) setMode(nextMode);
      if (location.pathname !== target.path) {
        navigate(target.path);
      }
      isAutoScrollingRef.current = true;
      if (autoScrollTimerRef.current) window.clearTimeout(autoScrollTimerRef.current);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      autoScrollTimerRef.current = window.setTimeout(() => {
        isAutoScrollingRef.current = false;
      }, 650);
    },
    [location.pathname, navigate]
  );

  const closeAndRemember = useCallback(
    (finishTour = false) => {
      markPageSeen(activeGuide.path);
      dismissedForVisitRef.current.add(activeGuide.path);
      if (finishTour || mode === 'tour') {
        try {
          localStorage.setItem(tourDoneKey, '1');
        } catch {
          // ignore
        }
      }
      setMode('closed');
      setTargetRect(null);
    },
    [activeGuide, markPageSeen, mode, tourDoneKey]
  );

  const handleWalkNextInPage = useCallback(() => {
    if (safeSectionIdx < sections.length - 1) {
      scrollToSection(safeSectionIdx + 1, sections);
      return;
    }
    // Finished all sections on this page!
    markPageSeen(activeGuide.path);
    if (activeGuideIndex < STUDENT_PAGE_GUIDES.length - 1) {
      goToGuidePage(activeGuideIndex + 1, mode);
    } else {
      closeAndRemember(true);
    }
  }, [
    safeSectionIdx,
    sections,
    scrollToSection,
    markPageSeen,
    activeGuide,
    activeGuideIndex,
    goToGuidePage,
    mode,
    closeAndRemember,
  ]);

  const handleWalkPrev = useCallback(() => {
    if (safeSectionIdx > 0) {
      scrollToSection(safeSectionIdx - 1, sections);
      return;
    }
    if (activeGuideIndex > 0) {
      goToGuidePage(activeGuideIndex - 1, mode);
    }
  }, [safeSectionIdx, sections, scrollToSection, activeGuideIndex, goToGuidePage, mode]);

  // Escape closes the guide cleanly
  useEffect(() => {
    if (mode === 'closed') return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeAndRemember(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mode, closeAndRemember]);

  if (!isStudentPortal || examFocusHidden) return null;

  const isDesktop = viewportW >= 992;
  const GuideIcon = activeGuide.icon;
  const accent = activeGuide.color || '#0284C7';
  const isLastPage = activeGuideIndex === STUDENT_PAGE_GUIDES.length - 1;
  const isLastSection = safeSectionIdx >= sections.length - 1;
  const isFirstOverall = activeGuideIndex === 0 && safeSectionIdx === 0;
  const nextPageGuide = !isLastPage ? STUDENT_PAGE_GUIDES[activeGuideIndex + 1] : null;

  // Minimized state: tiny unobtrusive floating "دليل الصفحة" pill button
  if (mode === 'closed') {
    return (
      <button
        type="button"
        onClick={() => {
          const idx = resolveGuideIndex(location.pathname);
          setPageIdx(idx);
          setSectionIdx(0);
          setMode('page');
        }}
        dir={isRtl ? 'rtl' : 'ltr'}
        aria-label={isAr ? 'افتح دليل هذه الصفحة' : 'Open page guide'}
        style={{
          position: 'fixed',
          bottom: isDesktop ? '22px' : '16px',
          [isRtl ? 'left' : 'right']: isDesktop ? '22px' : '14px',
          zIndex: 9980,
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          padding: '10px 15px',
          borderRadius: '999px',
          border: `1.5px solid ${accent}44`,
          backgroundColor: 'var(--bg-surface)',
          color: 'var(--text-primary)',
          boxShadow: '0 10px 28px rgba(6, 20, 42, 0.18)',
          cursor: 'pointer',
          fontSize: '12.5px',
          fontWeight: '800',
          fontFamily: isAr ? 'var(--font-arabic, sans-serif)' : 'inherit',
        }}
      >
        <span
          style={{
            width: '26px',
            height: '26px',
            borderRadius: '999px',
            backgroundColor: `${accent}18`,
            color: accent,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Compass size={15} />
        </span>
        <span>{isAr ? 'اشرح لي الصفحة' : 'Guide this page'}</span>
      </button>
    );
  }

  return (
    <>
      {/* Subtle Glowing Ring on the Active Sidebar Nav Item (Desktop, non-blocking!) */}
      {isDesktop && targetRect && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            top: `${targetRect.top - 3}px`,
            left: `${targetRect.left - 3}px`,
            width: `${targetRect.width + 6}px`,
            height: `${targetRect.height + 6}px`,
            borderRadius: '13px',
            border: `2.5px solid ${accent}`,
            backgroundColor: `${accent}14`,
            boxShadow: `0 0 0 5px ${accent}2B`,
            zIndex: 9985,
            pointerEvents: 'none',
            transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
      )}

      {/* Non-Blocking Floating Coach Card (Live page stays 100% visible & scrollable!) */}
      <aside
        role="dialog"
        aria-label={isAr ? activeGuide.titleAr : activeGuide.titleEn}
        dir={isRtl ? 'rtl' : 'ltr'}
        style={{
          position: 'fixed',
          bottom: isDesktop ? '20px' : '12px',
          [isRtl ? 'left' : 'right']: isDesktop ? '22px' : '12px',
          width: isDesktop ? '420px' : 'calc(100vw - 24px)',
          maxWidth: '430px',
          maxHeight: 'calc(100dvh - 84px)',
          overflowY: 'auto',
          zIndex: 9995,
          backgroundColor: 'var(--bg-surface)',
          border: `1.5px solid ${accent}55`,
          borderRadius: '20px',
          padding: '16px 18px',
          boxShadow: '0 20px 50px rgba(6, 20, 42, 0.24)',
          fontFamily: isAr ? 'var(--font-arabic, sans-serif)' : 'inherit',
        }}
      >
        {/* Top Row: Mode badge + Toggle Full Tour + Close */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            marginBottom: '10px',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 10px',
              borderRadius: '999px',
              backgroundColor: `${accent}16`,
              color: accent,
              fontSize: '11px',
              fontWeight: '800',
            }}
          >
            <Sparkles size={12} />
            <span>
              {mode === 'tour'
                ? isAr
                  ? `جولة المنصة • صفحة ${activeGuideIndex + 1} من ${STUDENT_PAGE_GUIDES.length}`
                  : `Platform Tour • Page ${activeGuideIndex + 1}/${STUDENT_PAGE_GUIDES.length}`
                : isAr
                  ? 'مرشد الصفحة التفاعلي'
                  : 'Interactive Page Guide'}
            </span>
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {mode === 'page' && (
              <button
                type="button"
                onClick={() => setMode('tour')}
                style={{
                  padding: '4px 8px',
                  borderRadius: '8px',
                  border: `1px solid ${accent}44`,
                  backgroundColor: `${accent}0F`,
                  color: accent,
                  fontSize: '11px',
                  fontWeight: '800',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                {isAr ? 'كل الصفحات' : 'All Pages'}
              </button>
            )}
            <button
              type="button"
              onClick={() => closeAndRemember(false)}
              aria-label={isAr ? 'إغلاق المرشد' : 'Close guide'}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px',
                padding: '4px 8px',
                borderRadius: '8px',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-secondary)',
                fontSize: '11px',
                fontWeight: '700',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              <span>{isAr ? 'إخفاء' : 'Hide'}</span>
              <X size={13} />
            </button>
          </div>
        </div>

        {/* Quick-Jump Horizontal Strip (in Full Tour mode for effortless 1-click navigation) */}
        {mode === 'tour' && (
          <div
            ref={quickStripRef}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              overflowX: 'auto',
              paddingBottom: '8px',
              marginBottom: '10px',
              scrollbarWidth: 'thin',
            }}
          >
            {STUDENT_PAGE_GUIDES.map((item, idx) => {
              const active = idx === activeGuideIndex;
              return (
                <button
                  key={item.path}
                  type="button"
                  data-active-chip={active ? 'true' : 'false'}
                  onClick={() => goToGuidePage(idx, 'tour')}
                  style={{
                    flexShrink: 0,
                    padding: '5px 10px',
                    borderRadius: '999px',
                    border: active ? `1.5px solid ${item.color}` : '1px solid var(--border-subtle)',
                    backgroundColor: active ? `${item.color}18` : 'var(--bg-subtle)',
                    color: active ? item.color : 'var(--text-secondary)',
                    fontSize: '11px',
                    fontWeight: active ? '800' : '600',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {isAr ? item.shortAr : item.shortEn}
                </button>
              );
            })}
          </div>
        )}

        {/* Page Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
          <div
            style={{
              width: '38px',
              height: '38px',
              borderRadius: '12px',
              backgroundColor: `${accent}18`,
              color: accent,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <GuideIcon size={20} />
          </div>
          <div style={{ minWidth: 0 }}>
            <h3
              style={{
                fontSize: '14.5px',
                fontWeight: '900',
                color: 'var(--text-primary)',
                margin: 0,
                lineHeight: 1.35,
              }}
            >
              {isAr ? activeGuide.titleAr : activeGuide.titleEn}
            </h3>
            <p
              style={{
                fontSize: '12px',
                color: 'var(--text-secondary)',
                margin: '2px 0 0 0',
                lineHeight: 1.45,
              }}
            >
              {isAr ? activeGuide.summaryAr : activeGuide.summaryEn}
            </p>
          </div>
        </div>

        {/* Scroll-Synced Active Section Card */}
        {activeSection && (
          <div
            style={{
              backgroundColor: 'var(--bg-subtle)',
              border: `1px solid ${accent}33`,
              borderRadius: '14px',
              padding: '11px 13px',
              marginBottom: '12px',
            }}
          >
            {/* Section Pills (click to auto-scroll smoothly to that part of the page) */}
            {sections.length > 1 && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  marginBottom: '8px',
                  flexWrap: 'wrap',
                }}
              >
                {sections.map((sec, idx) => {
                  const isCurrentSec = idx === safeSectionIdx;
                  return (
                    <button
                      key={sec.titleEn}
                      type="button"
                      onClick={() => scrollToSection(idx, sections)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '3px 9px',
                        borderRadius: '999px',
                        border: isCurrentSec
                          ? `1px solid ${accent}`
                          : '1px solid var(--border-subtle)',
                        backgroundColor: isCurrentSec ? accent : 'var(--bg-surface)',
                        color: isCurrentSec ? '#FFFFFF' : 'var(--text-secondary)',
                        fontSize: '11px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        fontFamily: 'inherit',
                      }}
                    >
                      <MapPin size={10} />
                      <span>{isAr ? `الجزء ${idx + 1}` : `Part ${idx + 1}`}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div
              style={{
                fontSize: '13px',
                fontWeight: '800',
                color: 'var(--text-primary)',
                marginBottom: '4px',
              }}
            >
              {isAr ? activeSection.titleAr : activeSection.titleEn}
            </div>
            <div
              style={{
                fontSize: '12.5px',
                color: 'var(--text-secondary)',
                lineHeight: 1.6,
              }}
            >
              {isAr ? activeSection.bodyAr : activeSection.bodyEn}
            </div>
          </div>
        )}

        {/* Footer Controls: Easy Scroll-Walk + Auto Page-to-Page Navigation */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            onClick={handleWalkPrev}
            disabled={isFirstOverall}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '7px 12px',
              borderRadius: '10px',
              border: '1px solid var(--border-medium)',
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-primary)',
              fontSize: '12px',
              fontWeight: '700',
              cursor: isFirstOverall ? 'not-allowed' : 'pointer',
              opacity: isFirstOverall ? 0.45 : 1,
              fontFamily: 'inherit',
            }}
          >
            {isRtl ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
            <span>{isAr ? 'السابق' : 'Back'}</span>
          </button>

          <button
            type="button"
            onClick={() => closeAndRemember(mode === 'tour')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '7px 10px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: 'transparent',
              color: 'var(--text-secondary)',
              fontSize: '11.5px',
              fontWeight: '700',
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            <CheckCircle2 size={13} color={accent} />
            <span>{isAr ? 'فهمت' : 'Got it'}</span>
          </button>

          <button
            type="button"
            onClick={handleWalkNextInPage}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '8px 14px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: accent,
              color: '#FFFFFF',
              fontSize: '12px',
              fontWeight: '800',
              cursor: 'pointer',
              fontFamily: 'inherit',
              boxShadow: `0 6px 16px ${accent}38`,
            }}
          >
            {!isLastSection ? (
              <>
                <ArrowDown size={13} />
                <span>{isAr ? 'انزل للجزء التالي' : 'Scroll to next part'}</span>
              </>
            ) : nextPageGuide ? (
              <>
                <span>
                  {isAr
                    ? `الصفحة التالية: ${nextPageGuide.shortAr}`
                    : `Next: ${nextPageGuide.shortEn}`}
                </span>
                {isRtl ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
              </>
            ) : (
              <span>{isAr ? 'إنهاء الجولة!' : 'Finish Tour!'}</span>
            )}
          </button>
        </div>
      </aside>
    </>
  );
};

export default StudentOnboardingTour;
