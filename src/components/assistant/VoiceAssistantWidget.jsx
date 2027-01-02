import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { useGroups } from '../../context/GroupsContext';
import { assistantService } from '../../services/assistantService';
import { GeminiLiveClient } from '../../services/geminiLiveClient';
import { matchInstantCommand } from '../../services/instantCommandRouter';
import { getPlatformKnowledgeTopic } from '../../services/platformKnowledgeBase';
import {
  emitRegisterFill,
  getLatestRegisterState,
  normalizeRegistrationToolArgs,
  parseRegistrationUtterance,
  subscribeRegisterState,
} from '../../services/registerAssistantBridge';
import { playActionChime } from '../../hooks/useVoiceEngine';
import { useCompanionAudio } from '../../hooks/useCompanionAudio';
import { MotafawweqCharacter } from './MotafawweqCharacter';
import './VoiceAssistantWidget.css';

const PREFS_KEY = 'motafawweq_companion_prefs_v2';
const WELCOME_SESSION_KEY = 'motafawweq_companion_welcomed_v2';
const VOICE_IDLE_SLEEP_MS = 75000; // Auto-sleep open voice channel after 75s silence to protect tokens

const COMPANION_VOICES = [
  { id: 'Aoede', gender: 'female', labelAr: 'سلمى', labelEn: 'Salma' },
  { id: 'Puck', gender: 'male', labelAr: 'عمر', labelEn: 'Omar' },
];

const PUBLIC_ALLOWED_ROUTES = [
  { path: '/', label_ar: 'الصفحة الرئيسية', label_en: 'Home' },
  { path: '/features', label_ar: 'مميزات المنصة', label_en: 'Features' },
  { path: '/pricing', label_ar: 'الباقات والأسعار', label_en: 'Pricing' },
  { path: '/marketplace', label_ar: 'سوق المعلمين والمقررات', label_en: 'Marketplace' },
  { path: '/register', label_ar: 'إنشاء حساب جديد', label_en: 'Register' },
  { path: '/login', label_ar: 'تسجيل الدخول', label_en: 'Login' },
  { path: '/verify', label_ar: 'التحقق من الشهادات', label_en: 'Verify Certificate' },
];

const TOOL_LABELS = {
  navigate_to: { ar: 'فتح الصفحة', en: 'Opening page' },
  toggle_theme: { ar: 'تغيير المظهر', en: 'Switching theme' },
  switch_language: { ar: 'تغيير اللغة', en: 'Switching language' },
  open_search: { ar: 'فتح البحث السريع', en: 'Opening search' },
  get_platform_info: { ar: 'جلب تفاصيل المنصة', en: 'Loading platform info' },
  fill_registration_form: { ar: 'ملء بيانات التسجيل', en: 'Filling registration form' },
  list_notifications: { ar: 'قراءة الإشعارات', en: 'Loading notifications' },
  mark_all_notifications_read: { ar: 'تصفير الإشعارات', en: 'Clearing notifications' },
  browse_marketplace: { ar: 'البحث في سوق المعلمين', en: 'Searching marketplace' },
  teacher_get_dashboard_summary: { ar: 'جلب إحصائيات المعلم', en: 'Loading teacher stats' },
  teacher_list_courses: { ar: 'عرض المقررات', en: 'Listing courses' },
  teacher_create_course: { ar: 'إنشاء مقرر جديد', en: 'Creating course' },
  teacher_create_course_with_lessons: { ar: 'إنشاء مقرر كامل بالحصص', en: 'Creating course with lessons' },
  teacher_create_full_exam: { ar: 'إنشاء امتحان كامل بأسئلته', en: 'Creating full exam' },
  teacher_update_course: { ar: 'تحديث بيانات المقرر', en: 'Updating course' },
  teacher_delete_course: { ar: 'تجهيز حذف المقرر', en: 'Preparing course deletion' },
  teacher_list_groups: { ar: 'عرض المجموعات الدراسية', en: 'Listing study groups' },
  teacher_create_group: { ar: 'إنشاء مجموعة دراسية', en: 'Creating study group' },
  teacher_delete_group: { ar: 'تجهيز حذف المجموعة', en: 'Preparing group deletion' },
  teacher_create_lesson: { ar: 'إضافة حصة جديدة', en: 'Adding lesson' },
  teacher_list_lessons: { ar: 'عرض حصص الاستوديو', en: 'Listing lessons' },
  teacher_list_exams: { ar: 'عرض الامتحانات', en: 'Listing exams' },
  teacher_toggle_exam_status: { ar: 'تحديث حالة الامتحان', en: 'Updating exam status' },
  teacher_create_homework: { ar: 'إنشاء واجب منزلي', en: 'Creating homework' },
  teacher_list_homeworks: { ar: 'عرض الواجبات', en: 'Listing homeworks' },
  teacher_create_schedule_note: { ar: 'إضافة ملاحظة للجدول', en: 'Adding schedule note' },
  teacher_send_group_announcement: { ar: 'إرسال إعلان للمجموعة', en: 'Sending announcement' },
  teacher_update_profile: { ar: 'تحديث الملف الشخصي', en: 'Updating profile' },
  teacher_list_enrollment_requests: { ar: 'عرض طلبات التسجيل', en: 'Checking enrollment requests' },
  teacher_approve_enrollment_request: { ar: 'تجهيز قبول الاشتراك', en: 'Preparing enrollment approval' },
  teacher_reject_enrollment_request: { ar: 'تجهيز رفض الاشتراك', en: 'Preparing enrollment rejection' },
  teacher_get_financials: { ar: 'جلب ملخص الأرباح', en: 'Loading financials' },
  teacher_get_at_risk_students: { ar: 'فحص رادار الطلاب المتعثرين', en: 'Checking at-risk students' },
  teacher_get_billing_and_credits: { ar: 'فحص الباقة ورصيد AI', en: 'Checking plan & AI credits' },
  student_get_dashboard_summary: { ar: 'جلب ملخص الطالب', en: 'Loading student stats' },
  student_list_courses: { ar: 'عرض مقرراتك الدراسية', en: 'Listing your courses' },
  student_get_course_lessons: { ar: 'عرض حصص المقرر', en: 'Loading course lessons' },
  student_toggle_lesson_complete: { ar: 'تحديث إنجاز الحصة', en: 'Updating lesson progress' },
  student_toggle_lesson_bookmark: { ar: 'تحديث المفضلة', en: 'Updating bookmark' },
  student_add_lesson_note: { ar: 'حفظ ملاحظة على الحصة', en: 'Saving lesson note' },
  student_list_groups: { ar: 'عرض مجموعاتك الدراسية', en: 'Listing your groups' },
  student_join_group_by_code: { ar: 'الانضمام للمجموعة بالكود', en: 'Joining group by code' },
  student_respond_group_invitation: { ar: 'الرد على دعوة المجموعة', en: 'Responding to invitation' },
  student_leave_group: { ar: 'تجهيز مغادرة المجموعة', en: 'Preparing group exit' },
  student_get_schedule: { ar: 'قراءة جدولك الأسبوعي', en: 'Loading weekly schedule' },
  student_create_study_session: { ar: 'إضافة جلسة مذاكرة', en: 'Adding study session' },
  student_toggle_study_session: { ar: 'تحديث حالة جلسة المذاكرة', en: 'Updating study session' },
  student_delete_study_session: { ar: 'حذف جلسة المذاكرة', en: 'Deleting study session' },
  student_create_schedule_note: { ar: 'إضافة ملاحظة للجدول', en: 'Adding schedule note' },
  student_toggle_schedule_note: { ar: 'تحديث حالة الملاحظة', en: 'Updating schedule note' },
  student_delete_schedule_note: { ar: 'حذف الملاحظة', en: 'Deleting schedule note' },
  student_list_exams: { ar: 'جلب امتحاناتك ودرجاتك', en: 'Loading exams & scores' },
  student_get_mistake_bank: { ar: 'قراءة بنك الأخطاء', en: 'Loading mistake bank' },
  student_list_homeworks: { ar: 'جلب واجباتك المنزلية', en: 'Loading homeworks' },
  student_get_attendance: { ar: 'جلب سجل الحضور والباركود', en: 'Loading attendance & pass' },
  student_list_ministry_curricula: { ar: 'عرض مناهج الوزارة', en: 'Loading Ministry curricula' },
  student_toggle_ministry_unit: { ar: 'تحديث تقدم الوحدة الوزارية', en: 'Updating unit progress' },
  student_list_ai_courses: { ar: 'عرض مقرراتك الشخصية', en: 'Loading personal courses' },
  student_create_ai_course: { ar: 'إنشاء مقرر شخصي', en: 'Creating personal course' },
  student_delete_ai_course: { ar: 'تجهيز حذف المقرر الشخصي', en: 'Preparing course deletion' },
  student_get_revision_plan: { ar: 'جلب خطة المراجعة الذكية', en: 'Loading revision plan' },
  student_get_gamification_and_leagues: { ar: 'جلب النقاط والإنجازات والدوري', en: 'Loading XP & leagues' },
  student_get_certificates: { ar: 'عرض شهاداتك المعتمدة', en: 'Loading certificates' },
  student_get_billing_and_credits: { ar: 'فحص الباقة ورصيد AI', en: 'Checking plan & AI credits' },
  student_update_profile: { ar: 'تحديث بياناتك الشخصية', en: 'Updating student profile' },
  center_get_dashboard_summary: { ar: 'جلب إحصائيات السنتر', en: 'Loading center stats' },
  center_list_branches: { ar: 'عرض فروع السنتر', en: 'Listing branches' },
  center_create_branch: { ar: 'إنشاء فرع جديد', en: 'Creating branch' },
  center_delete_branch: { ar: 'تجهيز حذف الفرع', en: 'Preparing branch deletion' },
  center_list_rooms: { ar: 'عرض قاعات السنتر', en: 'Listing halls' },
  center_create_room: { ar: 'إنشاء قاعة جديدة', en: 'Creating hall' },
  center_list_groups: { ar: 'عرض مجموعات السنتر', en: 'Listing center groups' },
  center_list_teachers: { ar: 'عرض معلمي السنتر', en: 'Listing center teachers' },
  center_get_financials: { ar: 'جلب ملخص ماليات السنتر', en: 'Loading center financials' },
  center_create_task: { ar: 'إضافة مهمة إدارية', en: 'Adding daily task' },
  center_create_announcement: { ar: 'نشر تعميم داخلي', en: 'Publishing memo' },
  parent_get_overview: { ar: 'جلب ملخص الأبناء', en: 'Loading children overview' },
  parent_get_child_report: { ar: 'جلب تقرير الطالب', en: 'Loading student report' },
  parent_list_inquiries: { ar: 'عرض الاستفسارات السابقة', en: 'Listing inquiries' },
  parent_create_inquiry: { ar: 'إرسال استفسار للمعلم', en: 'Sending inquiry' },
  admin_get_dashboard_summary: { ar: 'جلب ملخص المنصة', en: 'Loading platform summary' },
  admin_list_pending_verifications: { ar: 'فحص طلبات التوثيق المعلقة', en: 'Checking pending verifications' },
  admin_create_announcement: { ar: 'نشر إعلان عام', en: 'Publishing announcement' },
  admin_delete_announcement: { ar: 'تجهيز حذف الإعلان', en: 'Preparing announcement removal' },
};

