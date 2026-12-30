import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  AudioLines,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  PhoneOff,
  RotateCcw,
  Send,
  Sparkles,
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
import { playActionChime } from '../../hooks/useVoiceEngine';
import './VoiceAssistantWidget.css';

const LIVE_PREFS_KEY = 'motafawweq_live_va_prefs_v1';

const LIVE_VOICES = [
  { id: 'Aoede', gender: 'female', labelAr: 'سلمى', labelEn: 'Salma' },
  { id: 'Puck', gender: 'male', labelAr: 'عمر', labelEn: 'Omar' },
];

const EQ_WEIGHTS = [0.38, 0.72, 1, 0.84, 0.56];

const TOOL_LABELS = {
  navigate_to: { ar: 'فتح الصفحة', en: 'Opening page' },
  toggle_theme: { ar: 'تغيير المظهر', en: 'Switching theme' },
  switch_language: { ar: 'تغيير اللغة', en: 'Switching language' },
  open_search: { ar: 'فتح البحث السريع', en: 'Opening search' },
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

const ROLE_LIVE_STARTERS = {
  teacher: {
    ar: [
      'اعملي مقرر أحياء تالتة ثانوي بـ 5 حصص',
      'اعملي امتحان فيزياء 5 أسئلة اختياري',
      'اعملي مجموعة جديدة يوم السبت الساعة 4',
      'قولي ملخص إحصائياتي دلوقتي',
    ],
    en: [
      'Create a 3rd Secondary Biology course with 5 lessons',
      'Create a 5-question Physics MCQ exam',
      'Create a new study group for Saturday at 4 PM',
      'Give me my live dashboard summary',
    ],
  },
  student: {
    ar: [
      'اشرحلي قانون أوم بسهولة واختبرني فيه',
      'ضيفلي جلسة مذاكرة فيزياء بكرة الساعة 6',
      'اعملي مقرر شخصي للفيزياء',
      'إيه ملخص تقدمي وجدولي الأسبوعي؟',
    ],
    en: [
      'Explain Ohm’s Law simply and quiz me on it',
      'Add a Physics study session tomorrow at 6 PM',
      'Create a personal Physics study course',
      'Show my progress and weekly schedule',
    ],
  },
};

function loadLivePrefs() {
  try {
    const raw = localStorage.getItem(LIVE_PREFS_KEY);
    if (!raw) return { voiceName: 'Aoede' };
    const parsed = JSON.parse(raw);
    const valid = LIVE_VOICES.some((v) => v.id === parsed.voiceName);
    return { voiceName: valid ? parsed.voiceName : 'Aoede' };
  } catch {
    return { voiceName: 'Aoede' };
  }
}

function saveLivePrefs(prefs) {
  try {
    localStorage.setItem(LIVE_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

function mapConnectionError(err, isAr) {
  const code = String(err?.message || '');
  if (code === 'permission_denied') {
    return isAr
      ? 'اسمح بالوصول للميكروفون من شريط المتصفح علشان نبدأ المكالمة الصوتية المباشرة.'
      : 'Please allow microphone access in your browser bar to start Live Voice.';
  }
  if (code === 'no_microphone') {
    return isAr
      ? 'لم يتم العثور على ميكروفون متصل بجهازك. يمكنك الكتابة بالأسفل في أي وقت.'
      : 'No microphone found on your device. You can still type commands below.';
  }
  if (code === 'browser_unsupported') {
    return isAr
      ? 'المتصفح الحالي لا يدعم البث الصوتي المباشر. استخدم Chrome أو Edge، أو اكتب أوامرك بالأسفل.'
      : 'This browser does not support live audio streaming. Try Chrome/Edge or type below.';
  }
  if (code === 'timeout_setup') {
    return isAr
      ? 'استغرق الاتصال بالصوت المباشر وقتاً أطول من المعتاد. اضغط لإعادة المحاولة.'
      : 'Live voice connection timed out. Tap to try again.';
  }
  return isAr
    ? 'تعذر الاتصال بالمساعد الصوتي المباشر حالياً. جرب مرة تانية أو اكتب أمرك بالأسفل.'
    : 'Could not connect to Live Voice right now. Try again or type your command below.';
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

export function VoiceAssistantWidget({ isExamFocusMode = false }) {
  const location = useLocation();
  const { isAuthenticated, currentRole } = useAuth();
  const isPortalRoute = /^\/(student|teacher|center|parent|admin)(\/|$)/.test(location.pathname);
  const shouldRender = isAuthenticated && isPortalRoute && !isExamFocusMode;

  if (!shouldRender) return null;
  return <VoiceAssistantInner key={currentRole || 'user'} />;
}

function VoiceAssistantInner() {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentRole, currentUser, refreshUser, setSearchModalOpen } = useAuth();
  const { lang, setLang } = useLanguage();
  const { setTheme, toggleTheme } = useTheme();
  const { refreshGroups } = useGroups();
  const isAr = lang !== 'en';

  const initialPrefs = useMemo(() => loadLivePrefs(), []);
  const [panelState, setPanelState] = useState('closed'); // 'closed' | 'open' | 'minimized'
  const [voiceName, setVoiceName] = useState(initialPrefs.voiceName);
  const [liveState, setLiveState] = useState('idle'); // 'idle' | 'connecting' | 'connected'
  const [micMuted, setMicMuted] = useState(false);
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const [isModelSpeaking, setIsModelSpeaking] = useState(false);
  const [inputLevel, setInputLevel] = useState(0);
  const [outputLevel, setOutputLevel] = useState(0);
  const [activeToolName, setActiveToolName] = useState('');

  const [capabilities, setCapabilities] = useState(null);
  const [messages, setMessages] = useState([]);
  const [liveUserDraft, setLiveUserDraft] = useState('');
  const [liveModelDraft, setLiveModelDraft] = useState('');
  const [inputText, setInputText] = useState('');
  const [isTextBusy, setIsTextBusy] = useState(false);
  const [pendingConfirmation, setPendingConfirmation] = useState(null);
  const [errorText, setErrorText] = useState('');
  const [copiedCode, setCopiedCode] = useState('');

  const clientRef = useRef(null);
  const sessionRef = useRef(null);
  const feedRef = useRef(null);
  const inputRef = useRef(null);
  const liveUserRef = useRef('');
  const liveModelRef = useRef('');
  const messagesRef = useRef([]);
  const pendingRef = useRef(null);
  const requestChainRef = useRef(Promise.resolve());
  const routeRef = useRef(location.pathname);
  const isArRef = useRef(isAr);
  const langRef = useRef(lang);

  useEffect(() => {
    routeRef.current = location.pathname;
  }, [location.pathname]);

  useEffect(() => {
    isArRef.current = isAr;
    langRef.current = lang;
  }, [isAr, lang]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    pendingRef.current = pendingConfirmation;
  }, [pendingConfirmation]);

  useEffect(() => {
    saveLivePrefs({ voiceName });
  }, [voiceName]);

  // Guaranteed cleanup on unmount, logout, role switch, or entering Exam Focus Mode
  useEffect(() => {
    return () => {
      if (clientRef.current) {
        clientRef.current.disconnect();
        clientRef.current = null;
      }
    };
  }, []);

  // Global keyboard shortcuts: Alt+M toggles panel; Escape minimizes during live call or closes when idle
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.altKey && (e.key === 'm' || e.key === 'M' || e.key === 'ة')) {
        e.preventDefault();
        setPanelState((prev) => (prev === 'open' ? (liveState === 'connected' ? 'minimized' : 'closed') : 'open'));
      } else if (e.key === 'Escape' && panelState === 'open') {
        if (liveState === 'connected' || liveState === 'connecting') {
          setPanelState('minimized');
        } else {
          setPanelState('closed');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [panelState, liveState]);

  // Prefetch role capabilities & snapshot when opened
  useEffect(() => {
    if (panelState === 'closed') return undefined;
    let active = true;
    assistantService
      .getCapabilities(lang)
      .then((res) => {
        if (!active) return;
        setCapabilities(res?.data || null);
      })
      .catch(() => {
        // Non-fatal: fallback starters still work
      });
    return () => {
      active = false;
    };
  }, [panelState, lang, currentRole]);

  // Auto-scroll activity feed smoothly
  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [messages, liveUserDraft, liveModelDraft, activeToolName, isTextBusy, pendingConfirmation]);

  const flushUserDraft = useCallback(() => {
    const text = liveUserRef.current.trim();
    if (!text) return;
    liveUserRef.current = '';
    setLiveUserDraft('');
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
    const text = liveModelRef.current.trim();
    if (!text) return;
    liveModelRef.current = '';
    setLiveModelDraft('');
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
          if (eff.mode === 'dark' || eff.mode === 'light') {
            setTheme(eff.mode);
          } else {
            toggleTheme();
          }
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

  const handleLiveToolCall = useCallback(
    async (fc) => {
      const toolName = String(fc?.name || '').trim();
      const args = fc?.args && typeof fc.args === 'object' ? fc.args : {};
      const ar = isArRef.current;

      flushUserDraft();
      flushModelDraft();
      setActiveToolName(toolName);

      try {
        // ULTRA-FAST 1ms LOCAL UI TOOLS (Zero network round-trip!)
        if (toolName === 'navigate_to') {
          const allowed = sessionRef.current?.routes || capabilities?.routes || [];
          const match = isRouteAllowed(args.path, allowed);
          if (!match) {
            playActionChime('error');
            return {
              ok: false,
              error: 'Unauthorized route for this account role',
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
            summary_ar: `انتقلت إلى صفحة ${match.label_ar || match.path}.`,
            summary_en: `Navigated to ${match.label_en || match.path}.`,
            action_url: match.path,
          });
          return { ok: true, navigated_to: match.path, label: ar ? match.label_ar : match.label_en };
        }

        if (toolName === 'toggle_theme') {
          const mode = args.mode === 'dark' || args.mode === 'light' ? args.mode : 'toggle';
          if (mode === 'dark' || mode === 'light') {
            setTheme(mode);
          } else {
            toggleTheme();
          }
          playActionChime('ok');
          appendActionEntry({
            ok: true,
            tool: 'toggle_theme',
            title_ar: mode === 'dark' ? 'تم تفعيل الوضع الداكن' : mode === 'light' ? 'تم تفعيل الوضع الفاتح' : 'تم تبديل المظهر',
            title_en: mode === 'dark' ? 'Dark Mode Enabled' : mode === 'light' ? 'Light Mode Enabled' : 'Theme Toggled',
            summary_ar: mode === 'dark' ? 'تم التحويل للوضع الداكن.' : mode === 'light' ? 'تم التحويل للوضع الفاتح.' : 'تم تبديل مظهر المنصة.',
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
            title_ar: targetLang === 'ar' ? 'تم التحويل للغة العربية' : 'Switched to English',
            title_en: targetLang === 'ar' ? 'Switched to Arabic' : 'Switched to English',
            summary_ar: targetLang === 'ar' ? 'واجهة المنصة الآن باللغة العربية.' : 'Platform switched to English.',
            summary_en: targetLang === 'ar' ? 'Interface switched to Arabic.' : 'Interface switched to English.',
          });
          return { ok: true, lang: targetLang };
        }

        if (toolName === 'open_search') {
          setSearchModalOpen?.(true);
          playActionChime('ok');
          appendActionEntry({
            ok: true,
            tool: 'open_search',
            title_ar: 'تم فتح البحث السريع',
            title_en: 'Quick Search Opened',
            summary_ar: 'فتحت لك نافذة البحث السريع.',
            summary_en: 'Opened quick search modal.',
          });
          return { ok: true };
        }

        // BACKEND AUTHORIZED PLATFORM TOOL EXECUTION
        const res = await assistantService.executeTool({ tool: toolName, arguments: args });
        const data = res?.data || {};

        if (data.requires_confirmation && data.pending_confirmation) {
          setPendingConfirmation(data.pending_confirmation);
          playActionChime('listen');
          return {
            ok: true,
            requires_confirmation: true,
            message: ar ? data.summary_ar : data.summary_en,
            instruction:
              'A confirmation card is now visible on the user screen. Politely ask the user to tap Confirm or Cancel.',
          };
        }

        applyUiEffects(data.ui_effects);
        appendActionEntry(data);
        playActionChime(data.ok === false ? 'error' : 'ok');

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
    ]
  );

  const disconnectLive = useCallback(
    ({ silent = false } = {}) => {
      flushUserDraft();
      flushModelDraft();
      if (clientRef.current) {
        clientRef.current.disconnect();
        clientRef.current = null;
      }
      setLiveState('idle');
      setIsModelSpeaking(false);
      setInputLevel(0);
      setOutputLevel(0);
      setActiveToolName('');
      if (!silent) {
        setMicMuted(false);
      }
    },
    [flushUserDraft, flushModelDraft]
  );

  const startLiveSession = useCallback(
    async ({ overrideVoiceName } = {}) => {
      if (liveState === 'connecting') return false;
      const chosenVoice = overrideVoiceName || voiceName;

      setErrorText('');
      disconnectLive({ silent: true });
      setLiveState('connecting');

      const createClient = () =>
        new GeminiLiveClient({
          onStateChange: (state) => {
            if (state === 'connected') {
              setLiveState('connected');
            } else if (state === 'disconnected') {
              flushUserDraft();
              flushModelDraft();
              setLiveState('idle');
              setIsModelSpeaking(false);
              setInputLevel(0);
              setOutputLevel(0);
              setActiveToolName('');
            }
          },
          onInputLevel: (lvl) => setInputLevel(lvl),
          onOutputLevel: (lvl) => setOutputLevel(lvl),
          onSpeakingChange: (speaking) => setIsModelSpeaking(speaking),
          onInputTranscript: (chunk) => {
            if (!chunk) return;
            if (liveModelRef.current.trim()) {
              flushModelDraft();
            }
            liveUserRef.current += chunk;
            setLiveUserDraft(liveUserRef.current);
          },
          onOutputTranscript: (chunk) => {
            if (!chunk) return;
            if (liveUserRef.current.trim()) {
              flushUserDraft();
            }
            liveModelRef.current += chunk;
            setLiveModelDraft(liveModelRef.current);
          },
          onTurnComplete: () => {
            flushUserDraft();
            flushModelDraft();
          },
          onInterrupted: () => {
            flushModelDraft();
          },
          onToolCall: handleLiveToolCall,
        });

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
        const res = await assistantService.createLiveSession({
          language: langRef.current,
          currentRoute: routeRef.current,
        });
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

          // Ephemeral tokens are single-use: mint a fresh token before retrying with fallback_model
          const retryRes = await assistantService.createLiveSession({
            language: langRef.current,
            currentRoute: routeRef.current,
          });
          const retrySession = retryRes?.data;
          if (!retrySession?.token || !retrySession?.ws_url) {
            throw primaryErr;
          }
          sessionRef.current = retrySession;
          await attemptConnect(retrySession, retrySession.fallback_model || session.fallback_model);
        }

        playActionChime('listen');
        return true;
      } catch (err) {
        disconnectLive({ silent: true });
        setErrorText(mapConnectionError(err, isArRef.current));
        return false;
      }
    },
    [
      liveState,
      voiceName,
      disconnectLive,
      flushUserDraft,
      flushModelDraft,
      handleLiveToolCall,
      micMuted,
      speakerMuted,
    ]
  );

  const handleVoiceSwitch = useCallback(
    (nextVoice) => {
      if (nextVoice === voiceName) return;
      setVoiceName(nextVoice);
      if (liveState === 'connected') {
        startLiveSession({ overrideVoiceName: nextVoice });
      }
    },
    [voiceName, liveState, startLiveSession]
  );

  const handleToggleMic = useCallback(() => {
    setMicMuted((prev) => {
      const next = !prev;
      clientRef.current?.setMicMuted(next);
      return next;
    });
  }, []);

  const handleToggleSpeaker = useCallback(() => {
    setSpeakerMuted((prev) => {
      const next = !prev;
      clientRef.current?.setSpeakerMuted(next);
      return next;
    });
  }, []);

  const handleOrbClick = useCallback(() => {
    setErrorText('');
    if (liveState === 'connecting') return;
    if (liveState === 'connected') {
      if (isModelSpeaking) {
        clientRef.current?.interruptPlayback();
      } else {
        handleToggleMic();
      }
      return;
    }
    startLiveSession();
  }, [liveState, isModelSpeaking, handleToggleMic, startLiveSession]);

  const buildHistoryPayload = useCallback(() => {
    return messagesRef.current
      .filter((m) => (m.role === 'user' || m.role === 'assistant') && m.content)
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));
  }, []);

  const submitTypedCommand = useCallback(
    (rawText) => {
      const text = String(rawText || '').trim();
      if (!text) return;

      setErrorText('');
      setInputText('');

      // 1. If Gemini Live WebSocket is active, inject text straight into the live real-time session!
      if (liveState === 'connected' && clientRef.current?.isConnected) {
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

      // 2. Offline-mic instant text execution (Layer 1: <5ms local router, Layer 2: Laravel fast engine)
      setMessages((prev) => [
        ...prev,
        {
          id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'user',
          content: text,
          viaVoice: false,
        },
      ]);

      const instant = matchInstantCommand({
        text,
        role: currentRole,
        lang,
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
        }
        playActionChime('ok');
        return;
      }

      requestChainRef.current = requestChainRef.current.then(async () => {
        setIsTextBusy(true);
        try {
          const res = await assistantService.sendMessage({
            message: text,
            language: lang,
            currentRoute: routeRef.current,
            history: buildHistoryPayload(),
            speak: false,
            voiceGender: voiceName === 'Puck' ? 'male' : 'female',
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
              {
                id: `asst-${Date.now()}`,
                role: 'assistant',
                content: data.reply,
                actions: [],
              },
            ]);
          }
          const hasFailure = actions.some((a) => a.ok === false);
          playActionChime(hasFailure ? 'error' : 'ok');
        } catch (err) {
          playActionChime('error');
          setErrorText(
            err?.message ||
              (isAr ? 'تعذر تنفيذ الأمر حالياً، حاول مرة أخرى.' : 'Could not execute that command right now.')
          );
        } finally {
          setIsTextBusy(false);
        }
      });
    },
    [
      liveState,
      flushUserDraft,
      flushModelDraft,
      currentRole,
      lang,
      capabilities,
      currentUser,
      applyUiEffects,
      appendActionEntry,
      buildHistoryPayload,
      voiceName,
      isAr,
    ]
  );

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
          voiceGender: voiceName === 'Puck' ? 'male' : 'female',
        });
        const data = res?.data || {};
        applyUiEffects(data.ui_effects);
        if (Array.isArray(data.actions)) {
          data.actions.forEach(appendActionEntry);
        }
        if (data.reply) {
          setMessages((prev) => [
            ...prev,
            {
              id: `asst-conf-${Date.now()}`,
              role: 'assistant',
              content: data.reply,
              actions: [],
            },
          ]);
        }
        playActionChime(decision === 'confirm' ? 'ok' : 'listen');

        // Keep live voice session informed of the user's explicit confirmation decision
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
        setErrorText(
          err?.message || (isAr ? 'تعذر إتمام التأكيد حالياً.' : 'Could not complete confirmation.')
        );
      } finally {
        setIsTextBusy(false);
      }
    },
    [pendingConfirmation, isTextBusy, lang, voiceName, applyUiEffects, appendActionEntry, isAr]
  );

  const handleReset = useCallback(() => {
    setMessages([]);
    liveUserRef.current = '';
    liveModelRef.current = '';
    setLiveUserDraft('');
    setLiveModelDraft('');
    setPendingConfirmation(null);
    setErrorText('');
  }, []);

  const handleClosePanel = useCallback(() => {
    disconnectLive();
    setPanelState('closed');
  }, [disconnectLive]);

  const handleCopyCode = useCallback((code) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode((prev) => (prev === code ? '' : prev)), 1800);
  }, []);

  const starters = useMemo(() => {
    const custom = ROLE_LIVE_STARTERS[currentRole];
    if (custom) return isAr ? custom.ar : custom.en;
    if (Array.isArray(capabilities?.starters) && capabilities.starters.length > 0) {
      return capabilities.starters.slice(0, 4);
    }
    return isAr
      ? ['قولي ملخص حسابي دلوقتي', 'حول للوضع الداكن', 'افتح الإشعارات']
      : ['Give me my account summary', 'Switch to dark mode', 'Open notifications'];
  }, [currentRole, isAr, capabilities]);

  const activeToolLabel = useMemo(() => {
    if (!activeToolName) return '';
    const entry = TOOL_LABELS[activeToolName];
    if (entry) return isAr ? entry.ar : entry.en;
    return isAr ? 'جاري تنفيذ الأمر...' : 'Executing action...';
  }, [activeToolName, isAr]);

  const statusMeta = useMemo(() => {
    if (activeToolName) {
      return { tone: 'is-tool', label: activeToolLabel };
    }
    if (liveState === 'connecting') {
      return { tone: 'is-connecting', label: isAr ? 'جاري فتح الاتصال المباشر...' : 'Connecting Live...' };
    }
    if (liveState === 'connected') {
      if (isModelSpeaking) {
        return { tone: 'is-speaking', label: isAr ? 'يتحدث الآن — قاطعه في أي لحظة' : 'Speaking — interrupt anytime' };
      }
      if (micMuted) {
        return { tone: 'is-muted', label: isAr ? 'متصل (الميكروفون مكتوم)' : 'Live (Mic muted)' };
      }
      return { tone: 'is-listening', label: isAr ? 'متصل مباشر — اتكلم عادي' : 'Live — speak naturally' };
    }
    if (isTextBusy) {
      return { tone: 'is-tool', label: isAr ? 'جاري التنفيذ...' : 'Executing...' };
    }
    return { tone: 'is-idle', label: isAr ? 'مساعد صوتي فوري بالذكاء الاصطناعي' : 'Real-time voice & action AI' };
  }, [activeToolName, activeToolLabel, liveState, isModelSpeaking, micMuted, isTextBusy, isAr]);

  const activeAudioLevel = isModelSpeaking ? outputLevel : inputLevel;
  const hasConversation =
    messages.length > 0 || Boolean(liveUserDraft) || Boolean(liveModelDraft) || Boolean(activeToolName) || Boolean(pendingConfirmation);
  const isCompactStage = liveState === 'connected' || hasConversation;
  const firstName = (currentUser?.name || '').trim().split(' ')[0] || '';

  return (
    <>
      {/* 1. Floating Launcher Pill (Closed) */}
      {panelState === 'closed' && (
        <button
          type="button"
          className="va-launcher"
          onClick={() => setPanelState('open')}
          aria-label={isAr ? 'فتح متفوّق Live (Alt+M)' : 'Open Motafawweq Live (Alt+M)'}
          title={isAr ? 'متفوّق Live — مساعدك الصوتي المباشر (Alt+M)' : 'Motafawweq Live Voice Assistant (Alt+M)'}
        >
          <span className="va-launcher-icon" aria-hidden="true">
            <AudioLines size={17} />
          </span>
          <span className="va-launcher-label">{isAr ? 'متفوّق Live' : 'Motafawweq Live'}</span>
          <span className="va-launcher-dot" aria-hidden="true" />
        </button>
      )}

      {/* 2. Floating Mini-Dock Bar (Live Session Active & Minimized) */}
      {panelState === 'minimized' && (
        <div
          className="va-minidock"
          role="region"
          aria-label={isAr ? 'شريط متفوّق Live المصغر' : 'Motafawweq Live Mini-Dock'}
        >
          <button
            type="button"
            className="va-minidock-main"
            onClick={() => setPanelState('open')}
            title={isAr ? 'توسيع المساعد' : 'Expand assistant'}
          >
            <span
              className={`va-minidock-indicator ${statusMeta.tone}`}
              style={
                liveState === 'connected' && !activeToolName
                  ? { transform: `scale(${1 + activeAudioLevel * 0.22})` }
                  : undefined
              }
              aria-hidden="true"
            >
              {activeToolName || liveState === 'connecting' ? (
                <Loader2 size={14} className="va-spin" />
              ) : (
                <AudioLines size={14} />
              )}
            </span>
            <span className="va-minidock-text">
              <strong>{isAr ? 'متفوّق Live' : 'Live'}</strong>
              <span>{statusMeta.label}</span>
            </span>
          </button>

          <div className="va-minidock-actions">
            {liveState === 'connected' && (
              <button
                type="button"
                className={`va-mini-btn ${micMuted ? 'is-muted' : ''}`}
                onClick={handleToggleMic}
                aria-label={micMuted ? (isAr ? 'تشغيل الميكروفون' : 'Unmute mic') : (isAr ? 'كتم الميكروفون' : 'Mute mic')}
                title={micMuted ? (isAr ? 'تشغيل المايك' : 'Unmute') : (isAr ? 'كتم المايك' : 'Mute')}
              >
                {micMuted ? <MicOff size={15} /> : <Mic size={15} />}
              </button>
            )}
            <button
              type="button"
              className="va-mini-btn"
              onClick={() => setPanelState('open')}
              aria-label={isAr ? 'توسيع النافذة' : 'Expand'}
              title={isAr ? 'توسيع النافذة' : 'Expand'}
            >
              <Maximize2 size={14} />
            </button>
            <button
              type="button"
              className="va-mini-btn is-danger"
              onClick={handleClosePanel}
              aria-label={isAr ? 'إنهاء المكالمة' : 'End live session'}
              title={isAr ? 'إنهاء المكالمة' : 'End call'}
            >
              <PhoneOff size={14} />
            </button>
          </div>
        </div>
      )}

      {/* 3. Full Gemini Live Floating Sheet */}
      {panelState === 'open' && (
        <section
          className="va-panel"
          role="dialog"
          aria-label={isAr ? 'مساعد متفوّق Live الصوتي' : 'Motafawweq Live Voice Assistant'}
        >
          {/* Compact Top Header */}
          <header className="va-header">
            <div className="va-header-top">
              <div className="va-identity">
                <div className={`va-avatar ${liveState === 'connected' ? 'is-live' : ''}`} aria-hidden="true">
                  <AudioLines size={19} />
                </div>
                <div className="va-title-wrap">
                  <div className="va-title-row">
                    <h2 className="va-title">{isAr ? 'متفوّق Live' : 'Motafawweq Live'}</h2>
                    {liveState === 'connected' && (
                      <span className="va-live-badge">{isAr ? 'مباشر' : 'LIVE'}</span>
                    )}
                  </div>
                  <div className="va-status-line">
                    <span className={`va-status-dot ${statusMeta.tone}`} aria-hidden="true" />
                    <span>{statusMeta.label}</span>
                  </div>
                </div>
              </div>

              <div className="va-header-actions">
                <div className="va-voice-pills" role="group" aria-label={isAr ? 'اختيار الصوت' : 'Voice'}>
                  {LIVE_VOICES.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      className={`va-voice-pill ${voiceName === v.id ? 'is-active' : ''}`}
                      onClick={() => handleVoiceSwitch(v.id)}
                    >
                      {isAr ? v.labelAr : v.labelEn}
                    </button>
                  ))}
                </div>

                {(liveState === 'connected' || liveState === 'connecting') && (
                  <button
                    type="button"
                    className="va-icon-btn"
                    onClick={() => setPanelState('minimized')}
                    aria-label={isAr ? 'تصغير الشريط مع استمرار المكالمة' : 'Minimize and keep call active'}
                    title={isAr ? 'تصغير مع استمرار المكالمة' : 'Minimize (keep call active)'}
                  >
                    <Minimize2 size={15} />
                  </button>
                )}

                {hasConversation && (
                  <button
                    type="button"
                    className="va-icon-btn"
                    onClick={handleReset}
                    aria-label={isAr ? 'مسح السجل' : 'Clear transcript'}
                    title={isAr ? 'مسح السجل' : 'Clear transcript'}
                  >
                    <RotateCcw size={15} />
                  </button>
                )}

                <button
                  type="button"
                  className="va-icon-btn"
                  onClick={handleClosePanel}
                  aria-label={isAr ? 'إغلاق المساعد' : 'Close'}
                  title={isAr ? 'إغلاق' : 'Close'}
                >
                  <X size={17} />
                </button>
              </div>
            </div>
          </header>

          {/* Acoustic Live Stage (Hero when idle, sleek live dock header once active) */}
          <div className={`va-stage ${isCompactStage ? 'is-compact' : 'is-hero'}`}>
            <div className="va-stage-orb-row">
              <div className="va-orb-wrap">
                <div
                  className={`va-orb-halo ${statusMeta.tone}`}
                  style={{
                    transform: `scale(${1 + activeAudioLevel * 0.32})`,
                    opacity: liveState === 'connected' ? 0.55 + activeAudioLevel * 0.45 : 0.35,
                  }}
                  aria-hidden="true"
                />
                <div
                  className={`va-orb-ring ${liveState === 'connecting' || activeToolName ? 'is-spinning' : ''}`}
                  style={
                    liveState === 'connected' && !activeToolName
                      ? { transform: `scale(${1 + activeAudioLevel * 0.16})` }
                      : undefined
                  }
                  aria-hidden="true"
                />
                <button
                  type="button"
                  className={`va-orb-btn ${statusMeta.tone}`}
                  onClick={handleOrbClick}
                  disabled={liveState === 'connecting'}
                  aria-label={
                    liveState === 'connected'
                      ? isModelSpeaking
                        ? isAr
                          ? 'مقاطعة الصوت'
                          : 'Interrupt speech'
                        : micMuted
                          ? isAr
                            ? 'تشغيل الميكروفون'
                            : 'Unmute mic'
                          : isAr
                            ? 'كتم الميكروفون'
                            : 'Mute mic'
                      : isAr
                        ? 'بدء المحادثة الصوتية المباشرة'
                        : 'Start Live Voice'
                  }
                >
                  {liveState === 'connecting' || activeToolName ? (
                    <Loader2 size={isCompactStage ? 22 : 30} className="va-spin" />
                  ) : liveState === 'connected' ? (
                    micMuted && !isModelSpeaking ? (
                      <MicOff size={isCompactStage ? 22 : 28} />
                    ) : (
                      <span className="va-eq-bars" aria-hidden="true">
                        {EQ_WEIGHTS.map((w, idx) => {
                          const maxH = isCompactStage ? 20 : 30;
                          const minH = isCompactStage ? 5 : 7;
                          const h = Math.round(minH + activeAudioLevel * maxH * w);
                          return (
                            <span
                              key={idx}
                              className={`va-eq-bar ${isModelSpeaking ? 'is-speaking' : ''}`}
                              style={{ height: `${Math.min(maxH + 4, h)}px` }}
                            />
                          );
                        })}
                      </span>
                    )
                  ) : (
                    <Mic size={isCompactStage ? 22 : 32} />
                  )}
                </button>
              </div>

              {isCompactStage && (
                <div className="va-compact-meta">
                  <p className="va-compact-title">
                    {liveState === 'connected'
                      ? isModelSpeaking
                        ? isAr
                          ? 'المساعد يتحدث الآن'
                          : 'Assistant speaking'
                        : micMuted
                          ? isAr
                            ? 'الميكروفون مكتوم'
                            : 'Microphone muted'
                          : isAr
                            ? 'الميكروفون مفتوح — اتكلم فوراً'
                            : 'Mic open — speak freely'
                      : liveState === 'connecting'
                        ? isAr
                          ? 'جاري تجهيز الاتصال...'
                          : 'Preparing connection...'
                        : isAr
                          ? 'اضغط المايك للمكالمة الصوتية المباشرة'
                          : 'Tap mic for Live Voice'}
                  </p>
                  <div className="va-live-controls">
                    {liveState === 'connected' ? (
                      <>
                        <button
                          type="button"
                          className={`va-ctrl-btn ${micMuted ? 'is-off' : 'is-on'}`}
                          onClick={handleToggleMic}
                        >
                          {micMuted ? <MicOff size={14} /> : <Mic size={14} />}
                          <span>{micMuted ? (isAr ? 'مكتوم' : 'Muted') : isAr ? 'المايك' : 'Mic'}</span>
                        </button>
                        <button
                          type="button"
                          className={`va-ctrl-btn ${speakerMuted ? 'is-off' : ''}`}
                          onClick={handleToggleSpeaker}
                        >
                          {speakerMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                          <span>{speakerMuted ? (isAr ? 'صامت' : 'Muted') : isAr ? 'الصوت' : 'Audio'}</span>
                        </button>
                        <button
                          type="button"
                          className="va-ctrl-btn is-danger"
                          onClick={() => disconnectLive()}
                        >
                          <PhoneOff size={14} />
                          <span>{isAr ? 'إنهاء' : 'End'}</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="va-ctrl-btn is-primary"
                        onClick={() => startLiveSession()}
                        disabled={liveState === 'connecting'}
                      >
                        <AudioLines size={14} />
                        <span>{isAr ? 'بدء الصوت المباشر' : 'Start Live Voice'}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {!isCompactStage && (
              <div className="va-hero-copy">
                <h3 className="va-hero-heading">
                  {isAr
                    ? firstName
                      ? `أهلاً يا ${firstName} — اضغط واتكلم فوراً`
                      : 'اضغط المايك واتكلم فوراً'
                    : firstName
                      ? `Hi ${firstName} — tap and speak live`
                      : 'Tap the mic and speak live'}
                </h3>
                <p className="va-hero-sub">
                  {isAr
                    ? 'محادثة صوتية فورية بالعامية المصرية: أنشئ مقررات بحصصها، امتحانات بأسئلتها، تنقل في المنصة، أو اسأل في المنهج.'
                    : 'Real-time voice AI: create courses with lessons, full exams, navigate instantly, or get live tutoring.'}
                </p>
                <div className="va-chips">
                  {starters.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="va-chip"
                      onClick={() => submitTypedCommand(prompt)}
                    >
                      <Sparkles size={12} aria-hidden="true" />
                      <span>{prompt}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Live Transcript & Action Feed */}
          {hasConversation && (
            <div className="va-messages" ref={feedRef}>
              {messages.map((item) => {
                if (item.role === 'action' && item.action) {
                  const act = item.action;
                  const title = isAr ? act.title_ar || act.title_en : act.title_en || act.title_ar;
                  const summary = isAr ? act.summary_ar || act.summary_en : act.summary_en || act.summary_ar;
                  const joinCode = act.data?.join_code;

                  return (
                    <div
                      key={item.id}
                      className={`va-action-card ${act.ok === false ? 'is-fail' : 'is-ok'}`}
                    >
                      <div className="va-action-head">
                        {act.ok === false ? (
                          <XCircle size={16} className="va-action-icon" />
                        ) : (
                          <CheckCircle2 size={16} className="va-action-icon" />
                        )}
                        <span>{title || (isAr ? 'تم تنفيذ الإجراء' : 'Action completed')}</span>
                      </div>
                      {summary && <p className="va-action-summary">{summary}</p>}
                      {(joinCode || act.action_url) && (
                        <div className="va-action-footer">
                          {joinCode && (
                            <button
                              type="button"
                              className="va-action-link"
                              onClick={() => handleCopyCode(joinCode)}
                            >
                              {copiedCode === joinCode ? <Check size={13} /> : <Copy size={13} />}
                              <span className="va-code-badge">{joinCode}</span>
                            </button>
                          )}
                          {act.action_url && (
                            <button
                              type="button"
                              className="va-action-link"
                              onClick={() => navigate(act.action_url)}
                            >
                              <span>{isAr ? 'عرض الصفحة' : 'Open page'}</span>
                              <ArrowUpRight size={13} />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <div
                    key={item.id}
                    className={`va-msg-row ${item.role === 'user' ? 'is-user' : 'is-assistant'}`}
                  >
                    <div className="va-bubble">{item.content}</div>
                  </div>
                );
              })}

              {/* Streaming Live User Voice Draft */}
              {liveUserDraft && (
                <div className="va-msg-row is-user">
                  <div className="va-bubble is-streaming">{liveUserDraft}</div>
                </div>
              )}

              {/* Active Tool Execution Pill */}
              {activeToolName && (
                <div className="va-tool-pill" role="status">
                  <Loader2 size={14} className="va-spin" />
                  <span>{activeToolLabel}</span>
                </div>
              )}

              {/* Streaming Live Gemini Voice Draft */}
              {liveModelDraft && (
                <div className="va-msg-row is-assistant">
                  <div className="va-bubble is-streaming">{liveModelDraft}</div>
                </div>
              )}

              {/* Busy Spinner for Offline-Mic Text Execution */}
              {isTextBusy && !activeToolName && (
                <div className="va-tool-pill" role="status">
                  <Loader2 size={14} className="va-spin" />
                  <span>{isAr ? 'جاري التنفيذ...' : 'Executing...'}</span>
                </div>
              )}

              {/* Server-Enforced Confirmation Card for Destructive / Financial Actions */}
              {pendingConfirmation && (
                <div className="va-confirm-card" role="alert">
                  <div className="va-confirm-head">
                    <AlertTriangle size={16} />
                    <span>{isAr ? 'مطلوب تأكيدك قبل التنفيذ' : 'Confirmation required'}</span>
                  </div>
                  <p className="va-confirm-summary">
                    {isAr
                      ? pendingConfirmation.summary_ar || pendingConfirmation.detail_ar
                      : pendingConfirmation.summary_en || pendingConfirmation.detail_en}
                  </p>
                  <div className="va-confirm-actions">
                    <button
                      type="button"
                      className="va-confirm-btn is-approve"
                      disabled={isTextBusy}
                      onClick={() => handleConfirmationDecision('confirm')}
                    >
                      <Check size={15} />
                      <span>{isAr ? 'تأكيد التنفيذ' : 'Confirm'}</span>
                    </button>
                    <button
                      type="button"
                      className="va-confirm-btn is-cancel"
                      disabled={isTextBusy}
                      onClick={() => handleConfirmationDecision('cancel')}
                    >
                      <X size={15} />
                      <span>{isAr ? 'إلغاء' : 'Cancel'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Error Banner */}
          {errorText && (
            <div className="va-error-bar" role="alert">
              <span>{errorText}</span>
              <button
                type="button"
                className="va-icon-btn"
                onClick={() => setErrorText('')}
                aria-label={isAr ? 'إخفاء التنبيه' : 'Dismiss'}
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* Bottom Composer (Works both during Live WebSocket call and standalone) */}
          <form
            className="va-composer"
            onSubmit={(e) => {
              e.preventDefault();
              submitTypedCommand(inputText);
            }}
          >
            <div className="va-input-row">
              <button
                type="button"
                className={`va-mic-btn ${
                  liveState === 'connected' ? (micMuted ? 'is-muted' : 'is-live') : ''
                }`}
                onClick={() => {
                  if (liveState === 'connected') {
                    handleToggleMic();
                  } else if (liveState !== 'connecting') {
                    startLiveSession();
                  }
                }}
                disabled={liveState === 'connecting'}
                aria-label={
                  liveState === 'connected'
                    ? micMuted
                      ? isAr
                        ? 'تشغيل الميكروفون'
                        : 'Unmute mic'
                      : isAr
                        ? 'كتم الميكروفون'
                        : 'Mute mic'
                    : isAr
                      ? 'بدء المحادثة الصوتية المباشرة'
                      : 'Start Live Voice'
                }
                title={
                  liveState === 'connected'
                    ? micMuted
                      ? isAr
                        ? 'تشغيل المايك'
                        : 'Unmute mic'
                      : isAr
                        ? 'كتم المايك'
                        : 'Mute mic'
                    : isAr
                      ? 'تشغيل الصوت المباشر'
                      : 'Start Live Voice'
                }
              >
                {liveState === 'connecting' ? (
                  <Loader2 size={17} className="va-spin" />
                ) : liveState === 'connected' && micMuted ? (
                  <MicOff size={17} />
                ) : (
                  <Mic size={17} />
                )}
              </button>

              <input
                ref={inputRef}
                type="text"
                className="va-input"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={
                  liveState === 'connected'
                    ? isAr
                      ? 'اكتب رسالة أو أمر أثناء المكالمة...'
                      : 'Type a message during the live call...'
                    : isAr
                      ? 'اكتب أمرك أو اضغط المايك للصوت المباشر...'
                      : 'Type a command or tap mic for Live Voice...'
                }
                disabled={isTextBusy}
              />

              <button
                type="submit"
                className="va-send-btn"
                disabled={!inputText.trim() || isTextBusy}
                aria-label={isAr ? 'إرسال' : 'Send'}
              >
                <Send size={16} />
              </button>
            </div>
          </form>
        </section>
      )}
    </>
  );
}
