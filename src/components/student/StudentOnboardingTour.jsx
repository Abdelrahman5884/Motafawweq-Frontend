import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { X, ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { STUDENT_TOUR_EVENT, STUDENT_PAGE_GUIDE_EVENT } from '../../utils/studentTour';
import './StudentOnboardingTour.css';

const SEEN_PAGES_PREFIX = 'mtfq_student_spot_seen_';

/** Official Motafawweq Platform Logo */
const PlatformLogo = ({ isDark, size = 24 }) => (
  <img
    src={isDark ? '/logo-dark.png' : '/logo-light.png'}
    alt="متفوّق"
    style={{ width: `${size}px`, height: `${size}px`, objectFit: 'contain', display: 'block' }}
  />
);

const readSeenPages = (key) => {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const markPageSeen = (key, routeKey) => {
  try {
    const list = readSeenPages(key);
    if (!list.includes(routeKey)) {
      localStorage.setItem(key, JSON.stringify([...list, routeKey]));
    }
  } catch {
    // ignore storage errors
  }
};

const normalizeRouteKey = (pathname) => {
  const parts = pathname.split('/').filter(Boolean);
  return parts.length >= 2 ? `/${parts[0]}/${parts[1]}` : pathname;
};

const isElementVisible = (el) => {
  if (!el || !el.isConnected) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width >= 60 && rect.height >= 28;
};

const extractHeadingText = (el) => {
  const heading = el.querySelector('h1, h2, h3, h4, legend, [class*="title"]');
  const raw = (heading?.textContent || '').replace(/\s+/g, ' ').trim();
  if (raw.length >= 2 && raw.length <= 75) return raw;
  return '';
};

const extractActionLabels = (el) => {
  const buttons = Array.from(el.querySelectorAll('button, a[role="button"]'))
    .filter(isElementVisible)
    .map((b) => (b.textContent || '').replace(/\s+/g, ' ').trim())
    .filter((t) => t.length >= 2 && t.length <= 32);
  return Array.from(new Set(buttons)).slice(0, 3);
};

/**
 * Route-specific real "What is this & how do I use it?" guidance for each UI block type.
 */
const ROUTE_CONTEXT_GUIDES = {
  '/student/groups': {
    headerAr:
      'من هنا تدير مجموعاتك الدراسية مع مدرسيك. اضغط زر «انضمام بكود مجموعة» وأدخل الكود الذي يرسله لك المعلم للانضمام فوراً.',
    headerEn:
      'Manage your teacher study groups here. Click "Join by Code" and enter the code shared by your teacher to enroll right away.',
    filterAr:
      'ابحث باسم المجموعة أو المادة أو المعلم، أو صفِّ المجموعات حسب الحالة (نشطة أو معلّقة) للوصول السريع.',
    filterEn:
      'Search by group name, subject, or teacher, or filter by enrollment status to find any group quickly.',
    kpiAr:
      'ملخص سريع لعدد مجموعاتك النشطة، نسبة حضورك، والمواعيد القادمة لتتابع التزامك أولاً بأول.',
    kpiEn:
      'Quick summary of your active groups, attendance rate, and upcoming sessions.',
    bodyAr:
      'هذه بطاقات مجموعاتك الدراسية. اضغط على أي مجموعة لعرض مواعيدها، فتح بطاقة الحضور (QR / باركود) لتسجيل حضورك، أو متابعة سجل حضورك.',
    bodyEn:
      'Your enrolled group cards. Open any group to see its schedule, show your QR attendance pass, or check your attendance history.',
  },
  '/student/schedule': {
    headerAr:
      'جدولك الأسبوعي الكامل الذي يجمع مواعيد حصص مدرسيك مع جلسات مذاكرتك الشخصية. يمكنك إضافة جلسة مذاكرة جديدة من الزر الموجود هنا.',
    headerEn:
      'Your weekly timetable combining teacher classes and personal study blocks. Use the action button here to add a new study session.',
    filterAr:
      'تنقّل بين أيام الأسبوع أو اختر طريقة العرض لتشاهد مواعيد اليوم المحدد بدون أي تعارض.',
    filterEn:
      'Switch between days of the week or views to inspect your schedule without conflicts.',
    kpiAr:
      'يعرض عدد حصصك وجلسات المذاكرة المجدولة والمكتملة خلال الأسبوع لتقيس التزامك بالخطة.',
    kpiEn:
      'Shows your scheduled and completed study sessions for the week.',
    bodyAr:
      'اضغط على أي جلسة مذاكرة لتعديل وقتها أو تعليمها كمكتملة عند الانتهاء منها، وستظهر لك مواعيد مجموعاتك تلقائياً بجانبها.',
    bodyEn:
      'Click any study block to edit its timing or mark it completed. Group classes sync here automatically.',
  },
  '/student/courses': {
    headerAr:
      'هنا تجد جميع المقررات الدراسية المشترك بها ومناهجك المتاحة. اختر أي مقرر لفتح دروسه وملفاته والبدء في المذاكرة.',
    headerEn:
      'All your enrolled courses and curricula live here. Open any course to watch its lessons and access files.',
    filterAr:
      'اكتب اسم المقرر أو اختر المادة أو الصف لتصفية قائمة المقررات والوصول للمادة التي تريد مذاكرتها فوراً.',
    filterEn:
      'Search by title or filter by subject to jump straight to the course you want to study.',
    kpiAr:
      'يوضح عدد مقرراتك، الدروس المكتملة، ونسبة إنجازك الإجمالية عبر جميع المواد.',
    kpiEn:
      'Summarizes your total courses, completed lessons, and overall progress.',
    bodyAr:
      'اضغط على بطاقة أي مقرر للدخول إلى حصصه المسجلة، الشرح الذكي، الملفات المرفقة، ومتابعة نسبة التقدم الخاصة بك.',
    bodyEn:
      'Click any course card to open its recorded lessons, AI notes, attachments, and track your completion bar.',
  },
  '/student/lesson': {
    headerAr:
      'اختر الحصة التي تريد مذاكرتها من هنا وتابع تفاصيل المادة والمعلم ونسبة إكمالك للحصة.',
    headerEn:
      'Select the lesson you want to study and view its subject, teacher, and your completion status.',
    tabsAr:
      'تنقّل بين التبويبات هنا: «الشرح الذكي للحصة» للملخص المنظم، «خريطة الحصة» للمفاهيم، «الملفات» لتحميل PDF وصور السبورة، «ملاحظات الدرس» لكتابة ملاحظاتك، و«الأسئلة» لبدء كويز تدريبي فوري.',
    tabsEn:
      'Switch between tabs here: AI Explanation, Concept Map, Files & PDFs, Personal Notes, and Questions for an instant practice quiz.',
    bodyAr:
      'شغّل الفيديو أو الصوت من هنا، ويمكنك التحكم في سرعة التشغيل والتنقل بين فصول الحصة الزمنية، وتُحفظ الدقيقة التي تتوقف عندها تلقائياً.',
    bodyEn:
      'Play the video or audio here with speed controls and chapter jumps. Your playback position saves automatically.',
  },
  '/student/smart-lecture': {
    headerAr:
      'أداة تحويل المحاضرات بالذكاء الاصطناعي. أول خطوة: اختر المقرر أو أنشئ مقرراً جديداً لمادتك، ثم ارفع المحاضرة ليحولها الذكاء الاصطناعي إلى شرح وخريطة ذهنية وكويز.',
    headerEn:
      'AI Lecture Converter. Step 1: pick or create a personal course for your subject, then upload your lecture to generate notes, a mind map, and a quiz.',
    uploadAr:
      'من هنا تختار المقرر أولاً ثم تسجّل صوت المحاضرة مباشرة أو ترفع ملف صوتي أو فيديو أو PDF أو صور سبورة، وبعدها اضغط زر التحويل ليجهّز لك الذكاء الاصطناعي الملخص والأسئلة.',
    uploadEn:
      'Select your course first, then record audio or upload audio/video/PDF/whiteboard photos, and click Convert to generate AI notes and practice questions.',
    bodyAr:
      'أدخل عنوان المحاضرة واختر المقرر التابع لها ثم ارفع المحتوى. بمجرد اكتمال المعالجة ستُحفظ تلقائياً في «المحاضرات المحولة» مرتبة داخل نفس المقرر.',
    bodyEn:
      'Set the lecture title and course, then upload your files. Once processed, it saves automatically under Converted Lectures.',
  },
  '/student/converted-lectures': {
    headerAr:
      'مكتبتك الشخصية لكل المحاضرات التي حوّلتها بالذكاء الاصطناعي. يمكنك إنشاء مقررات جديدة من هنا لتنظيم محاضراتك حسب كل مادة.',
    headerEn:
      'Your personal library of AI-converted lectures. Create courses here to organize lectures by subject.',
    filterAr:
      'اختر أي مقرر من البطاقات أو ابحث بعنوان المحاضرة لعرض محاضرات مادة محددة فقط.',
    filterEn:
      'Filter by personal course or search by title to display lectures for a specific subject.',
    bodyAr:
      'اضغط على أي محاضرة لفتح الشرح الذكي وخريطة المفاهيم والكويز التدريبي، كما يمكنك نقل المحاضرة إلى مقرر آخر أو حذفها.',
    bodyEn:
      'Open any lecture to review its AI notes, mind map, and quiz, or reassign it to another course.',
  },
  '/student/exam': {
    headerAr:
      'مركز الاختبارات الإلكترونية. يعرض الاختبارات المتاحة لك الآن والاختبارات التي أنهيتها سابقاً.',
    headerEn:
      'Your Exams Center showing active exams ready to take and past completed exams.',
    filterAr:
      'تنقّل بين الاختبارات المتاحة والمكتملة أو ابحث باسم الاختبار أو المادة للوصول إليه بسرعة.',
    filterEn:
      'Switch between available and completed exams, or search by exam title or subject.',
    bodyAr:
      'اضغط «بدء الاختبار» للدخول في وضع التركيز مع المؤقت الزمني. بعد التسليم تظهر درجتك فوراً مع مراجعة الإجابات الصحيحة والخاطئة.',
    bodyEn:
      'Click "Start Exam" to enter timed focus mode. Objective questions are graded immediately upon submission with full answer review.',
  },
  '/student/homework': {
    headerAr:
      'هنا تتابع جميع الواجبات المطلوبة منك ومواعيد تسليمها وحالة تصحيحها من المعلم.',
    headerEn:
      'Track all assigned homework, submission deadlines, and teacher grading status here.',
    kpiAr:
      'يوضح عدد الواجبات المطلوبة حالياً، الواجبات التي سلّمتها، والواجبات التي تم تصحيحها.',
    kpiEn:
      'Shows counts of pending, submitted, and graded homework assignments.',
    filterAr:
      'صفِّ الواجبات حسب الحالة (مطلوب، مسلّم، مصحّح) أو ابحث باسم الواجب والمادة.',
    filterEn:
      'Filter assignments by status or search by title and subject.',
    bodyAr:
      'اضغط على أي واجب لكتابة إجابتك النصية أو رفع صور وملفات الحل ثم اضغط تسليم. وبعد التصحيح ستظهر لك الدرجة وملاحظة المعلم في نفس البطاقة.',
    bodyEn:
      'Open any assignment to type your answer or upload solution photos/files and submit. Once graded, your score and teacher notes appear here.',
  },
  '/student/league': {
    headerAr:
      'دوري المتفوقين ودوري الجمهورية العام. هنا تتابع ترتيبك بين زملائك والمنافسة على المراكز الأولى.',
    headerEn:
      'Course and Republic Leagues where you track your ranking and compete for top spots.',
    kpiAr:
      'يعرض مركزك الحالي، مجموع نقاطك، والفارق بينك وبين المركز الذي يسبقك.',
    kpiEn:
      'Displays your current rank, total points, and gap to the next spot.',
    bodyAr:
      'لوحة المتصدرين: كل اختبار تحله وكل يوم تلتزم فيه بالمذاكرة يرفع نقاطك ويصعّد ترتيبك تلقائياً في هذه القائمة.',
    bodyEn:
      'Leaderboard standings: solving exams and maintaining your study streak boosts your points and rank automatically.',
  },
  '/student/gamification': {
    headerAr:
      'صفحة التحديات والأوسمة ونقاط الخبرة (XP) التي تكافئك على استمرارك في المذاكرة.',
    headerEn:
      'Challenges, badges, and XP rewards earned from your study progress.',
    kpiAr:
      'يعرض مستواك الحالي، مجموع نقاط XP، وعدد الأوسمة التي حصلت عليها حتى الآن.',
    kpiEn:
      'Shows your current level, total XP, and unlocked badges.',
    bodyAr:
      'تابع التحديات المفتوحة واعرف المطلوب لإكمال كل تحدٍ لفتح أوسمة جديدة ورفع مستواك.',
    bodyEn:
      'Check active challenges and see what is needed to unlock each badge and level up.',
  },
  '/student/certificates': {
    headerAr:
      'شهادات التفوق والتقدير المعتمدة التي حصلت عليها من المقررات أو الدوريات.',
    headerEn:
      'Your verified certificates of excellence earned from courses and leagues.',
    bodyAr:
      'اضغط على أي شهادة لمعاينتها وتحميلها أو طباعتها، وتحتوي كل شهادة على كود QR للتحقق الرسمي من صحتها.',
    bodyEn:
      'Open any certificate to preview, download, or print it — each includes a QR code for official verification.',
  },
  '/student/billing': {
    headerAr:
      'إدارة باقتك الحالية والمدفوعات. راجع تفاصيل اشتراكك وحدود الاستخدام أو قم بالترقية.',
    headerEn:
      'Manage your subscription plan, usage limits, upgrades, and payment receipts.',
    bodyAr:
      'تعرض تفاصيل باقتك الحالية وسجل المدفوعات والفواتير وحالة كل عملية دفع.',
    bodyEn:
      'Shows your active plan details along with your payment history and invoice statuses.',
  },
  '/student/notifications': {
    headerAr:
      'مركز الإشعارات الذي يجمع لك تنبيهات الحصص الجديدة، الاختبارات، الدرجات، ودعوات المجموعات.',
    headerEn:
      'Notifications Center for new lessons, exams, grades, and group invitations.',
    filterAr:
      'صفِّ الإشعارات لعرض غير المقروء فقط، أو اضغط تعليم الكل كمقروء لترتيب القائمة.',
    filterEn:
      'Filter to unread alerts only, or mark all notifications as read in one click.',
    bodyAr:
      'اضغط على أي إشعار لينقلك مباشرةً إلى الحصة أو الاختبار أو الواجب المرتبط به.',
    bodyEn:
      'Click any notification to jump directly to its related lesson, exam, or assignment.',
  },
  '/student/settings': {
    headerAr:
      'إعدادات حسابك الشخصي، صفك الدراسي، أهداف المذاكرة، وكود ربط ولي الأمر.',
    headerEn:
      'Your account profile, grade level, study goals, and parent link code settings.',
    bodyAr:
      'حدّث بياناتك من الحقول هنا ثم اضغط حفظ. كما يمكنك نسخ «كود الطالب» ومشاركته مع ولي أمرك ليتمكن من متابعة تقدمك من حسابه.',
    bodyEn:
      'Update your details here and click Save. You can also copy your Student Code to link a parent account.',
  },
};

/**
 * Produces a genuine, practical explanation of WHAT the element is and HOW to use it.
 */
const describeElementInContext = (el, routeKey, idx, total, isAr) => {
  const title = extractHeadingText(el);
  const actions = extractActionLabels(el);
  const ctx = ROUTE_CONTEXT_GUIDES[routeKey] || {};
  const tag = el.tagName.toLowerCase();
  const cls = String(el.className || '').toLowerCase();
  const hasSearch = Boolean(el.querySelector('input[type="search"], input[type="text"], select'));
  const hasTabs = Boolean(el.querySelector('[role="tablist"], [role="tab"]'));
  const hasUpload = Boolean(el.querySelector('input[type="file"]'));
  const hasForm = tag === 'form' || Boolean(el.querySelector('form'));

  const actionHintAr =
    actions.length > 0 ? ` الأزرار المتاحة هنا: «${actions.slice(0, 2).join('» و«')}».` : '';
  const actionHintEn =
    actions.length > 0 ? ` Available actions here: "${actions.slice(0, 2).join('", "')}".` : '';

  // 1) Page header / top action area
  if (idx === 0 && (tag === 'header' || cls.includes('header') || el.querySelector('h1'))) {
    return {
      title: title || (isAr ? 'رأس الصفحة والإجراءات الرئيسية' : 'Page Header & Primary Actions'),
      desc: isAr
        ? (ctx.headerAr ||
            'يعرض عنوان القسم وأهم الأزرار الأساسية التي تبدأ منها استخدام هذه الصفحة.') +
          actionHintAr
        : (ctx.headerEn ||
            'Shows this section’s title and primary buttons to start taking action.') + actionHintEn,
    };
  }

  // 2) File / Audio upload block
  if (hasUpload) {
    return {
      title: title || (isAr ? 'رفع المحتوى والملفات' : 'Upload Content & Files'),
      desc: isAr
        ? ctx.uploadAr ||
          'اختر الملف من جهازك (صوت، فيديو، صورة أو PDF) أو اسحبه داخل هذه المنطقة ثم اضغط زر الحفظ أو التحويل.'
        : ctx.uploadEn ||
          'Choose a file from your device (audio, video, image, or PDF) or drop it here, then click Submit/Convert.',
    };
  }

  // 3) Tabs bar
  if (hasTabs) {
    return {
      title: title || (isAr ? 'تبويبات العرض والتنقل' : 'Section Tabs'),
      desc: isAr
        ? ctx.tabsAr ||
          'اضغط على أي تبويب هنا للتبديل بين محتويات الصفحة المختلفة بدون مغادرة مكانك.'
        : ctx.tabsEn ||
          'Click any tab here to switch between views on this page without leaving.',
    };
  }

  // 4) KPI / Stats strip
  if (cls.includes('kpi') || cls.includes('stat')) {
    return {
      title: title || (isAr ? 'ملخص الإحصائيات السريعة' : 'Quick Statistics Summary'),
      desc: isAr
        ? ctx.kpiAr ||
          'تعرض هذه البطاقات أرقامك الحالية في هذا القسم لتعرف وضعك وتقدمك بنظرة سريعة.'
        : ctx.kpiEn ||
          'These cards summarize your live numbers in this section at a glance.',
    };
  }

  // 5) Search / Filter toolbar
  if ((hasSearch && !hasForm) || cls.includes('filter') || cls.includes('toolbar')) {
    return {
      title: title || (isAr ? 'شريط البحث والتصفية' : 'Search & Filter Toolbar'),
      desc: isAr
        ? ctx.filterAr ||
          'اكتب في خانة البحث أو اختر من القوائم هنا لتصفية العناصر والوصول لما تريده بسرعة.'
        : ctx.filterEn ||
          'Type in the search box or pick a filter here to narrow down the list quickly.',
    };
  }

  // 6) Form / Input section
  if (hasForm || el.querySelectorAll('input, textarea, select').length >= 2) {
    return {
      title: title || (isAr ? 'نموذج إدخال البيانات' : 'Input & Settings Form'),
      desc: isAr
        ? (ctx.bodyAr || 'املأ الحقول المطلوبة هنا بدقة ثم اضغط زر الحفظ لتطبيق التغييرات.') +
          actionHintAr
        : (ctx.bodyEn || 'Fill in the required fields here and click Save to apply your changes.') +
          actionHintEn,
    };
  }

  // 7) Main content / cards / list
  return {
    title: title || (isAr ? `محتوى القسم (${idx + 1} من ${total})` : `Section Content (${idx + 1}/${total})`),
    desc: isAr
      ? (ctx.bodyAr ||
          'يعرض هذا الجزء العناصر والبطاقات الأساسية في الصفحة — اضغط على أي بطاقة لفتح تفاصيلها والتفاعل معها.') +
        actionHintAr
      : (ctx.bodyEn ||
          'Displays the main items on this page — click any card to open its details and interact.') +
        actionHintEn,
  };
};

/**
 * Discovers the real visible elements on the current page to spotlight one by one.
 */
const discoverPageSteps = (routeKey, isAr) => {
  const pageRoot = document.querySelector('.app-content-wrapper') || document.body;
  if (!pageRoot) return [];

  // 1) Explicit annotated elements across the entire page (including sidebars & tabs)
  const explicit = Array.from(pageRoot.querySelectorAll('[data-tour-title-ar]')).filter(
    isElementVisible
  );

  if (explicit.length > 0) {
    return explicit.map((el) => ({
      el,
      title: isAr
        ? el.getAttribute('data-tour-title-ar') || ''
        : el.getAttribute('data-tour-title-en') || el.getAttribute('data-tour-title-ar') || '',
      desc: isAr
        ? el.getAttribute('data-tour-desc-ar') || ''
        : el.getAttribute('data-tour-desc-en') || el.getAttribute('data-tour-desc-ar') || '',
    }));
  }

  const root = pageRoot.querySelector('main') || pageRoot;

  // 2) Smart discovery of real visible sections inside the current page
  const contentArea =
    root.querySelector('main') ||
    Array.from(root.children).find(
      (child) =>
        child.tagName !== 'NAV' &&
        !String(child.className || '').includes('navbar') &&
        isElementVisible(child)
    ) ||
    root;

  let container = contentArea;
  for (let depth = 0; depth < 4; depth += 1) {
    const visibleKids = Array.from(container.children).filter(isElementVisible);
    if (visibleKids.length === 1) {
      container = visibleKids[0];
    } else {
      break;
    }
  }

  let candidates = Array.from(container.children).filter((el) => {
    if (!isElementVisible(el)) return false;
    if (el.getAttribute('aria-busy') === 'true') return false;
    const rect = el.getBoundingClientRect();
    return rect.width >= 140 && rect.height >= 42;
  });

  if (candidates.length < 2) {
    const queried = Array.from(
      contentArea.querySelectorAll(
        'header, section, form, [class*="page-header"], [class*="toolbar"], [class*="filter"], [class*="kpi"], [class*="card"]'
      )
    ).filter((el) => {
      if (!isElementVisible(el)) return false;
      const rect = el.getBoundingClientRect();
      return rect.width >= 160 && rect.height >= 44 && rect.height <= 900;
    });

    candidates = queried.filter(
      (el) => !queried.some((other) => other !== el && other.contains(el))
    );
  }

  const picked = candidates.slice(0, 7);
  return picked.map((el, idx) => {
    const { title, desc } = describeElementInContext(el, routeKey, idx, picked.length, isAr);
    return { el, title, desc };
  });
};

export const StudentOnboardingTour = () => {
  const { isAuthenticated, currentRole, currentUser } = useAuth();
  const { lang, isRtl } = useLanguage();
  const { isDark } = useTheme();
  const location = useLocation();
  const isAr = lang === 'ar';

  const isStudentPortal =
    isAuthenticated &&
    currentRole === 'student' &&
    location.pathname.startsWith('/student');

  const uid = currentUser?.id || currentUser?.uuid || currentUser?.email || 'default';
  const seenKey = `${SEEN_PAGES_PREFIX}${uid}`;
  const routeKey = normalizeRouteKey(location.pathname);

  const [isOpen, setIsOpen] = useState(false);
  const [steps, setSteps] = useState([]);
  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState(null);
  const [examFocusHidden, setExamFocusHidden] = useState(false);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));

  const retryTimerRef = useRef(null);

  // Hide during active timed exam focus mode
  useEffect(() => {
    if (!isStudentPortal) return undefined;
    const onFocusChange = (e) => {
      setExamFocusHidden(Boolean(e?.detail?.active));
    };
    window.addEventListener('mtfq:exam-focus-mode', onFocusChange);
    return () => window.removeEventListener('mtfq:exam-focus-mode', onFocusChange);
  }, [isStudentPortal]);

  // Start pointing at elements on the current page
  const startPageSpotlight = useCallback(() => {
    const runAttempt = (attempt) => {
      if (retryTimerRef.current) {
        window.clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }

      const stillLoading = Boolean(
        document.querySelector('.app-content-wrapper [aria-busy="true"]')
      );
      const found = stillLoading ? [] : discoverPageSteps(routeKey, isAr);

      if (found.length === 0 && attempt < 5) {
        retryTimerRef.current = window.setTimeout(() => {
          runAttempt(attempt + 1);
        }, 450);
        return;
      }

      if (found.length > 0) {
        setSteps(found);
        setStepIdx(0);
        setIsOpen(true);
      }
    };

    runAttempt(0);
  }, [routeKey, isAr]);

  // Auto-run ONCE on the first visit to each student page
  useEffect(() => {
    if (!isStudentPortal || !currentUser || examFocusHidden) return undefined;

    const resetTimer = window.setTimeout(() => {
      setIsOpen(false);
      setRect(null);
    }, 0);

    const seen = readSeenPages(seenKey);
    if (seen.includes(routeKey)) {
      return () => window.clearTimeout(resetTimer);
    }

    const startTimer = window.setTimeout(() => {
      startPageSpotlight();
    }, 650);

    return () => {
      window.clearTimeout(resetTimer);
      window.clearTimeout(startTimer);
      if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
    };
  }, [isStudentPortal, currentUser, examFocusHidden, seenKey, routeKey, startPageSpotlight]);

  // Manual trigger from Sidebar ("اشرح لي هذه الصفحة") or FAB
  useEffect(() => {
    const onTrigger = () => {
      if (!isAuthenticated || currentRole !== 'student' || examFocusHidden) return;
      startPageSpotlight();
    };
    window.addEventListener(STUDENT_PAGE_GUIDE_EVENT, onTrigger);
    window.addEventListener(STUDENT_TOUR_EVENT, onTrigger);
    return () => {
      window.removeEventListener(STUDENT_PAGE_GUIDE_EVENT, onTrigger);
      window.removeEventListener(STUDENT_TOUR_EVENT, onTrigger);
    };
  }, [isAuthenticated, currentRole, examFocusHidden, startPageSpotlight]);

  const closeAndMarkSeen = useCallback(() => {
    markPageSeen(seenKey, routeKey);
    setIsOpen(false);
    setRect(null);
  }, [seenKey, routeKey]);

  const activeStep = steps[stepIdx] || null;

  // Keep spotlight locked to the highlighted element on scroll/resize
  const syncRect = useCallback(() => {
    if (typeof window === 'undefined') return;
    setViewport({ w: window.innerWidth, h: window.innerHeight });

    if (!isOpen || !activeStep?.el || !activeStep.el.isConnected) {
      setRect(null);
      return;
    }

    const r = activeStep.el.getBoundingClientRect();
    setRect({
      top: r.top,
      left: r.left,
      right: r.right,
      bottom: r.bottom,
      width: r.width,
      height: r.height,
    });
  }, [isOpen, activeStep]);

  // Smoothly scroll the highlighted element into view when step changes
  useEffect(() => {
    if (!isOpen || !activeStep?.el || !activeStep.el.isConnected) return undefined;

    try {
      activeStep.el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
    } catch {
      // ignore scroll errors
    }

    const raf = window.requestAnimationFrame(syncRect);
    const t1 = window.setTimeout(syncRect, 220);
    const t2 = window.setTimeout(syncRect, 500);

    window.addEventListener('scroll', syncRect, true);
    window.addEventListener('resize', syncRect);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.removeEventListener('scroll', syncRect, true);
      window.removeEventListener('resize', syncRect);
    };
  }, [isOpen, activeStep, syncRect]);

  const handleNext = useCallback(() => {
    if (stepIdx < steps.length - 1) {
      setStepIdx((i) => i + 1);
    } else {
      closeAndMarkSeen();
    }
  }, [stepIdx, steps.length, closeAndMarkSeen]);

  const handlePrev = useCallback(() => {
    if (stepIdx > 0) {
      setStepIdx((i) => i - 1);
    }
  }, [stepIdx]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeAndMarkSeen();
      else if (e.key === (isRtl ? 'ArrowLeft' : 'ArrowRight')) handleNext();
      else if (e.key === (isRtl ? 'ArrowRight' : 'ArrowLeft')) handlePrev();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isRtl, handleNext, handlePrev, closeAndMarkSeen]);

  if (!isStudentPortal || examFocusHidden) return null;

  // Minimized state: Official Motafawweq Logo button to replay pointer on this page anytime
  if (!isOpen || !activeStep || !rect) {
    return (
      <button
        type="button"
        className="mtfq-spot-fab"
        onClick={startPageSpotlight}
        aria-label={isAr ? 'اشرح لي هذه الصفحة' : 'Explain this page'}
        title={isAr ? 'اشرح لي عناصر هذه الصفحة' : 'Explain items on this page'}
        style={{ [isRtl ? 'left' : 'right']: '16px' }}
      >
        <PlatformLogo isDark={isDark} size={26} />
      </button>
    );
  }

  // Clamp spotlight frame cleanly inside viewport bounds
  const pad = 6;
  const spotTop = Math.max(4, rect.top - pad);
  const spotLeft = Math.max(4, rect.left - pad);
  const spotWidth = Math.min(viewport.w - 8, rect.width + pad * 2);
  const spotHeight = Math.min(viewport.h - 12, rect.height + pad * 2);
  const spotBottom = spotTop + spotHeight;

  // Mobile-safe tooltip placement + arrow pointing directly at the highlighted element
  const tipWidth = Math.min(385, viewport.w - 24);
  const estimatedTipHeight = 210;
  const spaceBelow = viewport.h - spotBottom;
  const spaceAbove = spotTop;

  let tipTop;
  let arrowSide = null;

  if (spaceBelow >= estimatedTipHeight + 18) {
    tipTop = spotBottom + 14;
    arrowSide = 'top';
  } else if (spaceAbove >= estimatedTipHeight + 18) {
    tipTop = Math.max(12, spotTop - estimatedTipHeight - 14);
    arrowSide = 'bottom';
  } else {
    tipTop = Math.max(12, viewport.h - estimatedTipHeight - 16);
    arrowSide = null;
  }

  const targetCenterX = spotLeft + spotWidth / 2;
  const tipLeft = Math.max(12, Math.min(viewport.w - tipWidth - 12, targetCenterX - tipWidth / 2));
  const arrowLeft = Math.max(24, Math.min(tipWidth - 24, targetCenterX - tipLeft));

  const isFirst = stepIdx === 0;
  const isLast = stepIdx === steps.length - 1;

  return (
    <>
      {/* Backdrop click catcher */}
      <div className="mtfq-spot-catcher" onClick={closeAndMarkSeen} />

      {/* Real Cutout Spotlight Frame */}
      <div
        aria-hidden="true"
        className="mtfq-spot-ring"
        style={{
          top: `${spotTop}px`,
          left: `${spotLeft}px`,
          width: `${spotWidth}px`,
          height: `${spotHeight}px`,
        }}
      />

      {/* Pointing Explanation Card */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={activeStep.title}
        dir={isRtl ? 'rtl' : 'ltr'}
        className="mtfq-spot-tooltip"
        onClick={(e) => e.stopPropagation()}
        style={{
          top: `${tipTop}px`,
          left: `${tipLeft}px`,
          width: `${tipWidth}px`,
          fontFamily: isAr ? 'var(--font-arabic, sans-serif)' : 'inherit',
        }}
      >
        {arrowSide && (
          <div
            aria-hidden="true"
            className={`mtfq-spot-arrow ${arrowSide}`}
            style={{ left: `${arrowLeft}px` }}
          />
        )}

        {/* Header Row: Official Motafawweq Logo + Title + Counter + Close */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginBottom: '8px' }}>
          <div className="mtfq-spot-logo-badge">
            <PlatformLogo isDark={isDark} size={23} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: '11px',
                fontWeight: '800',
                color: 'var(--primary)',
                marginBottom: '2px',
              }}
            >
              {isAr
                ? `شرح متفوّق • ${stepIdx + 1} من ${steps.length}`
                : `Motafawweq Guide • ${stepIdx + 1} of ${steps.length}`}
            </div>
            <h2
              style={{
                margin: 0,
                fontSize: '14.5px',
                fontWeight: '900',
                color: 'var(--text-primary)',
                lineHeight: 1.35,
              }}
            >
              {activeStep.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeAndMarkSeen}
            aria-label={isAr ? 'إغلاق الشرح' : 'Close guide'}
            style={{
              border: 'none',
              background: 'var(--bg-subtle)',
              color: 'var(--text-secondary)',
              width: '28px',
              height: '28px',
              borderRadius: '8px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Practical Explanation (What it is + How to use it) */}
        <p
          style={{
            margin: '0 0 11px 0',
            fontSize: '13px',
            fontWeight: '600',
            lineHeight: 1.65,
            color: 'var(--text-secondary)',
          }}
        >
          {activeStep.desc}
        </p>

        {/* Step Progress Dots */}
        <div className="mtfq-spot-dots">
          {steps.map((_, idx) => (
            <span
              key={idx}
              className={`mtfq-spot-dot ${idx === stepIdx ? 'active' : ''}`}
              style={{ width: idx === stepIdx ? '20px' : '7px' }}
            />
          ))}
        </div>

        {/* Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            type="button"
            className="mtfq-spot-prev-btn"
            disabled={isFirst}
            onClick={handlePrev}
          >
            {isRtl ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            <span>{isAr ? 'السابق' : 'Back'}</span>
          </button>

          <button type="button" className="mtfq-spot-next-btn" onClick={handleNext}>
            {isLast ? (
              <>
                <Check size={16} strokeWidth={3} />
                <span>{isAr ? 'فهمت' : 'Got it'}</span>
              </>
            ) : (
              <>
                <span>{isAr ? 'التالي' : 'Next'}</span>
                {isRtl ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
              </>
            )}
          </button>
        </div>
      </div>
    </>
  );
};

export default StudentOnboardingTour;