const ROLE_STARTERS = {
  guest: {
    ar: ['اشرحلي المنصة', 'الباقات والأسعار', 'جولة الطالب', 'سجّل حساب جديد'],
    en: ['Explain Motafawweq', 'Plans & pricing', 'Student tour', 'Create an account'],
  },
  teacher: {
    ar: ['اشرحلي بوابة المعلم', 'اعملي مقرر أحياء تالتة ثانوي بـ 5 حصص', 'اعملي امتحان فيزياء 5 أسئلة اختياري', 'قولي ملخص إحصائياتي دلوقتي'],
    en: ['Explain Teacher tools', 'Create a Biology course with 5 lessons', 'Create a 5-question Physics MCQ exam', 'Give me my dashboard summary'],
  },
  student: {
    ar: ['اشرحلي بوابة الطالب', 'اشرحلي قانون أوم واختبرني فيه', 'ضيفلي جلسة مذاكرة فيزياء بكرة الساعة 6', 'إيه ملخص تقدمي وجدولي؟'],
    en: ['Explain Student tools', 'Explain Ohm’s Law and quiz me', 'Add a Physics study session tomorrow at 6 PM', 'Show my progress and schedule'],
  },
  center: {
    ar: ['اشرحلي بوابة السنتر', 'قولي ملخص إحصائيات السنتر', 'أنشئ قاعة جديدة بسعة 50 طالب', 'افتح الفروع والقاعات'],
    en: ['Explain Center tools', 'Center dashboard summary', 'Create a 50-seat hall', 'Open Branches & Halls'],
  },
  parent: {
    ar: ['اشرحلي بوابة ولي الأمر', 'اعرضلي ملخص أبنائي', 'إيه تقرير الحضور والامتحانات؟', 'ابعت استفسار للمعلم'],
    en: ['Explain Parent portal', 'Show my children overview', 'Attendance & exam report', 'Send inquiry to teacher'],
  },
};

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { voiceName: 'Aoede' };
    const parsed = JSON.parse(raw);
    const valid = COMPANION_VOICES.some((v) => v.id === parsed.voiceName);
    return { voiceName: valid ? parsed.voiceName : 'Aoede' };
  } catch {
    return { voiceName: 'Aoede' };
  }
}

