/**
 * Motafawweq — Zero-Token Instant Local Command Router (< 10ms, 0 HTTP calls, 0 AI tokens)
 *
 * Memorizes all authorized platform pages per role, theme/language switches, and answers
 * common read questions directly from the user's prefetched live snapshot in milliseconds.
 * Any write/mutation or complex command falls through immediately to Laravel's fast engine.
 */

import { matchPlatformKnowledgeQuery } from './platformKnowledgeBase';

function normalizeArabic(text) {
  return String(text || '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[؟?!،,.]/g, ' ')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function hasAny(haystack, needles) {
  return needles.some((n) => n && haystack.includes(n));
}

const WRITE_VERBS = [
  'انشئ', 'انشا', 'انشاء', 'اعمل', 'ضيف', 'اضف', 'سجل', 'كريت', 'امسح', 'احذف', 'حذف', 'شيل',
  'عدل', 'غير اسم', 'غير الصف', 'غير هدف', 'غير مادت', 'غير تليفون', 'غير رقم', 'خلي اسم', 'خلي الصف',
  'حدث', 'ابعت', 'ارسل', 'انضم', 'ادخل بكود', 'غادر', 'اخرج من', 'اقبل', 'ارفض', 'انشر',
  'اقرا كل الاشعارات', 'علم الاشعارات', 'صفر الاشعارات', 'تصفير الاشعارات',
  'create', 'add', 'new', 'make', 'delete', 'remove', 'update', 'edit', 'change my', 'send', 'join', 'leave', 'publish', 'mark all',
];

const ROLE_ROUTE_CATALOG = {
  guest: [
    { path: '/register', labelAr: 'إنشاء حساب جديد', labelEn: 'Create Account', keys: ['تسجيل', 'سجل', 'حساب جديد', 'انشاء حساب', 'ريجيستر', 'register', 'sign up', 'signup'] },
    { path: '/login', labelAr: 'تسجيل الدخول', labelEn: 'Sign In', keys: ['دخول', 'تسجيل الدخول', 'لوجن', 'login', 'sign in'] },
    { path: '/pricing', labelAr: 'الباقات والأسعار', labelEn: 'Plans & Pricing', keys: ['اسعار', 'باقات', 'pricing', 'plans'] },
    { path: '/features', labelAr: 'مميزات المنصة', labelEn: 'Platform Features', keys: ['مميزات', 'features'] },
    { path: '/marketplace', labelAr: 'سوق المعلمين والمقررات', labelEn: 'Marketplace', keys: ['سوق', 'معلمين', 'كورسات', 'مقررات', 'marketplace', 'teachers'] },
    { path: '/verify', labelAr: 'التحقق من الشهادات', labelEn: 'Verify Certificate', keys: ['تحقق', 'شهاده', 'شهادات', 'verify', 'certificate'] },
    { path: '/', labelAr: 'الصفحة الرئيسية', labelEn: 'Home', keys: ['رئيسيه', 'الرئيسيه', 'home'] },
  ],
  teacher: [
    { path: '/teacher/courses', labelAr: 'المقررات والمناهج', labelEn: 'Courses', keys: ['مقررات', 'كورسات', 'مناهج', 'courses'] },
    { path: '/teacher/studio', labelAr: 'استوديو التسجيل والحصص', labelEn: 'Recording Studio', keys: ['استوديو', 'تسجيل', 'حصص', 'فيديوهات', 'studio', 'lessons'] },
    { path: '/teacher/workspace', labelAr: 'مساحة عمل الحصة', labelEn: 'Lesson Workspace', keys: ['مساحه العمل', 'خريطه الحصه', 'workspace'] },
    { path: '/teacher/classes', labelAr: 'المجموعات والقاعات', labelEn: 'Study Groups', keys: ['مجموعات', 'جروبات', 'قاعات', 'classes', 'groups'] },
    { path: '/teacher/schedule', labelAr: 'جدول المواعيد الأسبوعي', labelEn: 'Weekly Schedule', keys: ['جدول', 'مواعيد', 'schedule'] },
    { path: '/teacher/students', labelAr: 'سجل الطلاب', labelEn: 'Student Roster', keys: ['طلاب', 'سجل الطلاب', 'students', 'roster'] },
    { path: '/teacher/exams', labelAr: 'الامتحانات وبنك الأسئلة', labelEn: 'Exams', keys: ['امتحانات', 'اختبارات', 'بنك الاسئله', 'exams'] },
    { path: '/teacher/homework', labelAr: 'الواجبات والتصحيح', labelEn: 'Homework', keys: ['واجبات', 'تصحيح', 'homework'] },
    { path: '/teacher/league', labelAr: 'دوري المتفوقين', labelEn: 'Course League', keys: ['دوري', 'متصدرين', 'league'] },
    { path: '/teacher/certificates', labelAr: 'الشهادات المعتمدة', labelEn: 'Certificates', keys: ['شهادات', 'certificates'] },
    { path: '/teacher/financials', labelAr: 'الأرباح والمحفظة', labelEn: 'Financials', keys: ['ارباح', 'محفظه', 'ماليات', 'فلوس', 'financials'] },
    { path: '/teacher/billing', labelAr: 'الاشتراك والباقات', labelEn: 'Billing & Plans', keys: ['اشتراك', 'باقات', 'فواتير', 'billing', 'plans'] },
    { path: '/teacher/notifications', labelAr: 'الإشعارات', labelEn: 'Notifications', keys: ['اشعارات', 'تنبيهات', 'notifications'] },
    { path: '/teacher/settings', labelAr: 'إعدادات الحساب', labelEn: 'Settings', keys: ['اعدادات', 'حساب', 'بروفايل', 'settings'] },
    { path: '/teacher/dashboard', labelAr: 'لوحة المعلم الرئيسية', labelEn: 'Teacher Dashboard', keys: ['رئيسيه', 'لوحه التحكم', 'لوحه المعلم', 'dashboard', 'home'] },
  ],
  student: [
    { path: '/student/courses', labelAr: 'مقرراتي الدراسية', labelEn: 'My Courses', keys: ['مقررات', 'كورسات', 'مواد', 'courses'] },
    { path: '/student/groups', labelAr: 'مجموعاتي الدراسية', labelEn: 'My Groups', keys: ['مجموعات', 'جروبات', 'groups', 'classes'] },
    { path: '/student/schedule', labelAr: 'جدول المواعيد والمذاكرة', labelEn: 'Study Schedule', keys: ['جدول', 'مواعيد', 'schedule'] },
    { path: '/student/homework', labelAr: 'الواجبات', labelEn: 'Homework', keys: ['واجبات', 'واجب', 'homework'] },
    { path: '/student/exam', labelAr: 'الامتحانات', labelEn: 'Exams', keys: ['امتحانات', 'اختبارات', 'امتحان', 'exams', 'exam'] },
    { path: '/student/quiz', labelAr: 'الكويزات والتدريبات', labelEn: 'Quizzes', keys: ['كويز', 'تدريبات', 'quiz', 'quizzes'] },
    { path: '/student/smart-lecture', labelAr: 'تحويل المحاضرة الذكية', labelEn: 'Smart Lecture', keys: ['محاضره ذكيه', 'تحويل محاضره', 'smart lecture'] },
    { path: '/student/converted-lectures', labelAr: 'المحاضرات المحولة', labelEn: 'Converted Lectures', keys: ['محاضرات محوله', 'ارشيف', 'converted'] },
    { path: '/student/revision', labelAr: 'المراجعة الذكية', labelEn: 'Smart Revision', keys: ['مراجعه', 'revision'] },
    { path: '/student/weak-areas', labelAr: 'نقاط الضعف', labelEn: 'Weak Areas', keys: ['نقاط الضعف', 'اخطائي', 'ضعف', 'weak'] },
    { path: '/student/league', labelAr: 'دوري المتفوقين', labelEn: 'League', keys: ['دوري', 'متصدرين', 'league'] },
    { path: '/student/gamification', labelAr: 'الإنجازات والجوائز', labelEn: 'Achievements', keys: ['انجازات', 'جوائز', 'نقاط', 'gamification', 'achievements'] },
    { path: '/student/certificates', labelAr: 'الشهادات المعتمدة', labelEn: 'Certificates', keys: ['شهادات', 'certificates'] },
    { path: '/student/billing', labelAr: 'الاشتراك والباقات', labelEn: 'Subscription', keys: ['اشتراك', 'باقات', 'billing'] },
    { path: '/student/notifications', labelAr: 'الإشعارات', labelEn: 'Notifications', keys: ['اشعارات', 'تنبيهات', 'notifications'] },
    { path: '/student/settings', labelAr: 'إعدادات الحساب', labelEn: 'Settings', keys: ['اعدادات', 'حساب', 'settings'] },
    { path: '/student/dashboard', labelAr: 'الرئيسية', labelEn: 'Dashboard', keys: ['رئيسيه', 'لوحه التحكم', 'dashboard', 'home'] },
  ],
  center: [
    { path: '/center/groups', labelAr: 'المجموعات والطلاب والحضور', labelEn: 'Groups & Attendance', keys: ['مجموعات', 'طلاب', 'حضور', 'groups', 'attendance'] },
    { path: '/center/halls', labelAr: 'الفروع والقاعات والجدول', labelEn: 'Branches & Halls', keys: ['فروع', 'قاعات', 'جدول', 'halls', 'rooms', 'branches'] },
    { path: '/center/exams', labelAr: 'امتحانات السنتر', labelEn: 'Center Exams', keys: ['امتحانات', 'exams'] },
    { path: '/center/homework', labelAr: 'واجبات السنتر', labelEn: 'Center Homework', keys: ['واجبات', 'homework'] },
    { path: '/center/operations', labelAr: 'المالية والتسويات والموظفين', labelEn: 'Operations & Finance', keys: ['عمليات', 'ماليه', 'موظفين', 'تسويات', 'operations', 'financials'] },
    { path: '/center/billing', labelAr: 'الاشتراك والباقات', labelEn: 'Billing & Plans', keys: ['اشتراك', 'باقات', 'billing'] },
    { path: '/center/notifications', labelAr: 'الإشعارات', labelEn: 'Notifications', keys: ['اشعارات', 'notifications'] },
    { path: '/center/settings', labelAr: 'إعدادات السنتر', labelEn: 'Center Settings', keys: ['اعدادات', 'مهام', 'settings'] },
    { path: '/center/dashboard', labelAr: 'لوحة السنتر الرئيسية', labelEn: 'Center Dashboard', keys: ['رئيسيه', 'لوحه السنتر', 'dashboard'] },
  ],
  parent: [
    { path: '/parent/notifications', labelAr: 'إشعارات ولي الأمر', labelEn: 'Notifications', keys: ['اشعارات', 'تنبيهات', 'notifications'] },
    { path: '/parent/dashboard', labelAr: 'بوابة ولي الأمر', labelEn: 'Parent Portal', keys: ['رئيسيه', 'ابنائي', 'اولادي', 'بوابه', 'dashboard'] },
  ],
  admin: [
    { path: '/admin/dashboard?tab=users', labelAr: 'إدارة المستخدمين', labelEn: 'Users Management', keys: ['مستخدمين', 'اعضاء', 'users'] },
    { path: '/admin/dashboard?tab=courses', labelAr: 'إدارة المقررات', labelEn: 'Courses Moderation', keys: ['مقررات', 'كورسات', 'courses'] },
    { path: '/admin/dashboard?tab=ministry', labelAr: 'مناهج الوزارة', labelEn: 'Ministry Curricula', keys: ['وزاره', 'مناهج الوزاره', 'ministry'] },
    { path: '/admin/dashboard?tab=financials', labelAr: 'الماليات والاشتراكات', labelEn: 'Financials & Plans', keys: ['ماليات', 'اشتراكات', 'فواتير', 'financials'] },
    { path: '/admin/dashboard?tab=champions', labelAr: 'أبطال ودوري الجمهورية', labelEn: 'Champions & League', keys: ['ابطال', 'دوري', 'champions'] },
    { path: '/admin/dashboard?tab=announcements', labelAr: 'الإعلانات العامة', labelEn: 'Announcements', keys: ['اعلانات', 'announcements'] },
    { path: '/admin/dashboard?tab=attendance', labelAr: 'حضور البوابات', labelEn: 'Gate Attendance', keys: ['حضور', 'بوابات', 'attendance'] },
    { path: '/admin/dashboard?tab=system', labelAr: 'إعدادات النظام والأمان', labelEn: 'System & Audit', keys: ['نظام', 'امان', 'سجلات', 'system'] },
    { path: '/admin/notifications', labelAr: 'إشعارات السوبر أدمن', labelEn: 'Admin Notifications', keys: ['اشعارات', 'notifications'] },
    { path: '/admin/dashboard', labelAr: 'لوحة إدارة المنصة', labelEn: 'Admin Dashboard', keys: ['رئيسيه', 'اداره', 'لوحه الادمن', 'dashboard'] },
  ],
};

/**
 * Attempt to resolve a command locally in < 10ms with 0 HTTP calls and 0 AI tokens.
 * Returns null if the command requires server execution (DB writes/fresh reads) or LLM reasoning.
 */
export function matchInstantCommand({
  text,
  role,
  lang = 'ar',
  snapshot = null,
  hasPendingConfirmation = false,
  userName = '',
  starters = [],
}) {
  if (!text || hasPendingConfirmation) return null;
  const norm = normalizeArabic(text);
  if (!norm) return null;
  const isAr = lang !== 'en';

  // Never intercept write / mutation / deletion / creation intents — send straight to Laravel fast engine!
  if (hasAny(norm, WRITE_VERBS)) {
    return null;
  }

  // 1. Theme Switching (< 5ms)
  if (hasAny(norm, ['الوضع الليلي', 'وضع ليلي', 'الوضع الداكن', 'وضع داكن', 'دارك مود', 'دارك', 'ضلمه', 'dark mode', 'switch to dark', 'enable dark'])) {
    const reply = isAr ? 'تم تفعيل الوضع الداكن.' : 'Switched to dark mode.';
    return {
      instant: true,
      reply,
      spoken_reply: reply,
      actions: [{ ok: true, tool: 'toggle_theme', title_ar: reply, title_en: 'Dark Mode Enabled', data: { mode: 'dark' } }],
      ui_effects: [{ type: 'theme', mode: 'dark' }],
      suggestions: [],
    };
  }

  if (hasAny(norm, ['الوضع النهاري', 'وضع نهاري', 'الوضع الفاتح', 'وضع فاتح', 'لايت مود', 'light mode', 'switch to light', 'enable light'])) {
    const reply = isAr ? 'تم تفعيل الوضع الفاتح.' : 'Switched to light mode.';
    return {
      instant: true,
      reply,
      spoken_reply: reply,
      actions: [{ ok: true, tool: 'toggle_theme', title_ar: reply, title_en: 'Light Mode Enabled', data: { mode: 'light' } }],
      ui_effects: [{ type: 'theme', mode: 'light' }],
      suggestions: [],
    };
  }

  // 2. Language Switching (< 5ms)
  if (hasAny(norm, ['حول للانجليزي', 'غير اللغه للانجليزي', 'لغه انجليزيه', 'switch to english', 'change language to english'])) {
    const reply = 'Switched interface language to English.';
    return {
      instant: true,
      reply,
      spoken_reply: reply,
      actions: [{ ok: true, tool: 'switch_language', title_ar: 'تحويل اللغة للإنجليزية', title_en: reply, data: { lang: 'en' } }],
      ui_effects: [{ type: 'language', lang: 'en' }],
      suggestions: [],
    };
  }

  if (hasAny(norm, ['حول للعربي', 'غير اللغه للعربي', 'لغه عربيه', 'switch to arabic', 'change language to arabic'])) {
    const reply = 'تم تحويل لغة المنصة إلى العربية.';
    return {
      instant: true,
      reply,
      spoken_reply: reply,
      actions: [{ ok: true, tool: 'switch_language', title_ar: reply, title_en: 'Switched to Arabic', data: { lang: 'ar' } }],
      ui_effects: [{ type: 'language', lang: 'ar' }],
      suggestions: [],
    };
  }

  // 2B. Global Search Modal (< 5ms)
  if (hasAny(norm, ['افتح البحث', 'ابحث في المنصه', 'دور في المنصه', 'open search', 'search platform'])) {
    const reply = isAr ? 'فتحتلك البحث الشامل.' : 'Opened global search.';
    return {
      instant: true,
      reply,
      spoken_reply: reply,
      actions: [{ ok: true, tool: 'open_search', title_ar: 'فتح البحث الشامل', title_en: 'Open Search' }],
      ui_effects: [{ type: 'open_search' }],
      suggestions: [],
    };
  }

  // 3. Cached Live Snapshot Instant Answers (< 5ms, 0 HTTP calls!)
  if (snapshot && typeof snapshot === 'object') {
    const isAsk = hasAny(norm, ['عندي كام', 'كام ', 'كم ', 'ملخص', 'احصائيات', 'ايه ', 'مقرراتي', 'مجموعاتي', 'قاعاتي', 'فروعي', 'ابنائي', 'how many', 'summary', 'my stats', 'list my']);
    if (isAsk) {
      if (role === 'teacher') {
        if (hasAny(norm, ['احصائيات', 'ملخص', 'عندي كام طالب', 'عدد الطلاب', 'my stats', 'summary'])) {
          const reply = isAr
            ? `عندك حالياً ${snapshot.courses_count ?? 0} مقرر، و${snapshot.lessons_count ?? 0} حصة، و${snapshot.groups_count ?? 0} مجموعة دراسية، بإجمالي ${snapshot.students_count ?? 0} طالب.`
            : `You have ${snapshot.courses_count ?? 0} courses, ${snapshot.lessons_count ?? 0} lessons, ${snapshot.groups_count ?? 0} groups, and ${snapshot.students_count ?? 0} students.`;
          return {
            instant: true,
            reply,
            spoken_reply: reply,
            actions: [{ ok: true, tool: 'teacher_get_dashboard_summary', title_ar: 'ملخص لوحة المعلم', title_en: 'Dashboard Summary', action_url: '/teacher/dashboard' }],
            ui_effects: [],
            suggestions: isAr ? ['افتح صفحة المقررات', 'أنشئ مقرر جديد'] : ['Open Courses'],
          };
        }
        if (hasAny(norm, ['مقررات', 'كورسات', 'مقرر', 'courses']) && !hasAny(norm, ['افتح', 'وديني', 'روح', 'open'])) {
          const list = Array.isArray(snapshot.courses) ? snapshot.courses : [];
          const names = list.slice(0, 5).map((c) => c.title_ar).join('، ');
          const reply = list.length === 0
            ? (isAr ? 'معندكش أي مقررات حالياً. قولي أنشئ مقرر جديد وهعملهولك فوراً.' : 'You have no courses yet.')
            : (isAr ? `عندك ${snapshot.courses_count ?? list.length} مقرر: ${names}.` : `You have ${snapshot.courses_count ?? list.length} courses: ${names}.`);
          return {
            instant: true,
            reply,
            spoken_reply: reply,
            actions: [{ ok: true, tool: 'teacher_list_courses', title_ar: 'مقرراتك الحالية', title_en: 'Your Courses', action_url: '/teacher/courses' }],
            ui_effects: [],
            suggestions: isAr ? ['افتح صفحة المقررات'] : ['Open Courses'],
          };
        }
        if (hasAny(norm, ['مجموعات', 'جروبات', 'اكواد', 'groups']) && !hasAny(norm, ['افتح', 'وديني', 'روح', 'open'])) {
          const list = Array.isArray(snapshot.groups) ? snapshot.groups : [];
          const names = list.slice(0, 5).map((g) => `${g.name_ar} (${g.join_code})`).join('، ');
          const reply = list.length === 0
            ? (isAr ? 'معندكش مجموعات دراسية حالياً.' : 'You have no study groups yet.')
            : (isAr ? `عندك ${snapshot.groups_count ?? list.length} مجموعة: ${names}.` : `You have ${snapshot.groups_count ?? list.length} groups.`);
          return {
            instant: true,
            reply,
            spoken_reply: reply,
            actions: [{ ok: true, tool: 'teacher_list_groups', title_ar: 'مجموعاتك الدراسية', title_en: 'Your Study Groups', action_url: '/teacher/classes' }],
            ui_effects: [],
            suggestions: isAr ? ['افتح المجموعات'] : ['Open Groups'],
          };
        }
      }

      if (role === 'student' && hasAny(norm, ['مجموعات', 'جروبات', 'groups']) && !hasAny(norm, ['افتح', 'وديني', 'روح', 'open'])) {
        const list = Array.isArray(snapshot.groups) ? snapshot.groups : [];
        const names = list.slice(0, 5).map((g) => g.name_ar).join('، ');
        const reply = list.length === 0
          ? (isAr ? 'لسه مش منضم لأي مجموعة حالياً.' : 'You are not enrolled in any group yet.')
          : (isAr ? `أنت منضم في ${list.length} مجموعة: ${names}.` : `You are in ${list.length} groups: ${names}.`);
        return {
          instant: true,
          reply,
          spoken_reply: reply,
          actions: [{ ok: true, tool: 'student_list_groups', title_ar: 'مجموعاتك الدراسية', title_en: 'My Groups', action_url: '/student/groups' }],
          ui_effects: [],
          suggestions: isAr ? ['افتح مجموعاتي', 'افتح جدولي'] : ['Open My Groups'],
        };
      }

      if (role === 'center' && hasAny(norm, ['ملخص', 'احصائيات', 'فروع', 'قاعات', 'summary'])) {
        const reply = isAr
          ? `السنتر فيه حالياً ${snapshot.branches_count ?? 0} فرع، و${snapshot.rooms_count ?? 0} قاعة، و${snapshot.groups_count ?? 0} مجموعة دراسية.`
          : `Your center has ${snapshot.branches_count ?? 0} branches, ${snapshot.rooms_count ?? 0} halls, and ${snapshot.groups_count ?? 0} groups.`;
        return {
          instant: true,
          reply,
          spoken_reply: reply,
          actions: [{ ok: true, tool: 'center_get_dashboard_summary', title_ar: 'ملخص السنتر', title_en: 'Center Summary', action_url: '/center/dashboard' }],
          ui_effects: [],
          suggestions: isAr ? ['افتح الفروع والقاعات'] : ['Open Halls'],
        };
      }

      if (role === 'parent' && hasAny(norm, ['ابنائي', 'اولادي', 'ملخص', 'children'])) {
        const kids = Array.isArray(snapshot.children) ? snapshot.children : [];
        const names = kids.map((k) => k.name).join('، ');
        const reply = kids.length === 0
          ? (isAr ? 'لم يتم ربط أي أبناء بحسابك بعد.' : 'No linked children yet.')
          : (isAr ? `الأبناء المرتبطين بحسابك (${kids.length}): ${names}.` : `Linked children (${kids.length}): ${names}.`);
        return {
          instant: true,
          reply,
          spoken_reply: reply,
          actions: [{ ok: true, tool: 'parent_get_overview', title_ar: 'ملخص الأبناء', title_en: 'Children Overview', action_url: '/parent/dashboard' }],
          ui_effects: [],
          suggestions: [],
        };
      }

      if (role === 'admin' && hasAny(norm, ['ملخص', 'احصائيات', 'مستخدمين', 'summary'])) {
        const reply = isAr
          ? `إجمالي المستخدمين على المنصة ${snapshot.total_users ?? 0} مستخدم، وإجمالي المقررات ${snapshot.total_courses ?? 0} مقرر.`
          : `Platform has ${snapshot.total_users ?? 0} users and ${snapshot.total_courses ?? 0} courses.`;
        return {
          instant: true,
          reply,
          spoken_reply: reply,
          actions: [{ ok: true, tool: 'admin_get_dashboard_summary', title_ar: 'ملخص المنصة', title_en: 'Platform Summary', action_url: '/admin/dashboard' }],
          ui_effects: [],
          suggestions: [],
        };
      }
    }
  }

  // 4. Instant Direct Page Navigation (< 5ms, 0 HTTP calls, 0 tokens!)
  const isNavVerb = hasAny(norm, ['افتح', 'وديني', 'ودني', 'روح', 'انتقل', 'اذهب', 'هات', 'اعرض', 'وريني', 'صفحه', 'شاشه', 'قسم', 'سجلني', 'سجل حساب', 'open', 'go to', 'navigate', 'show me', 'take me']);
  const wordCount = norm.split(' ').filter(Boolean).length;
  const isQuestionAboutPlatform = hasAny(norm, ['اشرح', 'ايه هي', 'ايه هو', 'ازاي', 'بكام', 'طرق الدفع', 'مميزات', 'explain', 'what is', 'how to', 'how much', 'cost', 'price']);

  if (!isQuestionAboutPlatform && (isNavVerb || wordCount <= 3)) {
    const routes = ROLE_ROUTE_CATALOG[role || 'guest'] || ROLE_ROUTE_CATALOG.guest;
    for (const r of routes) {
      if (hasAny(norm, r.keys)) {
        const reply = isAr ? `فتحتلك صفحة ${r.labelAr}.` : `Opened ${r.labelEn}.`;
        return {
          instant: true,
          reply,
          spoken_reply: reply,
          actions: [{ ok: true, tool: 'navigate_to', title_ar: `فتح ${r.labelAr}`, title_en: `Opening ${r.labelEn}`, action_url: r.path }],
          ui_effects: [{ type: 'navigate', path: r.path }],
          suggestions: [],
        };
      }
    }
  }

  // 4B. Zero-Token Full Platform Knowledge Base — Role-Aware (< 3ms, 0 HTTP calls, 0 AI tokens!)
  const knowledgeHit = matchPlatformKnowledgeQuery(text, lang, role || 'guest');
  if (knowledgeHit) {
    return knowledgeHit;
  }

  // 5. Instant Greetings (< 2ms)
  if (/^(السلام عليكم|اهلا|مرحبا|ازيك|عامل ايه|صباح الخير|مساء الخير|هلو|هاي|hello|hi|hey)$/.test(norm)) {
    const first = String(userName || '').trim().split(' ')[0] || (isAr ? 'بطل' : 'there');
    const reply = isAr
      ? `أهلاً يا ${first}! أنا رفيقك الذكي في متفوّق، قولي تحب أشرحلك إيه أو نبدأ بإيه؟`
      : `Hi ${first}! I'm your Motafawweq companion—what would you like to explore or do?`;
    return {
      instant: true,
      reply,
      spoken_reply: reply,
      actions: [],
      ui_effects: [],
      suggestions: starters.slice(0, 3),
    };
  }

  return null;
}