function savePrefs(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

function getSpeechRecCtor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function mapConnectionError(err, isAr) {
  const code = String(err?.message || '');
  if (code === 'permission_denied') {
    return isAr
      ? 'اسمح بالوصول للميكروفون من شريط المتصفح علشان أسمعك فوراً.'
      : 'Please allow microphone access in your browser bar so I can hear you.';
  }
  if (code === 'no_microphone') {
    return isAr
      ? 'لم يتم العثور على ميكروفون. تقدر تكتبلي بالأسفل وهرد عليك فوراً.'
      : 'No microphone found. You can still type below and I will help right away.';
  }
  if (code === 'browser_unsupported') {
    return isAr
      ? 'المتصفح الحالي لا يدعم الصوت التفاعلي. استخدم Chrome أو Edge أو اكتبلي بالأسفل.'
      : 'This browser does not support interactive audio. Try Chrome/Edge or type below.';
  }
  return isAr
    ? 'الصوت التفاعلي مشغول لحظياً — تقدر تكتبلي بالأسفل أو تجرب تاني بعد ثواني.'
    : 'Interactive voice is momentarily busy—type below or try again shortly.';
}

function isRouteAllowed(path, allowedRoutes) {
  if (typeof path !== 'string' || !path.startsWith('/')) return null;
  if (!Array.isArray(allowedRoutes) || allowedRoutes.length === 0) return null;
  const exact = allowedRoutes.find((r) => r.path === path);
  if (exact) return exact;
  const basePath = path.split('?')[0];
  const baseMatch = allowedRoutes.find((r) => r.path === basePath);
  if (baseMatch) return { ...baseMatch, path };
  return null;
}

function buildRegisterStepPrompt(regState, isAr) {
  const step = regState?.step || 1;
  const role = regState?.role || 'student';

  if (step === 1) {
    if (!regState?.hasName) {
      return isAr
        ? 'قولي إنت طالب ولا معلم ولا ولي أمر ولا سنتر، واسمك وموبايلك — وهملاك البيانات فوراً!'
        : 'Tell me your role, full name, and phone or email—I will fill the form for you!';
    }
    if (!regState?.hasContact) {
      return isAr
        ? 'ممتاز! باقي رقم موبايلك أو إيميلك بس علشان نكمل للخطوة التانية.'
        : 'Great! Just share your phone number or email to continue.';
    }
    return isAr
      ? 'بيانات الخطوة الأولى جاهزة! قولي "التالي" أو اضغط التالي علشان نكمل.'
      : 'Step 1 is ready! Say "Next" or tap Continue.';
  }

  if (step === 2) {
    if (role === 'student') {
      return isAr
        ? 'قولي صفك الدراسي وشعبتك (مثلاً: تالتة ثانوي علمي علوم) وأنا أختارهم ليك.'
        : 'Tell me your grade and track (e.g., 3rd Secondary Biology) and I will select them.';
    }
    if (role === 'teacher') {
      return isAr
        ? 'قولي المادة اللي بتدرّسها (أحياء، فيزياء، كيمياء...) واسم السنتر لو حابب.'
        : 'Tell me the subject you teach (Physics, Biology, Math...) and optional center name.';
    }
    if (role === 'parent') {
      return isAr
        ? 'قولي كود الطالب (STD-XXXXXX) الموجود في إعدادات حساب ابنك لربط المتابعة.'
        : 'Share your child’s Student Code (STD-XXXXXX) from their Account Settings.';
    }
    return isAr
      ? 'قولي اسم السنتر التعليمي والمحافظة وأنا أكتبهم ليك فوراً.'
      : 'Tell me your learning center name and governorate and I will fill them in.';
  }

  return isAr
    ? 'آخر خطوة! اكتب كلمة مرور قوية بنفسك (10+ حروف: كبير وصغير ورقم ورمز) وتدخل حسابك فوراً.'
    : 'Final step! Type a strong password (10+ chars with upper, lower, number & symbol) to finish.';
}

export function VoiceAssistantWidget({ isExamFocusMode = false }) {
  if (isExamFocusMode) return null;
  return <PlatformCompanionInner />;
}

function PlatformCompanionInner() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, currentRole, currentUser, refreshUser, setSearchModalOpen } = useAuth();
  const { lang, setLang, isRtl } = useLanguage();
  const { setTheme, toggleTheme } = useTheme();
  const { refreshGroups } = useGroups();

  const isAr = lang !== 'en';
  const isRegisterPage = location.pathname === '/register';
  const isPortalRoute = /^\/(student|teacher|center|parent|admin)(\/|$)/.test(location.pathname);
  const hasMobileBottomNav = isAuthenticated && isPortalRoute;

  const initialPrefs = useMemo(() => loadPrefs(), []);
  // 'dock' (compact floating character + optional bubble) | 'register' (compact non-blocking registration bar) | 'open' (compact companion card)
  const [viewMode, setViewMode] = useState(() => (location.pathname === '/register' ? 'register' : 'dock'));
  const [voiceName, setVoiceName] = useState(initialPrefs.voiceName);
  const [voiceChannel, setVoiceChannel] = useState('idle'); // 'idle' | 'connecting' | 'connected' | 'local-mic'
  const [micMuted, setMicMuted] = useState(false);
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const [isRemoteSpeaking, setIsRemoteSpeaking] = useState(false);
  const [inputLevel, setInputLevel] = useState(0);
  const [remoteOutputLevel, setRemoteOutputLevel] = useState(0);
  const [activeToolName, setActiveToolName] = useState('');
  const [transientMood, setTransientMood] = useState(null); // 'waving' | 'celebrating' | null

  // Speech bubble shown right beside the floating character (zero-token welcome & quick replies!)
  const [speechBubble, setSpeechBubble] = useState(null); // { text, chips?: [], clipKey?, isWelcome?: boolean }
  const [registerState, setRegisterState] = useState(() => getLatestRegisterState());
  const [pageRoleTab, setPageRoleTab] = useState(null);

  // Determine the exact role context the user is currently standing on (portal role > register role > features/pricing tab > guest)
  const effectiveRole = useMemo(() => {
    if (isAuthenticated && currentRole) return currentRole;
    if (isRegisterPage && registerState?.role) return registerState.role;
    if (pageRoleTab) return pageRoleTab;
    return 'guest';
  }, [isAuthenticated, currentRole, isRegisterPage, registerState?.role, pageRoleTab]);
  const effectiveRoleRef = useRef(effectiveRole);

  useEffect(() => {
    effectiveRoleRef.current = effectiveRole;
  }, [effectiveRole]);

  useEffect(() => {
    const onPageRole = (e) => setPageRoleTab(e?.detail?.role || null);
    window.addEventListener('motafawweq:page-role', onPageRole);
    return () => window.removeEventListener('motafawweq:page-role', onPageRole);
  }, []);

  const [capabilities, setCapabilities] = useState(null);
  const [messages, setMessages] = useState([]);
  const [userDraft, setUserDraft] = useState('');
  const [modelDraft, setModelDraft] = useState('');
  const [inputText, setInputText] = useState('');
  const [isTextBusy, setIsTextBusy] = useState(false);
  const [pendingConfirmation, setPendingConfirmation] = useState(null);
  const [errorText, setErrorText] = useState('');
  const [copiedCode, setCopiedCode] = useState('');

  const voiceGender = voiceName === 'Puck' ? 'male' : 'female';
  const {
    isPlayingLocalAudio,
    localAudioLevel,
    awaitingAudioUnlock,
    playStaticClip,
    speakBrowserFallback,
    stopLocalAudio,
    unlockPendingAudio,
  } = useCompanionAudio({ speakerMuted });

  const clientRef = useRef(null);
  const localRecRef = useRef(null);
  const sessionRef = useRef(null);
  const feedRef = useRef(null);
  const inputRef = useRef(null);
  const userDraftRef = useRef('');
  const modelDraftRef = useRef('');
  const messagesRef = useRef([]);
  const pendingRef = useRef(null);
  const requestChainRef = useRef(Promise.resolve());
  const routeRef = useRef(location.pathname);
  const isArRef = useRef(isAr);
  const langRef = useRef(lang);
  const voiceGenderRef = useRef(voiceGender);
  const registerStateRef = useRef(registerState);
  const isAuthenticatedRef = useRef(isAuthenticated);
  const lastActivityTsRef = useRef(Date.now());
  const transientMoodTimerRef = useRef(null);
  const lastRegStepSpokenRef = useRef(0);
  const didEnterRegisterRef = useRef(false);

  useEffect(() => {
    routeRef.current = location.pathname;
  }, [location.pathname]);

  useEffect(() => {
    isArRef.current = isAr;
    langRef.current = lang;
    voiceGenderRef.current = voiceGender;
    isAuthenticatedRef.current = isAuthenticated;
  }, [isAr, lang, voiceGender, isAuthenticated]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    pendingRef.current = pendingConfirmation;
  }, [pendingConfirmation]);

  useEffect(() => {
    registerStateRef.current = registerState;
  }, [registerState]);

  useEffect(() => {
    savePrefs({ voiceName });
  }, [voiceName]);

  const flashMood = useCallback((mood, ms = 2400) => {
    setTransientMood(mood);
    if (transientMoodTimerRef.current) clearTimeout(transientMoodTimerRef.current);
    transientMoodTimerRef.current = setTimeout(() => {
      setTransientMood(null);
    }, ms);
  }, []);

  // Subscribe to live RegistrationPage state
  useEffect(() => {
    setRegisterState(getLatestRegisterState());
    return subscribeRegisterState((next) => {
      setRegisterState(next);
    });
  }, []);

  // Cleanup everything on unmount
  useEffect(() => {
    return () => {
      if (transientMoodTimerRef.current) clearTimeout(transientMoodTimerRef.current);
      if (clientRef.current) {
        clientRef.current.disconnect();
        clientRef.current = null;
      }
      if (localRecRef.current) {
        try {
          localRecRef.current.abort();
        } catch {
          // ignore
        }
        localRecRef.current = null;
      }
    };
  }, []);

  // Reset auth-specific state cleanly when switching between guest & authenticated roles
  useEffect(() => {
    setCapabilities(null);
    setPendingConfirmation(null);
    if (clientRef.current) {
      clientRef.current.disconnect();
      clientRef.current = null;
      setVoiceChannel('idle');
      setIsRemoteSpeaking(false);
    }
  }, [isAuthenticated, currentRole]);

  // ── ZERO-TOKEN FIRST-ENTRY WELCOME (Static Pre-Recorded Audio + Waving Character!) ──
  useEffect(() => {
    if (isRegisterPage) return undefined;

    let alreadyWelcomed = false;
    try {
      alreadyWelcomed = sessionStorage.getItem(WELCOME_SESSION_KEY) === '1';
    } catch {
      alreadyWelcomed = false;
    }
    if (alreadyWelcomed) return undefined;

    const timer = setTimeout(() => {
      try {
        sessionStorage.setItem(WELCOME_SESSION_KEY, '1');
      } catch {
        // ignore
      }

      const ar = isArRef.current;
      const firstName = (currentUser?.name || '').trim().split(' ')[0] || '';
      const activeRole = effectiveRoleRef.current;

      const roleWelcomeClip =
        isAuthenticatedRef.current && ['student', 'teacher', 'center', 'parent'].includes(activeRole)
          ? `welcome_${activeRole}`
          : 'welcome';

      const roleWelcomeTextAr = {
        student: `أهلاً بيك يا ${firstName || 'بطل'} في بوابتك على متفوّق! حصصك وجدولك وامتحاناتك كلها جاهزة قدامك.`,
        teacher: `أهلاً بحضرتك يا ${firstName || 'أستاذنا'} في بوابة المعلم على متفوّق! أقدر أشرحلك أدواتك أو أنشئلك مقرر أو امتحان في لحظة.`,
        center: `أهلاً بحضرتك في بوابة السنتر التعليمي على متفوّق! قاعاتك وحضور الباركود والحسابات كلها تحت إيدك.`,
        parent: `أهلاً بحضرتك في بوابة ولي الأمر على متفوّق! هنا تقدر تطمئن على حضور ابنك ودرجاته أول بأول.`,
      };

      const roleExplainChipAr = {
        student: 'اشرحلي بوابة الطالب',
        teacher: 'اشرحلي بوابة المعلم',
        center: 'اشرحلي بوابة السنتر',
        parent: 'اشرحلي بوابة ولي الأمر',
      };

      const welcomeText = isAuthenticatedRef.current
        ? ar
          ? roleWelcomeTextAr[activeRole] ||
            `أهلاً يا ${firstName || 'بطل'}! أنا رفيقك في منصة متفوّق — اضغط عليا في أي وقت أساعدك.`
          : `Welcome back${firstName ? `, ${firstName}` : ''}! I'm your Motafawweq guide—tap me anytime for a tour or quick action.`
        : ar
          ? 'أهلاً بيك ومنوّر منصة متفوّق! أنا رفيقك الذكي هنا — تحب أشرحلك المنصة ولا نبدأ نسجّل حسابك سوا في ثواني؟'
          : "Welcome to Motafawweq! I'm your smart platform guide—want a quick tour or shall we set up your account together?";

      const welcomeChips = isAuthenticatedRef.current
        ? ar
          ? [roleExplainChipAr[activeRole] || 'اشرحلي المنصة', 'قولي ملخص حسابي']
          : ['Explain Motafawweq', 'My summary']
        : ar
          ? ['اشرحلي المنصة', 'سجّل حساب جديد', 'الباقات والأسعار']
          : ['Explain Motafawweq', 'Create account', 'Plans & pricing'];

      setSpeechBubble({
        text: welcomeText,
        chips: welcomeChips,
        clipKey: roleWelcomeClip,
        isWelcome: true,
      });
      flashMood('waving', 3600);

      // Zero-token studio Gemini pre-recorded voice welcome!
      playStaticClip({
        clipKey: roleWelcomeClip,
        lang: langRef.current,
        voiceGender: voiceGenderRef.current,
        fallbackText: welcomeText,
        allowGestureUnlock: true,
      });
    }, 550);

    return () => clearTimeout(timer);
    // Run only once on initial mount / entry route
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRegisterPage]);

  // ── REGISTRATION PAGE AUTO-ACTIVATION (Active from Step 1, Zero-Token Step Guides!) ──
  useEffect(() => {
    if (!isRegisterPage) {
      didEnterRegisterRef.current = false;
      lastRegStepSpokenRef.current = 0;
      if (viewMode === 'register') {
        setViewMode('dock');
      }
      return;
    }

    // Activate Registration Helper Bar immediately on entering /register!
    if (!didEnterRegisterRef.current) {
      didEnterRegisterRef.current = true;
      lastRegStepSpokenRef.current = 1;
      setSpeechBubble(null);
      setViewMode((prev) => (prev === 'open' ? 'open' : 'register'));
      flashMood('waving', 2600);

      // Mark session welcomed so returning to `/` won't double-welcome
      try {
        sessionStorage.setItem(WELCOME_SESSION_KEY, '1');
      } catch {
        // ignore
      }

      if (voiceChannel !== 'connected') {
        playStaticClip({
          clipKey: 'register_step1',
          lang: langRef.current,
          voiceGender: voiceGenderRef.current,
          fallbackText: buildRegisterStepPrompt({ step: 1, role: 'student' }, isArRef.current),
          allowGestureUnlock: true,
        });
      }
    }
  }, [isRegisterPage, viewMode, voiceChannel, flashMood, playStaticClip]);

  // React smoothly when the user advances to Step 2 or Step 3 on /register (0 tokens!)
  useEffect(() => {
    if (!isRegisterPage || !registerState?.step) return;
    const step = registerState.step;
    if (step === lastRegStepSpokenRef.current) return;
    lastRegStepSpokenRef.current = step;

    if (step === 2 || step === 3) {
      flashMood('celebrating', 1800);
      if (voiceChannel !== 'connected') {
        const clipKey = step === 2 ? 'register_step2' : 'register_step3';
        playStaticClip({
          clipKey,
          lang: langRef.current,
          voiceGender: voiceGenderRef.current,
          fallbackText: buildRegisterStepPrompt(registerState, isArRef.current),
          allowGestureUnlock: false,
        });
      }
    }
  }, [isRegisterPage, registerState, voiceChannel, flashMood, playStaticClip]);

  // Keep open welcome speech bubble synced if user switches interface language live
  useEffect(() => {
    setSpeechBubble((prev) => {
      if (!prev?.isWelcome) return prev;
      const ar = lang !== 'en';
      const first = (currentUser?.name || '').trim().split(' ')[0] || '';
      const activeRole = effectiveRoleRef.current;
      const roleWelcomeTextAr = {
        student: `أهلاً بيك يا ${first || 'بطل'} في بوابتك على متفوّق! حصصك وجدولك وامتحاناتك كلها جاهزة قدامك.`,
        teacher: `أهلاً بحضرتك يا ${first || 'أستاذنا'} في بوابة المعلم على متفوّق! أقدر أشرحلك أدواتك أو أنشئلك مقرر أو امتحان في لحظة.`,
        center: `أهلاً بحضرتك في بوابة السنتر التعليمي على متفوّق! قاعاتك وحضور الباركود والحسابات كلها تحت إيدك.`,
        parent: `أهلاً بحضرتك في بوابة ولي الأمر على متفوّق! هنا تقدر تطمئن على حضور ابنك ودرجاته أول بأول.`,
      };
      const roleExplainChipAr = {
        student: 'اشرحلي بوابة الطالب',
        teacher: 'اشرحلي بوابة المعلم',
        center: 'اشرحلي بوابة السنتر',
        parent: 'اشرحلي بوابة ولي الأمر',
      };
      return {
        ...prev,
        text: isAuthenticatedRef.current
          ? ar
            ? roleWelcomeTextAr[activeRole] ||
              `أهلاً يا ${first || 'بطل'}! أنا رفيقك في منصة متفوّق — اضغط عليا في أي وقت أساعدك.`
            : `Welcome back${first ? `, ${first}` : ''}! I'm your Motafawweq guide—tap me anytime for a tour or quick action.`
          : ar
            ? 'أهلاً بيك ومنوّر منصة متفوّق! أنا رفيقك الذكي هنا — تحب أشرحلك المنصة ولا نبدأ نسجّل حسابك سوا في ثواني؟'
            : "Welcome to Motafawweq! I'm your smart platform guide—want a quick tour or shall we set up your account together?",
        chips: isAuthenticatedRef.current
          ? ar
            ? [roleExplainChipAr[activeRole] || 'اشرحلي المنصة', 'قولي ملخص حسابي']
            : ['Explain Motafawweq', 'My summary']
          : ar
            ? ['اشرحلي المنصة', 'سجّل حساب جديد', 'الباقات والأسعار']
            : ['Explain Motafawweq', 'Create account', 'Plans & pricing'],
      };
    });
  }, [lang, currentUser?.name]);

  // Keyboard shortcuts: Alt+M toggles companion; Escape minimizes cleanly without killing active voice
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.altKey && (e.key === 'm' || e.key === 'M' || e.key === 'ة')) {
        e.preventDefault();
        setViewMode((prev) => (prev === 'open' ? (isRegisterPage ? 'register' : 'dock') : 'open'));
      } else if (e.key === 'Escape' && viewMode === 'open') {
        setViewMode(isRegisterPage ? 'register' : 'dock');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode, isRegisterPage]);

  // Prefetch role capabilities only for authenticated portal users when drawer is open
  useEffect(() => {
    if (!isAuthenticated || viewMode !== 'open') return undefined;
    let active = true;
    assistantService
      .getCapabilities(lang)
      .then((res) => {
        if (!active) return;
        setCapabilities(res?.data || null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthenticated, viewMode, lang, currentRole]);

  // Auto-scroll conversation feed
  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [messages, userDraft, modelDraft, activeToolName, isTextBusy, pendingConfirmation]);

  // ── Token-Saving Idle Auto-Sleep Guard (disconnects silent WebSocket after 75s) ──
  useEffect(() => {
    if (voiceChannel !== 'connected') return undefined;
    lastActivityTsRef.current = Date.now();
    const interval = setInterval(() => {
      if (isRemoteSpeaking || inputLevel > 0.09 || activeToolName) {
        lastActivityTsRef.current = Date.now();
        return;
      }
      if (Date.now() - lastActivityTsRef.current >= VOICE_IDLE_SLEEP_MS) {
        if (clientRef.current) {
          clientRef.current.disconnect();
          clientRef.current = null;
        }
        setVoiceChannel('idle');
        setIsRemoteSpeaking(false);
        setInputLevel(0);
        setRemoteOutputLevel(0);
        const note = isArRef.current
          ? 'استرحت شوية عشان أوفرلك — اضغط المايك في أي وقت لما تحب نكمل!'
          : 'Paused voice to save resources—tap the mic anytime to continue!';
        setSpeechBubble({ text: note, chips: [] });
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [voiceChannel, isRemoteSpeaking, inputLevel, activeToolName]);

  const flushUserDraft = useCallback(() => {
    const text = userDraftRef.current.trim();
    if (!text) return;
    userDraftRef.current = '';
    setUserDraft('');
    setMessages((prev) => [
      ...prev,
      {
        id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'user',
        content: text,
        viaVoice: true,
      },
    ]);
  }, []);

  const flushModelDraft = useCallback(() => {
    const text = modelDraftRef.current.trim();
    if (!text) return;
    modelDraftRef.current = '';
    setModelDraft('');
    setMessages((prev) => [
      ...prev,
      {
        id: `asst-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        content: text,
        actions: [],
      },
    ]);
  }, []);

  const applyUiEffects = useCallback(
    (effects) => {
      if (!Array.isArray(effects) || !effects.length) return;
      for (const eff of effects) {
        if (!eff || typeof eff !== 'object') continue;
        if (eff.type === 'navigate' && typeof eff.path === 'string' && eff.path.startsWith('/')) {
          navigate(eff.path);
        } else if (eff.type === 'theme') {
          if (eff.mode === 'dark' || eff.mode === 'light') setTheme(eff.mode);
          else toggleTheme();
        } else if (eff.type === 'language' && (eff.lang === 'ar' || eff.lang === 'en')) {
          setLang(eff.lang);
        } else if (eff.type === 'refresh_user' && typeof refreshUser === 'function') {
          refreshUser();
        } else if (eff.type === 'open_search' && typeof setSearchModalOpen === 'function') {
          setSearchModalOpen(true);
        } else if (eff.type === 'refresh') {
          if (
            ['teacher_groups', 'student_groups', 'student_schedule', 'center_groups', 'all'].includes(
              eff.scope || 'all'
            ) &&
            typeof refreshGroups === 'function'
          ) {
            refreshGroups();
          }
          window.dispatchEvent(
            new CustomEvent('motafawweq:assistant-refresh', {
              detail: { scope: eff.scope || 'all' },
            })
          );
        }
      }
    },
    [navigate, setTheme, toggleTheme, setLang, refreshUser, setSearchModalOpen, refreshGroups]
  );

  const appendActionEntry = useCallback((action) => {
    if (!action) return;
    setMessages((prev) => [
      ...prev,
      {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'action',
        action,
      },
    ]);
  }, []);

  const handleVoiceToolCall = useCallback(
    async (fc) => {
      const toolName = String(fc?.name || '').trim();
      const args = fc?.args && typeof fc.args === 'object' ? fc.args : {};
      const ar = isArRef.current;

      lastActivityTsRef.current = Date.now();
      flushUserDraft();
      flushModelDraft();
      setActiveToolName(toolName);

      try {
        // 1. Zero-latency client-side Registration Form Filler!
        if (toolName === 'fill_registration_form') {
          if (routeRef.current !== '/register') {
            navigate('/register');
          }
          const { fields, action } = normalizeRegistrationToolArgs(args, registerStateRef.current);
          emitRegisterFill({ fields, action });
          playActionChime('ok');
          flashMood('celebrating', 1800);

          const filledKeys = Object.keys(fields);
          appendActionEntry({
            ok: true,
            tool: 'fill_registration_form',
            title_ar: 'تم تحديث بيانات التسجيل',
            title_en: 'Registration form updated',
            summary_ar: filledKeys.length
              ? 'ملأتلك البيانات المطلوبة مباشرة في استمارة التسجيل.'
              : 'نقلتك للخطوة التالية في التسجيل.',
            summary_en: filledKeys.length
              ? 'Filled your details directly into the registration form.'
              : 'Moved to the requested registration step.',
          });
          return {
            ok: true,
            filled_fields: fields,
            step_action: action,
            current_step: registerStateRef.current?.step || 1,
          };
        }

        // 2. Zero-latency client-side Platform Knowledge Base Lookup (Role-Aware!)
        if (toolName === 'get_platform_info') {
          const requestedTopic = String(args.topic || 'overview').toLowerCase();
          const topic =
            requestedTopic === 'overview' && effectiveRoleRef.current !== 'guest'
              ? effectiveRoleRef.current
              : requestedTopic;
          const info = getPlatformKnowledgeTopic(topic, langRef.current);
          playActionChime('ok');
          return {
            ok: true,
            topic: info.topic,
            title: info.title,
            details: info.reply,
            action_url: info.action_url || undefined,
          };
        }

        // 3. Zero-latency client-side Navigation
        if (toolName === 'navigate_to') {
          const allowed = isAuthenticatedRef.current
            ? sessionRef.current?.routes || capabilities?.routes || PUBLIC_ALLOWED_ROUTES
            : PUBLIC_ALLOWED_ROUTES;
          const match = isRouteAllowed(args.path, allowed);
          if (!match) {
            playActionChime('error');
            return {
              ok: false,
              error: 'Unauthorized route',
              allowed_paths: allowed.map((r) => r.path),
            };
          }
          navigate(match.path);
          playActionChime('ok');
          appendActionEntry({
            ok: true,
            tool: 'navigate_to',
            title_ar: `تم فتح ${match.label_ar || match.path}`,
            title_en: `Opened ${match.label_en || match.path}`,
            summary_ar: `انتقلت إلى ${match.label_ar || match.path}.`,
            summary_en: `Navigated to ${match.label_en || match.path}.`,
            action_url: match.path,
          });
          return { ok: true, navigated_to: match.path, label: ar ? match.label_ar : match.label_en };
        }

        if (toolName === 'toggle_theme') {
          const mode = args.mode === 'dark' || args.mode === 'light' ? args.mode : 'toggle';
          if (mode === 'dark' || mode === 'light') setTheme(mode);
          else toggleTheme();
          playActionChime('ok');
          appendActionEntry({
            ok: true,
            tool: 'toggle_theme',
            title_ar: mode === 'dark' ? 'تم تفعيل الوضع الداكن' : mode === 'light' ? 'تم تفعيل الوضع الفاتح' : 'تم تبديل المظهر',
            title_en: mode === 'dark' ? 'Dark Mode Enabled' : mode === 'light' ? 'Light Mode Enabled' : 'Theme Toggled',
            summary_ar: mode === 'dark' ? 'تم التحويل للوضع الداكن.' : 'تم التحويل للوضع الفاتح.',
            summary_en: `Theme set to ${mode}.`,
          });
          return { ok: true, mode };
        }

        if (toolName === 'switch_language') {
          const targetLang = args.lang === 'en' ? 'en' : 'ar';
          setLang(targetLang);
          playActionChime('ok');
          appendActionEntry({
            ok: true,
            tool: 'switch_language',
            title_ar: targetLang === 'ar' ? 'تم التحويل للعربية' : 'Switched to English',
            title_en: targetLang === 'ar' ? 'Switched to Arabic' : 'Switched to English',
            summary_ar: targetLang === 'ar' ? 'المنصة الآن باللغة العربية.' : 'Platform switched to English.',
            summary_en: targetLang === 'ar' ? 'Switched to Arabic.' : 'Switched to English.',
          });
          return { ok: true, lang: targetLang };
        }

        if (toolName === 'open_search' && isAuthenticatedRef.current) {
          setSearchModalOpen?.(true);
          playActionChime('ok');
          return { ok: true };
        }

        // Guests cannot execute backend portal mutations
        if (!isAuthenticatedRef.current) {
          return { ok: false, error: 'Sign in required for account actions.' };
        }

        // Authenticated Backend Tool Execution
        const res = await assistantService.executeTool({ tool: toolName, arguments: args });
        const data = res?.data || {};

        if (data.requires_confirmation && data.pending_confirmation) {
          setPendingConfirmation(data.pending_confirmation);
          playActionChime('listen');
          return {
            ok: true,
            requires_confirmation: true,
            message: ar ? data.summary_ar : data.summary_en,
            instruction: 'A confirmation card is now visible on screen. Politely ask the user to tap Confirm or Cancel.',
          };
        }

        applyUiEffects(data.ui_effects);
        appendActionEntry(data);
        playActionChime(data.ok === false ? 'error' : 'ok');
        if (data.ok !== false) flashMood('celebrating', 1500);

        return {
          ok: Boolean(data.ok),
          summary: ar ? data.summary_ar || data.title_ar : data.summary_en || data.title_en,
          data: data.data || {},
          action_url: data.action_url || undefined,
        };
      } catch (err) {
        playActionChime('error');
        const msg = err?.message || (ar ? 'تعذر تنفيذ الإجراء حالياً.' : 'Failed to execute action.');
        appendActionEntry({
          ok: false,
          tool: toolName,
          title_ar: 'تعذر تنفيذ الإجراء',
          title_en: 'Action Failed',
          summary_ar: msg,
          summary_en: msg,
        });
        return { ok: false, error: msg };
      } finally {
        setActiveToolName('');
      }
    },
    [
      capabilities,
      flushUserDraft,
      flushModelDraft,
      navigate,
      setTheme,
      toggleTheme,
      setLang,
      setSearchModalOpen,
      applyUiEffects,
      appendActionEntry,
      flashMood,
    ]
  );

  const stopVoiceChannel = useCallback(
    ({ silent = false } = {}) => {
      flushUserDraft();
      flushModelDraft();
      stopLocalAudio();
      if (clientRef.current) {
        clientRef.current.disconnect();
        clientRef.current = null;
      }
      if (localRecRef.current) {
        try {
          localRecRef.current.abort();
        } catch {
          // ignore
        }
        localRecRef.current = null;
      }
      setVoiceChannel('idle');
      setIsRemoteSpeaking(false);
      setInputLevel(0);
      setRemoteOutputLevel(0);
      setActiveToolName('');
      if (!silent) {
        setMicMuted(false);
      }
    },
    [flushUserDraft, flushModelDraft, stopLocalAudio]
  );

  // Local Zero-Token Browser Speech Recognition Fallback (used if real-time voice endpoint is busy/offline)
  const submitTypedCommandRef = useRef(null);

  const startLocalVoiceDictation = useCallback(() => {
    const SpeechRec = getSpeechRecCtor();
    if (!SpeechRec) return false;

    stopLocalAudio();
    try {
      const rec = new SpeechRec();
      rec.lang = langRef.current === 'en' ? 'en-US' : 'ar-EG';
      rec.continuous = false;
      rec.interimResults = true;
      localRecRef.current = rec;

      rec.onstart = () => {
        setVoiceChannel('local-mic');
        setInputLevel(0.45);
      };

      rec.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const res = event.results[i];
          const text = (res[0]?.transcript || '').trim();
          if (!text) continue;
          if (res.isFinal) {
            setUserDraft('');
            setInputLevel(0);
            setVoiceChannel('idle');
            submitTypedCommandRef.current?.(text, { speakLocalReply: true });
            return;
          }
          interim += (interim ? ' ' : '') + text;
        }
        if (interim) {
          setUserDraft(interim);
          setInputLevel(0.75);
        }
      };

      rec.onerror = () => {
        setVoiceChannel('idle');
        setInputLevel(0);
        setUserDraft('');
      };

      rec.onend = () => {
        if (localRecRef.current === rec) localRecRef.current = null;
        setVoiceChannel((prev) => (prev === 'local-mic' ? 'idle' : prev));
        setInputLevel(0);
      };

      rec.start();
      return true;
    } catch {
      return false;
    }
  }, [stopLocalAudio]);

  const startVoiceSession = useCallback(
    async ({ overrideVoiceName } = {}) => {
      if (voiceChannel === 'connecting') return false;
      const chosenVoice = overrideVoiceName || voiceName;

      setErrorText('');
      stopVoiceChannel({ silent: true });
      setVoiceChannel('connecting');

      const createClient = () =>
        new GeminiLiveClient({
          onStateChange: (state) => {
            if (state === 'connected') {
              lastActivityTsRef.current = Date.now();
              setVoiceChannel('connected');
            } else if (state === 'disconnected') {
              flushUserDraft();
              flushModelDraft();
              setVoiceChannel('idle');
              setIsRemoteSpeaking(false);
              setInputLevel(0);
              setRemoteOutputLevel(0);
              setActiveToolName('');
            }
          },
          onInputLevel: (lvl) => {
            setInputLevel(lvl);
            if (lvl > 0.09) lastActivityTsRef.current = Date.now();
          },
          onOutputLevel: (lvl) => setRemoteOutputLevel(lvl),
          onSpeakingChange: (speaking) => {
            setIsRemoteSpeaking(speaking);
            if (speaking) lastActivityTsRef.current = Date.now();
          },
          onInputTranscript: (chunk) => {
            if (!chunk) return;
            lastActivityTsRef.current = Date.now();
            if (modelDraftRef.current.trim()) flushModelDraft();
            userDraftRef.current += chunk;
            setUserDraft(userDraftRef.current);
          },
          onOutputTranscript: (chunk) => {
            if (!chunk) return;
            lastActivityTsRef.current = Date.now();
            if (userDraftRef.current.trim()) flushUserDraft();
            modelDraftRef.current += chunk;
            setModelDraft(modelDraftRef.current);
          },
          onTurnComplete: () => {
            flushUserDraft();
            flushModelDraft();
          },
          onInterrupted: () => {
            flushModelDraft();
          },
          onToolCall: handleVoiceToolCall,
        });

      const fetchSessionPayload = async () => {
        if (isAuthenticatedRef.current) {
          return assistantService.createLiveSession({
            language: langRef.current,
            currentRoute: routeRef.current,
          });
        }
        const rs = registerStateRef.current;
        const registerContext =
          routeRef.current === '/register' && rs
            ? {
                step: rs.step || 1,
                role: rs.role || 'student',
                contact_mode: rs.contactMode || 'phone',
                has_name: Boolean(rs.hasName),
                has_contact: Boolean(rs.hasContact),
                grade: rs.grade || undefined,
                track: rs.track || undefined,
              }
            : null;
        return assistantService.createPublicLiveSession({
          language: langRef.current,
          currentRoute: routeRef.current,
          registerContext,
        });
      };

      const attemptConnect = async (session, targetModel) => {
        const client = createClient();
        client.setMicMuted(micMuted);
        client.setSpeakerMuted(speakerMuted);
        clientRef.current = client;
        await client.connect({
          token: session.token,
          wsUrl: session.ws_url,
          model: targetModel,
          voiceName: chosenVoice,
          systemInstruction: session.system_instruction,
          functionDeclarations: session.function_declarations,
          startMic: true,
        });
      };

      try {
        const res = await fetchSessionPayload();
        const session = res?.data;
        if (!session?.token || !session?.ws_url) {
          throw new Error('session_missing_token');
        }
        sessionRef.current = session;
        if (session.snapshot) {
          setCapabilities((prev) =>
            prev
              ? { ...prev, snapshot: session.snapshot, routes: session.routes || prev.routes }
              : {
                  role: session.role,
                  routes: session.routes || [],
                  snapshot: session.snapshot,
                  starters: session.starters || [],
                }
          );
        }

        try {
          await attemptConnect(session, session.model);
        } catch (primaryErr) {
          const code = String(primaryErr?.message || '');
          const isMicError =
            code === 'permission_denied' || code === 'no_microphone' || code === 'browser_unsupported';
          if (isMicError || !session.fallback_model || session.fallback_model === session.model) {
            throw primaryErr;
          }
          const retryRes = await fetchSessionPayload();
          const retrySession = retryRes?.data;
          if (!retrySession?.token || !retrySession?.ws_url) throw primaryErr;
          sessionRef.current = retrySession;
          await attemptConnect(retrySession, retrySession.fallback_model || session.fallback_model);
        }

        playActionChime('listen');
        return true;
      } catch (err) {
        stopVoiceChannel({ silent: true });
        const code = String(err?.message || '');
        const isMicError = code === 'permission_denied' || code === 'no_microphone' || code === 'browser_unsupported';

        // If network/API unavailable (NOT mic denied), fall back seamlessly to Zero-Token Browser Voice!
        if (!isMicError && startLocalVoiceDictation()) {
          return true;
        }
        setErrorText(mapConnectionError(err, isArRef.current));
        return false;
      }
    },
    [
      voiceChannel,
      voiceName,
      stopVoiceChannel,
      flushUserDraft,
      flushModelDraft,
      handleVoiceToolCall,
      micMuted,
      speakerMuted,
      startLocalVoiceDictation,
    ]
  );

  const handleVoiceSwitch = useCallback(
    (nextVoice) => {
      if (nextVoice === voiceName) return;
      setVoiceName(nextVoice);
      if (voiceChannel === 'connected') {
        startVoiceSession({ overrideVoiceName: nextVoice });
      }
    },
    [voiceName, voiceChannel, startVoiceSession]
  );

  const handleToggleMic = useCallback(() => {
    if (voiceChannel === 'local-mic') {
      stopVoiceChannel();
      return;
    }
    if (voiceChannel === 'connected') {
      setMicMuted((prev) => {
        const next = !prev;
        clientRef.current?.setMicMuted(next);
        return next;
      });
      return;
    }
    if (voiceChannel === 'idle') {
      startVoiceSession();
    }
  }, [voiceChannel, stopVoiceChannel, startVoiceSession]);

  const handleToggleSpeaker = useCallback(() => {
    setSpeakerMuted((prev) => {
      const next = !prev;
      clientRef.current?.setSpeakerMuted(next);
      if (next) stopLocalAudio();
      return next;
    });
  }, [stopLocalAudio]);

  const buildHistoryPayload = useCallback(() => {
    return messagesRef.current
      .filter((m) => (m.role === 'user' || m.role === 'assistant') && m.content)
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));
  }, []);

  const speakZeroTokenResult = useCallback(
    ({ audioKey, text }) => {
      if (speakerMuted || voiceChannel === 'connected') return;
      if (audioKey) {
        playStaticClip({
          clipKey: audioKey,
          lang: langRef.current,
          voiceGender: voiceGenderRef.current,
          fallbackText: text,
          allowGestureUnlock: false,
        });
      } else if (text) {
        speakBrowserFallback(text, langRef.current);
      }
    },
    [speakerMuted, voiceChannel, playStaticClip, speakBrowserFallback]
  );

  const submitTypedCommand = useCallback(
    (rawText, { speakLocalReply = true, fromChip = false } = {}) => {
      const text = String(rawText || '').trim();
      if (!text) return;

      setErrorText('');
      setInputText('');
      setSpeechBubble(null);
      if (awaitingAudioUnlock) unlockPendingAudio();

      // If voice session is connected and this wasn't a zero-token quick info chip, inject into active voice stream
      if (voiceChannel === 'connected' && clientRef.current?.isConnected && !fromChip) {
        flushUserDraft();
        flushModelDraft();
        setMessages((prev) => [
          ...prev,
          {
            id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            role: 'user',
            content: text,
            viaVoice: false,
          },
        ]);
        clientRef.current.sendText(text);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'user',
          content: text,
          viaVoice: false,
        },
      ]);

      // LAYER 0 (0 Tokens, <5ms): Registration Form Smart Auto-Filler when on /register!
      if (routeRef.current === '/register') {
        const regParsed = parseRegistrationUtterance(text, registerStateRef.current, langRef.current);
        if (regParsed?.matched) {
          if (Object.keys(regParsed.fields).length > 0 || regParsed.action) {
            emitRegisterFill({ fields: regParsed.fields, action: regParsed.action });
          }
          if (regParsed.filledLabels?.length > 0) {
            appendActionEntry({
              ok: true,
              tool: 'fill_registration_form',
              title_ar: 'تم ملء بياناتك في الاستمارة',
              title_en: 'Form fields filled',
              summary_ar: regParsed.filledLabels.join(' • '),
              summary_en: regParsed.filledLabels.join(' • '),
            });
            flashMood('celebrating', 1800);
          }
          if (regParsed.reply) {
            setMessages((prev) => [
              ...prev,
              {
                id: `asst-${Date.now()}`,
                role: 'assistant',
                content: regParsed.reply,
                actions: [],
              },
            ]);
            if (speakLocalReply) speakZeroTokenResult({ text: regParsed.reply });
          }
          playActionChime('ok');
          return;
        }
      }

      // LAYER 1 (0 Tokens, <5ms): Instant Command Router + Role-Aware Platform Knowledge Base!
      const instant = matchInstantCommand({
        text,
        role: effectiveRoleRef.current,
        lang: langRef.current,
        snapshot: capabilities?.snapshot || sessionRef.current?.snapshot || null,
        hasPendingConfirmation: Boolean(pendingRef.current?.token),
        userName: currentUser?.name || '',
        starters: capabilities?.starters || [],
      });

      if (instant) {
        applyUiEffects(instant.ui_effects);
        if (Array.isArray(instant.actions) && instant.actions.length > 0) {
          instant.actions.forEach(appendActionEntry);
        }
        if (instant.reply) {
          setMessages((prev) => [
            ...prev,
            {
              id: `asst-${Date.now()}`,
              role: 'assistant',
              content: instant.reply,
              actions: [],
            },
          ]);
          if (speakLocalReply) {
            speakZeroTokenResult({ audioKey: instant.audioKey || null, text: instant.spoken_reply || instant.reply });
          }
        }
        playActionChime('ok');
        return;
      }

      // LAYER 1B (Guest fallback with 0 backend errors): Guide guest warmly to platform topics or voice!
      if (!isAuthenticatedRef.current) {
        const guestFallback = isArRef.current
          ? routeRef.current === '/register'
            ? 'قولي بياناتك زي: "أنا طالب اسمي أحمد ورقمي 01012345678" أو اضغط زر المايك علشان أساعدك بصوتي خطوة بخطوة!'
            : 'أقدر أشرحلك المنصة، الباقات والأسعار، مميزات الطالب أو المعلم أو السنتر أو ولي الأمر، أو أفتحلك التسجيل وأملاه معاك! ولو تحب تتكلم معايا بحرية اضغط المايك.'
          : routeRef.current === '/register'
            ? 'Tell me your details like "I am a student, my name is Ahmed, phone 01012345678", or tap the mic to talk with me!'
            : 'Ask me about Motafawweq features, pricing, student/teacher/parent/center portals, or tap the mic to speak with me directly!';
        setMessages((prev) => [
          ...prev,
          { id: `asst-${Date.now()}`, role: 'assistant', content: guestFallback, actions: [] },
        ]);
        if (speakLocalReply) speakZeroTokenResult({ text: guestFallback });
        return;
      }

      // LAYER 2 (Authenticated Portal Actions via Laravel fast zero-token parser + planner)
      requestChainRef.current = requestChainRef.current.then(async () => {
        setIsTextBusy(true);
        try {
          const res = await assistantService.sendMessage({
            message: text,
            language: langRef.current,
            currentRoute: routeRef.current,
            history: buildHistoryPayload(),
            speak: false,
            voiceGender: voiceGenderRef.current,
            pendingToken: pendingRef.current?.token || '',
          });
          const data = res?.data;
          if (!data) return;

          if (data.snapshot) {
            setCapabilities((prev) => (prev ? { ...prev, snapshot: data.snapshot } : prev));
          }
          setPendingConfirmation(data.pending_confirmation || null);
          applyUiEffects(data.ui_effects);

          const actions = Array.isArray(data.actions) ? data.actions : [];
          actions.forEach(appendActionEntry);

          if (data.reply) {
            setMessages((prev) => [
              ...prev,
              { id: `asst-${Date.now()}`, role: 'assistant', content: data.reply, actions: [] },
            ]);
          }
          const hasFailure = actions.some((a) => a.ok === false);
          playActionChime(hasFailure ? 'error' : 'ok');
          if (!hasFailure) flashMood('celebrating', 1500);
        } catch (err) {
          playActionChime('error');
          setErrorText(
            err?.message ||
              (isArRef.current ? 'تعذر تنفيذ الأمر حالياً، حاول مرة أخرى.' : 'Could not execute that command right now.')
          );
        } finally {
          setIsTextBusy(false);
        }
      });
    },
    [
      awaitingAudioUnlock,
      unlockPendingAudio,
      voiceChannel,
      flushUserDraft,
      flushModelDraft,
      capabilities,
      currentUser,
      applyUiEffects,
      appendActionEntry,
      flashMood,
      speakZeroTokenResult,
      buildHistoryPayload,
    ]
  );

  useEffect(() => {
    submitTypedCommandRef.current = submitTypedCommand;
  }, [submitTypedCommand]);

  const handleConfirmationDecision = useCallback(
    async (decision) => {
      if (!pendingConfirmation?.token || isTextBusy) return;
      const token = pendingConfirmation.token;
      setPendingConfirmation(null);
      setErrorText('');
      setIsTextBusy(true);

      try {
        const res = await assistantService.resolveConfirmation({
          token,
          decision,
          language: lang,
          speak: false,
          voiceGender,
        });
        const data = res?.data || {};
        applyUiEffects(data.ui_effects);
        if (Array.isArray(data.actions)) {
          data.actions.forEach(appendActionEntry);
        }
        if (data.reply) {
          setMessages((prev) => [
            ...prev,
            { id: `asst-conf-${Date.now()}`, role: 'assistant', content: data.reply, actions: [] },
          ]);
        }
        playActionChime(decision === 'confirm' ? 'ok' : 'listen');

        if (clientRef.current?.isConnected) {
          const updateNote =
            decision === 'confirm'
              ? isAr
                ? `[تأكيد النظام: المستخدم وافق وتم تنفيذ العملية بنجاح — ${data.reply || 'تم'}]`
                : `[System confirmation: User approved and action completed — ${data.reply || 'Done'}]`
              : isAr
                ? '[تأكيد النظام: المستخدم ألغى العملية ولم يتم تنفيذ أي تغيير]'
                : '[System confirmation: User cancelled the action; no changes were made]';
          clientRef.current.sendText(updateNote);
        }
      } catch (err) {
        playActionChime('error');
        setErrorText(err?.message || (isAr ? 'تعذر إتمام التأكيد حالياً.' : 'Could not complete confirmation.'));
      } finally {
        setIsTextBusy(false);
      }
    },
    [pendingConfirmation, isTextBusy, lang, voiceGender, applyUiEffects, appendActionEntry, isAr]
  );

  const handleReset = useCallback(() => {
    setMessages([]);
    userDraftRef.current = '';
    modelDraftRef.current = '';
    setUserDraft('');
    setModelDraft('');
    setPendingConfirmation(null);
    setErrorText('');
    stopLocalAudio();
  }, [stopLocalAudio]);

  const handleBubbleChipClick = useCallback(
    (chip) => {
      if (chip === 'سجّل حساب جديد' || chip === 'Create account') {
        setSpeechBubble(null);
        stopLocalAudio();
        navigate('/register');
        return;
      }
      setSpeechBubble(null);
      setViewMode('open');
      submitTypedCommand(chip, { speakLocalReply: true, fromChip: true });
    },
    [navigate, stopLocalAudio, submitTypedCommand]
  );

  const handleCopyCode = useCallback((code) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode((prev) => (prev === code ? '' : prev)), 1800);
  }, []);

  // Derive unified character mood & real-time lip-sync audio level
  const isAnySpeaking = isRemoteSpeaking || isPlayingLocalAudio;
  const activeAudioLevel = isRemoteSpeaking
    ? remoteOutputLevel
    : isPlayingLocalAudio
      ? localAudioLevel
      : inputLevel;

  const characterMood = useMemo(() => {
    if (activeToolName || voiceChannel === 'connecting' || isTextBusy) return 'thinking';
    if (isAnySpeaking) return 'speaking';
    if (transientMood) return transientMood;
    if (voiceChannel === 'local-mic') return 'listening';
    if (voiceChannel === 'connected') return micMuted ? 'muted' : 'listening';
    if (isRegisterPage) return 'guiding';
    return 'idle';
  }, [activeToolName, voiceChannel, isTextBusy, isAnySpeaking, transientMood, micMuted, isRegisterPage]);

  const activeToolLabel = useMemo(() => {
    if (!activeToolName) return '';
    const entry = TOOL_LABELS[activeToolName];
    if (entry) return isAr ? entry.ar : entry.en;
    return isAr ? 'جاري التنفيذ...' : 'Working on it...';
  }, [activeToolName, isAr]);

  const statusMeta = useMemo(() => {
    if (activeToolName) return { tone: 'is-working', label: activeToolLabel };
    if (voiceChannel === 'connecting') return { tone: 'is-working', label: isAr ? 'بجهّز الصوت...' : 'Starting voice...' };
    if (voiceChannel === 'local-mic') return { tone: 'is-listening', label: isAr ? 'بسمعك — اتكلم...' : 'Listening...' };
    if (voiceChannel === 'connected') {
      if (isRemoteSpeaking) return { tone: 'is-speaking', label: isAr ? 'متفوّق بيتكلم معاك' : 'Motafawweq is speaking' };
      if (micMuted) return { tone: 'is-muted', label: isAr ? 'الصوت متوقف مؤقتاً' : 'Mic paused' };
      return { tone: 'is-listening', label: isAr ? 'بسمعك دلوقتي — اتكلم عادي' : 'Listening — speak freely' };
    }
    if (isPlayingLocalAudio) return { tone: 'is-speaking', label: isAr ? 'متفوّق بيتكلم معاك' : 'Motafawweq is speaking' };
    if (isTextBusy) return { tone: 'is-working', label: isAr ? 'جاري التنفيذ...' : 'Working...' };
    if (isRegisterPage) return { tone: 'is-guiding', label: isAr ? 'مساعدك في ملء التسجيل' : 'Registration helper' };
    return { tone: 'is-idle', label: isAr ? 'مرشدك الذكي في المنصة' : 'Your platform guide' };
  }, [activeToolName, activeToolLabel, voiceChannel, isRemoteSpeaking, micMuted, isPlayingLocalAudio, isTextBusy, isRegisterPage, isAr]);

  const starters = useMemo(() => {
    if (isRegisterPage) {
      const step = registerState?.step || 1;
      if (step === 1) {
        if (registerState?.hasName && registerState?.hasContact) {
          return isAr
            ? ['التالي', 'أنا طالب', 'أنا معلم', 'أنا ولي أمر', 'أنا سنتر تعليمي']
            : ['Continue', 'I am a Student', 'I am a Teacher', 'I am a Parent'];
        }
        return isAr
          ? ['أنا طالب', 'أنا معلم', 'أنا ولي أمر', 'أنا سنتر تعليمي']
          : ['I am a Student', 'I am a Teacher', 'I am a Parent', 'Learning Center'];
      }
      if (step === 2) {
        if ((registerState?.role || 'student') === 'student') {
          return isAr
            ? ['التالي', 'ثالثة ثانوي علمي علوم', 'ثالثة ثانوي علمي رياضة', 'ثانية ثانوي علمي']
            : ['Continue', '3rd Secondary Biology', '3rd Secondary Math', '2nd Secondary'];
        }
        if (registerState?.role === 'teacher') {
          return isAr ? ['التالي', 'مادة الفيزياء', 'مادة الأحياء', 'مادة الكيمياء'] : ['Continue', 'Physics', 'Biology', 'Chemistry'];
        }
        return isAr ? ['التالي', 'رجوع'] : ['Continue', 'Back'];
      }
      return isAr ? ['إيه شروط كلمة المرور؟', 'رجوع'] : ['Password requirements?', 'Back'];
    }

    if (!isAuthenticated) {
      return isAr ? ROLE_STARTERS.guest.ar : ROLE_STARTERS.guest.en;
    }
    const custom = ROLE_STARTERS[currentRole];
    if (custom) return isAr ? custom.ar : custom.en;
    if (Array.isArray(capabilities?.starters) && capabilities.starters.length > 0) {
      return capabilities.starters.slice(0, 4);
    }
    return isAr
      ? ['اشرحلي المنصة', 'قولي ملخص حسابي', 'حول للوضع الداكن']
      : ['Explain Motafawweq', 'Account summary', 'Switch to dark mode'];
  }, [isRegisterPage, registerState, isAuthenticated, currentRole, isAr, capabilities]);

  const hasConversation =
    messages.length > 0 || Boolean(userDraft) || Boolean(modelDraft) || Boolean(activeToolName) || Boolean(pendingConfirmation);
  const firstName = (currentUser?.name || '').trim().split(' ')[0] || '';
  const registerHint = useMemo(() => buildRegisterStepPrompt(registerState, isAr), [registerState, isAr]);
  const rootClass = `mfc-root ${hasMobileBottomNav ? 'has-bottom-nav' : ''}`;

  return (
    <div className={rootClass}>
      {/* ═════════════════════════════════════════════════════════════════════════
          MODE 1: DOCKED ANIMATED CHARACTER + OPTIONAL COMPACT SPEECH BUBBLE
          (Default on Landing, Features, Pricing & Portals — NEVER covers mobile!)
         ═════════════════════════════════════════════════════════════════════════ */}
      {viewMode === 'dock' && (
        <div className="mfc-dock-wrap">
          {speechBubble && (
            <div className="mfc-speech-bubble" role="status" aria-live="polite">
              <div className="mfc-bubble-head">
                <span className="mfc-bubble-name">{isAr ? 'متفوّق' : 'Motafawweq'}</span>
                <div className="mfc-bubble-head-actions">
                  {awaitingAudioUnlock && (
                    <button
                      type="button"
                      className="mfc-bubble-hear-btn"
                      onClick={() => unlockPendingAudio()}
                    >
                      <Volume2 size={13} />
                      <span>{isAr ? 'اسمعني' : 'Hear me'}</span>
                    </button>
                  )}
                  {isPlayingLocalAudio && (
                    <button
                      type="button"
                      className="mfc-mini-icon-btn"
                      onClick={() => stopLocalAudio()}
                      aria-label={isAr ? 'إيقاف الصوت' : 'Stop voice'}
                    >
                      <VolumeX size={13} />
                    </button>
                  )}
                  <button
                    type="button"
                    className="mfc-mini-icon-btn"
                    onClick={() => {
                      stopLocalAudio();
                      setSpeechBubble(null);
                    }}
                    aria-label={isAr ? 'إخفاء الرسالة' : 'Dismiss greeting'}
                  >
                    <X size={13} />
                  </button>
                </div>
              </div>

              <p className="mfc-bubble-text">{speechBubble.text}</p>

              {Array.isArray(speechBubble.chips) && speechBubble.chips.length > 0 && (
                <div className="mfc-bubble-chips">
                  {speechBubble.chips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      className="mfc-bubble-chip"
                      onClick={() => handleBubbleChipClick(chip)}
                    >
                      {chip}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="mfc-bubble-chip is-accent"
                    onClick={() => {
                      setSpeechBubble(null);
                      setViewMode('open');
                      startVoiceSession();
                    }}
                  >
                    <Mic size={12} />
                    <span>{isAr ? 'اتكلم معايا' : 'Talk to me'}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Compact Floating Character Dock Button */}
          <div className={`mfc-dock-pill ${voiceChannel === 'connected' || isAnySpeaking ? 'is-active' : ''}`}>
            <button
              type="button"
              className="mfc-dock-character-btn"
              onClick={() => {
                setSpeechBubble(null);
                setViewMode(isRegisterPage ? 'register' : 'open');
              }}
              aria-label={isAr ? 'افتح رفيق متفوّق الذكي (Alt+M)' : 'Open Motafawweq Guide (Alt+M)'}
              title={isAr ? 'رفيق متفوّق — اضغط للتحدث أو الاستفسار (Alt+M)' : 'Motafawweq Guide (Alt+M)'}
            >
              <span className="mfc-dock-avatar">
                <MotafawweqCharacter
                  mood={characterMood}
                  audioLevel={activeAudioLevel}
                  size="dock"
                  isRtl={isRtl}
                />
              </span>
              <span className="mfc-dock-copy">
                <strong className="mfc-dock-title">{isAr ? 'متفوّق' : 'Motafawweq'}</strong>
                <span className="mfc-dock-sub">
                  {voiceChannel === 'connected'
                    ? statusMeta.label
                    : isAr
                      ? 'اسألني أي حاجة'
                      : 'Ask me anything'}
                </span>
              </span>
            </button>

            <div className="mfc-dock-quick">
              {voiceChannel === 'connected' ? (
                <>
                  <button
                    type="button"
                    className={`mfc-dock-icon ${micMuted ? 'is-muted' : 'is-listening'}`}
                    onClick={handleToggleMic}
                    aria-label={micMuted ? (isAr ? 'تشغيل الصوت' : 'Resume mic') : (isAr ? 'كتم المايك' : 'Mute mic')}
                  >
                    {micMuted ? <MicOff size={15} /> : <Mic size={15} />}
                  </button>
                  <button
                    type="button"
                    className="mfc-dock-icon"
                    onClick={() => stopVoiceChannel()}
                    aria-label={isAr ? 'إيقاف الاستماع' : 'Stop listening'}
                    title={isAr ? 'إيقاف الاستماع' : 'Stop listening'}
                  >
                    <Square size={13} />
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="mfc-dock-icon is-primary"
                  onClick={() => {
                    setSpeechBubble(null);
                    setViewMode(isRegisterPage ? 'register' : 'open');
                    startVoiceSession();
                  }}
                  aria-label={isAr ? 'اتكلم مع متفوّق' : 'Speak with Motafawweq'}
                  title={isAr ? 'اتكلم بصوتك' : 'Speak'}
                >
                  <Mic size={15} />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════════
          MODE 2: DEDICATED NON-BLOCKING REGISTRATION HELPER BAR (Active on /register!)
          Leaves the entire registration form visible & interactive on mobile & desktop.
         ═════════════════════════════════════════════════════════════════════════ */}
      {viewMode === 'register' && (
        <aside
          className="mfc-reg-bar"
          role="region"
          aria-label={isAr ? 'مساعد متفوّق للتسجيل' : 'Motafawweq Registration Helper'}
        >
          <div className="mfc-reg-top">
            <button
              type="button"
              className="mfc-reg-char-trigger"
              onClick={() => {
                if (awaitingAudioUnlock) {
                  unlockPendingAudio();
                } else {
                  setViewMode('open');
                }
              }}
              aria-label={isAr ? 'توسيع مساعد متفوّق' : 'Expand Motafawweq guide'}
            >
              <MotafawweqCharacter
                mood={characterMood}
                audioLevel={activeAudioLevel}
                size="dock"
                isRtl={isRtl}
              />
            </button>

            <div className="mfc-reg-info">
              <div className="mfc-reg-title-row">
                <span className="mfc-reg-name">{isAr ? 'متفوّق بيساعدك تسجّل' : 'Motafawweq Sign-Up Helper'}</span>
                <span className="mfc-reg-step-pill">
                  {isAr ? `الخطوة ${registerState?.step || 1}/3` : `Step ${registerState?.step || 1}/3`}
                </span>
              </div>
              <p className="mfc-reg-hint">
                {userDraft
                  ? userDraft
                  : modelDraft
                    ? modelDraft
                    : activeToolName
                      ? activeToolLabel
                      : registerHint}
              </p>
            </div>

            <div className="mfc-reg-head-btns">
              {awaitingAudioUnlock && (
                <button
                  type="button"
                  className="mfc-bubble-hear-btn"
                  onClick={() => unlockPendingAudio()}
                >
                  <Volume2 size={13} />
                </button>
              )}
              <button
                type="button"
                className="mfc-mini-icon-btn"
                onClick={() => setViewMode('open')}
                aria-label={isAr ? 'توسيع المحادثة' : 'Expand conversation'}
                title={isAr ? 'توسيع' : 'Expand'}
              >
                <ChevronUp size={15} />
              </button>
              <button
                type="button"
                className="mfc-mini-icon-btn"
                onClick={() => setViewMode('dock')}
                aria-label={isAr ? 'تصغير المساعد' : 'Minimize guide'}
                title={isAr ? 'تصغير' : 'Minimize'}
              >
                <ChevronDown size={15} />
              </button>
            </div>
          </div>

          {errorText && (
            <div className="mfc-inline-error" role="alert">
              <span>{errorText}</span>
              <button type="button" className="mfc-mini-icon-btn" onClick={() => setErrorText('')}>
                <X size={12} />
              </button>
            </div>
          )}

          {/* Quick-Fill Chips for the current registration step (0 tokens!) */}
          <div className="mfc-reg-chips">
            {starters.map((chip) => {
              const isContinueChip = chip === 'التالي' || chip === 'Continue';
              return (
                <button
                  key={chip}
                  type="button"
                  className={`mfc-reg-chip ${isContinueChip ? 'is-primary' : ''}`}
                  onClick={() => submitTypedCommand(chip, { speakLocalReply: false, fromChip: true })}
                >
                  {chip}
                </button>
              );
            })}
          </div>

          {/* Compact Voice + Type Bar right inside the Registration Helper */}
          <form
            className="mfc-reg-composer"
            onSubmit={(e) => {
              e.preventDefault();
              submitTypedCommand(inputText, { speakLocalReply: false });
            }}
          >
            <button
              type="button"
              className={`mfc-voice-trigger ${
                voiceChannel === 'connected' || voiceChannel === 'local-mic'
                  ? micMuted
                    ? 'is-muted'
                    : 'is-active'
                  : ''
              }`}
              onClick={handleToggleMic}
              disabled={voiceChannel === 'connecting'}
              aria-label={
                voiceChannel === 'connected'
                  ? micMuted
                    ? isAr
                      ? 'تشغيل المايك'
                      : 'Resume mic'
                    : isAr
                      ? 'كتم المايك'
                      : 'Mute mic'
                  : isAr
                    ? 'املأ بصوتك'
                    : 'Fill by voice'
              }
            >
              {voiceChannel === 'connecting' ? (
                <Loader2 size={15} className="mfc-spin" />
              ) : voiceChannel === 'connected' && micMuted ? (
                <MicOff size={15} />
              ) : (
                <Mic size={15} />
              )}
              <span>
                {voiceChannel === 'connecting'
                  ? isAr
                    ? 'بجهّز...'
                    : 'Starting...'
                  : voiceChannel === 'connected' || voiceChannel === 'local-mic'
                    ? micMuted
                      ? isAr
                        ? 'مكتوم'
                        : 'Muted'
                      : isAr
                        ? 'بسمعك'
                        : 'Listening'
                    : isAr
                      ? 'املأ بصوتك'
                      : 'Speak'}
              </span>
            </button>

            {voiceChannel === 'connected' && (
              <button
                type="button"
                className="mfc-stop-voice-btn"
                onClick={() => stopVoiceChannel()}
                aria-label={isAr ? 'إيقاف الصوت' : 'Stop voice'}
                title={isAr ? 'إيقاف الصوت' : 'Stop voice'}
              >
                <Square size={12} />
              </button>
            )}

            <input
              id="mfc-reg-input"
              name="mfcRegCommand"
              type="text"
              className="mfc-reg-input"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                (registerState?.step || 1) === 1
                  ? isAr
                    ? 'اسمي أحمد ورقمي 010...'
                    : 'Name & phone or email...'
                  : registerState?.step === 2
                    ? isAr
                      ? 'مثلاً: ثالثة ثانوي علمي علوم'
                      : 'e.g. 3rd Secondary Biology'
                    : isAr
                      ? 'اسألني عن كلمة المرور...'
                      : 'Ask about password rules...'
              }
            />

            <button
              type="submit"
              className="mfc-send-btn"
              disabled={!inputText.trim()}
              aria-label={isAr ? 'تطبيق' : 'Apply'}
            >
              <Send size={14} />
            </button>
          </form>
        </aside>
      )}

      {/* ═════════════════════════════════════════════════════════════════════════
          MODE 3: COMPACT EXPANDED COMPANION PANEL
          (Mobile: clean inset half-sheet max 50vh — NEVER full-screen takeover!)
         ═════════════════════════════════════════════════════════════════════════ */}
      {viewMode === 'open' && (
        <section
          className="mfc-panel"
          role="dialog"
          aria-label={isAr ? 'رفيق منصة متفوّق الذكي' : 'Motafawweq Platform Companion'}
        >
          {/* Compact Top Bar — Character + Platform Identity (Zero "Live" or phone-call cues!) */}
          <header className="mfc-header">
            <div className="mfc-header-id">
              <div className="mfc-header-char">
                <MotafawweqCharacter
                  mood={characterMood}
                  audioLevel={activeAudioLevel}
                  size="xs"
                  isRtl={isRtl}
                />
              </div>
              <div className="mfc-header-text">
                <h2 className="mfc-title">{isAr ? 'متفوّق' : 'Motafawweq'}</h2>
                <div className="mfc-status">
                  <span className={`mfc-status-dot ${statusMeta.tone}`} aria-hidden="true" />
                  <span>{statusMeta.label}</span>
                </div>
              </div>
            </div>

            <div className="mfc-header-actions">
              <div className="mfc-voice-switch" role="group" aria-label={isAr ? 'اختيار الصوت' : 'Voice'}>
                {COMPANION_VOICES.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    className={`mfc-voice-opt ${voiceName === v.id ? 'is-active' : ''}`}
                    onClick={() => handleVoiceSwitch(v.id)}
                  >
                    {isAr ? v.labelAr : v.labelEn}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="mfc-icon-btn"
                onClick={handleToggleSpeaker}
                aria-label={speakerMuted ? (isAr ? 'تشغيل الصوت' : 'Unmute speaker') : (isAr ? 'كتم الصوت' : 'Mute speaker')}
                title={speakerMuted ? (isAr ? 'تشغيل الصوت' : 'Unmute') : (isAr ? 'كتم الصوت' : 'Mute')}
              >
                {speakerMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
              </button>

              {hasConversation && (
                <button
                  type="button"
                  className="mfc-icon-btn"
                  onClick={handleReset}
                  aria-label={isAr ? 'محادثة جديدة' : 'Clear chat'}
                  title={isAr ? 'محادثة جديدة' : 'Clear chat'}
                >
                  <RotateCcw size={14} />
                </button>
              )}

              <button
                type="button"
                className="mfc-icon-btn"
                onClick={() => setViewMode(isRegisterPage ? 'register' : 'dock')}
                aria-label={isAr ? 'تصغير' : 'Minimize'}
                title={isAr ? 'تصغير' : 'Minimize'}
              >
                <ChevronDown size={17} />
              </button>
            </div>
          </header>

          {/* Character Companion Stage (Compact & Expressive — Never looks like a phone call!) */}
          <div className={`mfc-stage ${hasConversation ? 'is-compact' : 'is-hero'}`}>
            <button
              type="button"
              className="mfc-stage-char-btn"
              onClick={() => {
                if (isRemoteSpeaking) {
                  clientRef.current?.interruptPlayback();
                } else if (isPlayingLocalAudio) {
                  stopLocalAudio();
                } else {
                  handleToggleMic();
                }
              }}
              disabled={voiceChannel === 'connecting'}
              aria-label={isAr ? 'اضغط للتحدث مع متفوّق' : 'Tap to talk with Motafawweq'}
            >
              <MotafawweqCharacter
                mood={characterMood}
                audioLevel={activeAudioLevel}
                size={hasConversation ? 'dock' : 'stage'}
                isRtl={isRtl}
              />
            </button>

            {!hasConversation ? (
              <div className="mfc-hero-body">
                <h3 className="mfc-hero-heading">
                  {isRegisterPage
                    ? isAr
                      ? 'يلا نسجّل حسابك سوا!'
                      : "Let's fill your account together!"
                    : isAr
                      ? firstName
                        ? `أهلاً يا ${firstName}! معاك متفوّق`
                        : 'أهلاً بيك في منصة متفوّق!'
                      : firstName
                        ? `Hi ${firstName}! Motafawweq is here`
                        : 'Welcome to Motafawweq!'}
                </h3>
                <p className="mfc-hero-sub">
                  {isRegisterPage
                    ? registerHint
                    : isAuthenticated
                      ? isAr
                        ? 'اسألني عن أي حاجة في المنصة أو قولي أنفذلك مهمة فوراً بالصوت أو الكتابة.'
                        : 'Ask me about anything on the platform or tell me what to do by voice or text.'
                      : isAr
                        ? 'حافظ كل تفصيلة في المنصة والباقات — اسألني أو اضغط المايك واتكلم معايا.'
                        : 'I know every feature and plan on Motafawweq—ask below or tap the mic to talk.'}
                </p>

                <div className="mfc-stage-actions">
                  {voiceChannel === 'connected' ? (
                    <>
                      <button
                        type="button"
                        className={`mfc-pill-btn ${micMuted ? 'is-muted' : 'is-listening'}`}
                        onClick={handleToggleMic}
                      >
                        {micMuted ? <MicOff size={14} /> : <Mic size={14} />}
                        <span>{micMuted ? (isAr ? 'المايك مكتوم' : 'Mic muted') : isAr ? 'بسمعك دلوقتي' : 'Listening'}</span>
                      </button>
                      <button
                        type="button"
                        className="mfc-pill-btn"
                        onClick={() => stopVoiceChannel()}
                      >
                        <Square size={12} />
                        <span>{isAr ? 'إيقاف الصوت' : 'Pause voice'}</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="mfc-pill-btn is-primary"
                      onClick={() => startVoiceSession()}
                      disabled={voiceChannel === 'connecting'}
                    >
                      {voiceChannel === 'connecting' ? (
                        <Loader2 size={14} className="mfc-spin" />
                      ) : (
                        <Mic size={14} />
                      )}
                      <span>{isAr ? 'اتكلم معايا بصوتك' : 'Talk with me'}</span>
                    </button>
                  )}
                </div>

                <div className="mfc-chips">
                  {starters.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="mfc-chip"
                      onClick={() => submitTypedCommand(prompt, { speakLocalReply: true, fromChip: true })}
                    >
                      <Sparkles size={11} aria-hidden="true" />
                      <span>{prompt}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mfc-compact-controls">
                <p className="mfc-compact-line">
                  {isRegisterPage ? registerHint : statusMeta.label}
                </p>
                <div className="mfc-stage-actions is-start">
                  {voiceChannel === 'connected' ? (
                    <>
                      <button
                        type="button"
                        className={`mfc-pill-btn ${micMuted ? 'is-muted' : 'is-listening'}`}
                        onClick={handleToggleMic}
                      >
                        {micMuted ? <MicOff size={13} /> : <Mic size={13} />}
                        <span>{micMuted ? (isAr ? 'مكتوم' : 'Muted') : isAr ? 'بسمعك' : 'Listening'}</span>
                      </button>
                      <button
                        type="button"
                        className="mfc-pill-btn"
                        onClick={() => stopVoiceChannel()}
                      >
                        <Square size={11} />
                        <span>{isAr ? 'إيقاف الصوت' : 'Pause'}</span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="mfc-pill-btn is-primary"
                      onClick={() => startVoiceSession()}
                      disabled={voiceChannel === 'connecting'}
                    >
                      {voiceChannel === 'connecting' ? <Loader2 size={13} className="mfc-spin" /> : <Mic size={13} />}
                      <span>{isAr ? 'اتكلم بصوتك' : 'Speak'}</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Conversation & Action Feed */}
          {hasConversation && (
            <div className="mfc-messages" ref={feedRef}>
              {messages.map((item) => {
                if (item.role === 'action' && item.action) {
                  const act = item.action;
                  const title = isAr ? act.title_ar || act.title_en : act.title_en || act.title_ar;
                  const summary = isAr ? act.summary_ar || act.summary_en : act.summary_en || act.summary_ar;
                  const joinCode = act.data?.join_code;

                  return (
                    <div key={item.id} className={`mfc-action-card ${act.ok === false ? 'is-fail' : 'is-ok'}`}>
                      <div className="mfc-action-head">
                        {act.ok === false ? (
                          <XCircle size={15} className="mfc-action-icon" />
                        ) : (
                          <CheckCircle2 size={15} className="mfc-action-icon" />
                        )}
                        <span>{title || (isAr ? 'تم التنفيذ' : 'Done')}</span>
                      </div>
                      {summary && <p className="mfc-action-summary">{summary}</p>}
                      {(joinCode || act.action_url) && (
                        <div className="mfc-action-footer">
                          {joinCode && (
                            <button
                              type="button"
                              className="mfc-action-link"
                              onClick={() => handleCopyCode(joinCode)}
                            >
                              {copiedCode === joinCode ? <Check size={12} /> : <Copy size={12} />}
                              <span className="mfc-code-badge">{joinCode}</span>
                            </button>
                          )}
                          {act.action_url && (
                            <button
                              type="button"
                              className="mfc-action-link"
                              onClick={() => {
                                navigate(act.action_url);
                                if (act.action_url === '/register') setViewMode('register');
                              }}
                            >
                              <span>{isAr ? 'افتح الصفحة' : 'Open page'}</span>
                              <ArrowUpRight size={12} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <div key={item.id} className={`mfc-msg-row ${item.role === 'user' ? 'is-user' : 'is-assistant'}`}>
                    <div className="mfc-bubble">{item.content}</div>
                  </div>
                );
              })}

              {userDraft && (
                <div className="mfc-msg-row is-user">
                  <div className="mfc-bubble is-streaming">{userDraft}</div>
                </div>
              )}

              {activeToolName && (
                <div className="mfc-tool-pill" role="status">
                  <Loader2 size={13} className="mfc-spin" />
                  <span>{activeToolLabel}</span>
                </div>
              )}

              {modelDraft && (
                <div className="mfc-msg-row is-assistant">
                  <div className="mfc-bubble is-streaming">{modelDraft}</div>
                </div>
              )}

              {isTextBusy && !activeToolName && (
                <div className="mfc-tool-pill" role="status">
                  <Loader2 size={13} className="mfc-spin" />
                  <span>{isAr ? 'جاري التنفيذ...' : 'Working...'}</span>
                </div>
              )}

              {pendingConfirmation && (
                <div className="mfc-confirm-card" role="alert">
                  <div className="mfc-confirm-head">
                    <AlertTriangle size={15} />
                    <span>{isAr ? 'تأكيدك قبل التنفيذ' : 'Confirm action'}</span>
                  </div>
                  <p className="mfc-confirm-summary">
                    {isAr
                      ? pendingConfirmation.summary_ar || pendingConfirmation.detail_ar
                      : pendingConfirmation.summary_en || pendingConfirmation.detail_en}
                  </p>
                  <div className="mfc-confirm-actions">
                    <button
                      type="button"
                      className="mfc-confirm-btn is-approve"
                      disabled={isTextBusy}
                      onClick={() => handleConfirmationDecision('confirm')}
                    >
                      <Check size={14} />
                      <span>{isAr ? 'تأكيد' : 'Confirm'}</span>
                    </button>
                    <button
                      type="button"
                      className="mfc-confirm-btn is-cancel"
                      disabled={isTextBusy}
                      onClick={() => handleConfirmationDecision('cancel')}
                    >
                      <X size={14} />
                      <span>{isAr ? 'إلغاء' : 'Cancel'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {errorText && (
            <div className="mfc-error-bar" role="alert">
              <span>{errorText}</span>
              <button
                type="button"
                className="mfc-mini-icon-btn"
                onClick={() => setErrorText('')}
                aria-label={isAr ? 'إخفاء التنبيه' : 'Dismiss'}
              >
                <X size={13} />
              </button>
            </div>
          )}

          {/* Bottom Composer */}
          <form
            className="mfc-composer"
            onSubmit={(e) => {
              e.preventDefault();
              submitTypedCommand(inputText, { speakLocalReply: true });
            }}
          >
            <div className="mfc-input-row">
              <button
                type="button"
                className={`mfc-mic-btn ${
                  voiceChannel === 'connected' || voiceChannel === 'local-mic'
                    ? micMuted
                      ? 'is-muted'
                      : 'is-listening'
                    : ''
                }`}
                onClick={handleToggleMic}
                disabled={voiceChannel === 'connecting'}
                aria-label={isAr ? 'تحدث بصوتك' : 'Speak'}
              >
                {voiceChannel === 'connecting' ? (
                  <Loader2 size={16} className="mfc-spin" />
                ) : voiceChannel === 'connected' && micMuted ? (
                  <MicOff size={16} />
                ) : (
                  <Mic size={16} />
                )}
              </button>

              <input
                ref={inputRef}
                id="mfc-chat-input"
                name="mfcChatCommand"
                type="text"
                className="mfc-input"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={
                  isRegisterPage
                    ? isAr
                      ? 'قولي اسمك ورقمك أو صفك...'
                      : 'Type your name, phone, or grade...'
                    : isAr
                      ? 'اسألني عن المنصة أو اكتب أمرك...'
                      : 'Ask about Motafawweq or type a command...'
                }
                disabled={isTextBusy}
              />

              <button
                type="submit"
                className="mfc-send-btn"
                disabled={!inputText.trim() || isTextBusy}
                aria-label={isAr ? 'إرسال' : 'Send'}
              >
                {isTextBusy ? <Loader2 size={15} className="mfc-spin" /> : <MessageSquare size={15} />}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
