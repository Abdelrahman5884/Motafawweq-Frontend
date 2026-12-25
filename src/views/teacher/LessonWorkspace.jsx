import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useSetBreadcrumbs } from '../../context/BreadcrumbContext';
import { teacherApi } from '../../services/teacherApi';
import { MAX_STORAGE_FILE_SIZE_BYTES } from '../../services/storageService';
import {
  Share2,
  Clock,
  BookOpen,
  Calendar,
  X,
  Plus,
  Loader2,
  Headphones,
  Edit3,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  Lock,
  Sparkles,
  PanelLeftClose,
  PanelLeftOpen,
  Layers,
  ChevronLeft,
  ChevronRight,
  Users,
  FileText,
  Image as ImageIcon,
} from 'lucide-react';
import { TeacherSubscriptionGate } from '../../components/teacher/TeacherSubscriptionGate';
import { hasTeacherFeatureAccess } from '../../constants/teacherPlanFeatures';
import { AiCreditMeterCard } from '../../components/billing/AiCreditMeterCard';
import {
  WorkspaceSidebar,
  WorkspaceMediaTab,
  WorkspaceTranscriptTab,
  WorkspaceMindMapTab,
  EditLessonModal,
  DeleteLessonModal,
  mapLesson,
  extractMediaDurationSeconds,
  lessonHasMedia,
  lessonHasAttachments,
  lessonHasAiSource,
  countConceptNodes,
} from '../../features/teacher/workspace';
import '../../features/teacher/workspace/LessonWorkspace.css';

export const LessonWorkspace = () => {
  const [searchParams] = useSearchParams();
  const requestedLessonId = searchParams.get('lesson') || '';
  const requestedCourseId = searchParams.get('courseId') || '';
  const requestedTab = searchParams.get('tab') || '';
  const { navigate, teacherPlanTier, aiCredits, syncUserProfile } = useAuth();
  const { lang, isRtl } = useLanguage();
  const isAr = lang === 'ar';
  const [liveCredits, setLiveCredits] = useState(aiCredits || null);
  const [creditsLoading, setCreditsLoading] = useState(true);
  const effectiveCredits = liveCredits || aiCredits || null;
  const isCreditsExhausted =
    creditsLoading ||
    !effectiveCredits ||
    Boolean(effectiveCredits.isExhausted) ||
    Number(effectiveCredits.remainingCredits ?? 0) <= 0;
  const canUseLessonAi = hasTeacherFeatureAccess(
    effectiveCredits?.planTier || teacherPlanTier,
    'ai_transcript',
    effectiveCredits?.remainingCredits ?? 0
  );

  const refreshLiveCredits = useCallback(async () => {
    try {
      const res = await teacherApi.billing.getCredits();
      if (res?.data) {
        setLiveCredits(res.data);
        syncUserProfile?.({ ai_credits: res.data });
      }
    } catch {
      // keep fail-closed state if credits cannot be verified
    } finally {
      setCreditsLoading(false);
    }
  }, [syncUserProfile]);

  useEffect(() => {
    refreshLiveCredits();
  }, [refreshLiveCredits]);

  const [lessonsList, setLessonsList] = useState([]);
  const [coursesList, setCoursesList] = useState([]);
  const [groupsList, setGroupsList] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedLessonId, setSelectedLessonId] = useState('');

  // Layout rail state (desktop collapse + mobile slide-over drawer)
  const [isRailCollapsed, setIsRailCollapsed] = useState(false);
  const [isMobileRailOpen, setIsMobileRailOpen] = useState(false);

  // Sidebar Filters
  const [lessonSearch, setLessonSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState(requestedCourseId || 'all');
  const [mediaFilter, setMediaFilter] = useState('all');

  // Active inner section: 'media' | 'transcript' | 'graph'
  const [activeSection, setActiveSection] = useState(() =>
    ['media', 'transcript', 'graph'].includes(requestedTab) ? requestedTab : 'media'
  );
  const [startingFullAiLessonId, setStartingFullAiLessonId] = useState('');
  const [startingSttLessonId, setStartingSttLessonId] = useState('');
  const [startingExplanationLessonId, setStartingExplanationLessonId] = useState('');
  const [startingChaptersLessonId, setStartingChaptersLessonId] = useState('');
  const [startingMindMapLessonId, setStartingMindMapLessonId] = useState('');
  const sttPollTimerRef = useRef(null);

  // Modals: Lightbox (with gallery navigation), PDF Preview, Edit, Delete
  const [lightboxState, setLightboxState] = useState(null); // { images: [], index: 0 }
  const [previewPdf, setPreviewPdf] = useState(null);
  const [lessonToDelete, setLessonToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Edit Lesson Modal state
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [saveProgress, setSaveProgress] = useState(0);
  const [editError, setEditError] = useState('');
  const [editForm, setEditForm] = useState({
    titleAr: '',
    descriptionAr: '',
    courseId: '',
    classGroup: '',
    embedUrl: '',
  });
  const [editMediaFile, setEditMediaFile] = useState(null);
  const [editNewPdfs, setEditNewPdfs] = useState([]);
  const [editNewImages, setEditNewImages] = useState([]);

  // Toast feedback
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  // Real media player refs
  const audioRef = useRef(null);
  const videoRef = useRef(null);

  useSetBreadcrumbs([
    {
      labelAr: 'مكتبة الحصص والشرح',
      labelEn: 'Lessons Library',
    },
  ]);

  const showToast = useCallback((message, type = 'success') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Keyboard shortcuts for Lightbox & PDF modal & mobile drawer
  useEffect(() => {
    if (!lightboxState && !previewPdf && !isMobileRailOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (lightboxState) setLightboxState(null);
        else if (previewPdf) setPreviewPdf(null);
        else if (isMobileRailOpen) setIsMobileRailOpen(false);
        return;
      }
      if (lightboxState && lightboxState.images.length > 1) {
        if (e.key === 'ArrowRight') {
          setLightboxState((prev) =>
            prev
              ? { ...prev, index: (prev.index + (isRtl ? -1 : 1) + prev.images.length) % prev.images.length }
              : null
          );
        } else if (e.key === 'ArrowLeft') {
          setLightboxState((prev) =>
            prev
              ? { ...prev, index: (prev.index + (isRtl ? 1 : -1) + prev.images.length) % prev.images.length }
              : null
          );
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxState, previewPdf, isMobileRailOpen, isRtl]);

  const fetchWorkspaceData = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const [wsRes, coursesRes, groupsRes] = await Promise.all([
        teacherApi.workspace.index(),
        teacherApi.courses.list().catch(() => ({ data: [] })),
        teacherApi.groups.list().catch(() => ({ data: [] })),
      ]);

      const rawLessons = Array.isArray(wsRes?.data?.lessons)
        ? wsRes.data.lessons
        : Array.isArray(wsRes?.data)
          ? wsRes.data
          : [];
      const mapped = rawLessons.map(mapLesson);
      setLessonsList(mapped);
      setCoursesList(Array.isArray(coursesRes?.data) ? coursesRes.data : []);
      setGroupsList(Array.isArray(groupsRes?.data) ? groupsRes.data : []);
      return mapped;
    } catch (err) {
      setLoadError(
        err?.message || (isAr ? 'تعذر تحميل مكتبة الحصص. يرجى المحاولة مرة أخرى.' : 'Failed to load workspace lessons.')
      );
      return [];
    } finally {
      setIsLoading(false);
    }
  }, [isAr]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const [wsRes, coursesRes, groupsRes] = await Promise.all([
          teacherApi.workspace.index(),
          teacherApi.courses.list().catch(() => ({ data: [] })),
          teacherApi.groups.list().catch(() => ({ data: [] })),
        ]);
        if (!active) return;

        const rawLessons = Array.isArray(wsRes?.data?.lessons)
          ? wsRes.data.lessons
          : Array.isArray(wsRes?.data)
            ? wsRes.data
            : [];
        const mapped = rawLessons.map(mapLesson);
        setLessonsList(mapped);
        setCoursesList(Array.isArray(coursesRes?.data) ? coursesRes.data : []);
        setGroupsList(Array.isArray(groupsRes?.data) ? groupsRes.data : []);

        const courseMatch = requestedCourseId
          ? mapped.find((m) => String(m.courseId) === String(requestedCourseId))
          : null;
        const storedUuid = (() => {
          try {
            return sessionStorage.getItem('currentLessonUuid') || '';
          } catch {
            return '';
          }
        })();
        const targetId = requestedLessonId || courseMatch?.id || storedUuid;
        if (targetId && mapped.some((m) => m.id === targetId)) {
          setSelectedLessonId(targetId);
        } else if (mapped.length > 0) {
          setSelectedLessonId(mapped[0].id);
        }
      } catch (err) {
        if (active) {
          setLoadError(
            err?.message || (isAr ? 'تعذر تحميل مكتبة الحصص. يرجى المحاولة مرة أخرى.' : 'Failed to load workspace lessons.')
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [requestedLessonId, requestedCourseId, isAr]);

  const refreshSingleLesson = useCallback(async (lessonUuid) => {
    const res = await teacherApi.workspace.getLesson(lessonUuid);
    if (res?.data) {
      const updated = mapLesson(res.data);
      setLessonsList((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
      return updated;
    }
    return null;
  }, []);

  // Compact summary figures for the top command strip
  const workspaceStats = useMemo(() => {
    const totalSeconds = lessonsList.reduce((acc, l) => acc + Number(l.durationSeconds || 0), 0);
    const aiReadyCount = lessonsList.filter(
      (l) => Boolean(l.aiExplanation?.sections?.length) || Boolean(l.notebookMindMap?.children?.length)
    ).length;
    return {
      totalLessons: lessonsList.length,
      totalHours: Math.round((totalSeconds / 3600) * 10) / 10,
      aiReadyCount,
    };
  }, [lessonsList]);

  const filteredLessons = useMemo(() => {
    const q = lessonSearch.trim().toLowerCase();
    return lessonsList.filter((l) => {
      if (courseFilter !== 'all' && String(l.courseId) !== String(courseFilter)) return false;
      if (mediaFilter === 'video' && !(lessonHasMedia(l) && l.mediaType === 'video')) return false;
      if (mediaFilter === 'audio' && !(lessonHasMedia(l) && l.mediaType === 'audio')) return false;
      if (mediaFilter === 'files' && !lessonHasAttachments(l)) return false;
      if (!q) return true;
      return (
        (l.titleAr || '').toLowerCase().includes(q) ||
        (l.title || '').toLowerCase().includes(q) ||
        (l.subjectAr || '').toLowerCase().includes(q) ||
        (l.courseTitleAr || '').toLowerCase().includes(q)
      );
    });
  }, [lessonsList, lessonSearch, courseFilter, mediaFilter]);

  const currentLesson = useMemo(() => {
    if (!lessonsList.length) return null;
    return lessonsList.find((l) => l.id === selectedLessonId) || filteredLessons[0] || lessonsList[0];
  }, [lessonsList, filteredLessons, selectedLessonId]);

  const handleSelectLesson = (lessonId) => {
    setSelectedLessonId(lessonId);
    setActiveSection('media');
    setIsMobileRailOpen(false);
    try {
      sessionStorage.setItem('currentLessonUuid', lessonId);
    } catch {
      // ignore
    }
  };

  const getCurrentPlayerTime = () => {
    const el = videoRef.current || audioRef.current;
    if (el && Number.isFinite(el.currentTime)) {
      return Math.floor(el.currentTime);
    }
    return 0;
  };

  const handleJumpToTimestamp = (seconds) => {
    setActiveSection('media');
    setTimeout(() => {
      const target = videoRef.current || audioRef.current;
      if (target) {
        target.currentTime = Math.max(0, Number(seconds) || 0);
        target.play().catch(() => {});
      }
    }, 60);
  };

  // Workspace Interactive Mutations
  const handleSyncChapters = async (lessonId, chapters) => {
    const res = await teacherApi.workspace.syncChapters(lessonId, chapters);
    const updatedChapters = Array.isArray(res?.data) ? res.data : [];
    setLessonsList((prev) =>
      prev.map((l) => (l.id === lessonId ? { ...l, chapters: updatedChapters } : l))
    );
    showToast(isAr ? 'تم حفظ فصول الحصة بنجاح.' : 'Lesson chapters saved.');
  };

  const handleSyncTranscript = async (lessonId, segments) => {
    const res = await teacherApi.workspace.syncTranscript(lessonId, segments);
    const updatedSegments = Array.isArray(res?.data) ? res.data : [];
    setLessonsList((prev) =>
      prev.map((l) => (l.id === lessonId ? { ...l, transcript: updatedSegments } : l))
    );
    showToast(isAr ? 'تم حفظ التفريغ النصي بنجاح.' : 'Transcript saved.');
  };

  const creditsExhaustedToast = isAr
    ? 'نفد رصيد كريدت الذكاء الاصطناعي (0 كريدت متبقٍ). اشحن كريدت زيادة من صفحة الباقات للمتابعة.'
    : 'AI credits exhausted (0 credits left). Add extra credits from your Billing page to continue.';

  const handleStartFullAiPipeline = async (lessonId) => {
    if (isCreditsExhausted) {
      showToast(creditsExhaustedToast, 'error');
      return;
    }
    setStartingFullAiLessonId(lessonId);
    try {
      const res = await teacherApi.workspace.startAiPipeline(lessonId, {
        features: {
          speechToText: true,
          chapterIndexing: true,
          conceptGraph: true,
        },
        language: 'mix',
        explanationLanguage: 'mix',
        force: true,
      });
      const data = res?.data || {};
      setLessonsList((prev) =>
        prev.map((l) =>
          l.id === lessonId
            ? {
                ...l,
                aiSttJob: data.sttJob ?? data.job ?? l.aiSttJob,
                aiAnalysisJob: data.analysisJob ?? l.aiAnalysisJob,
                aiExplanation: data.aiExplanation ?? l.aiExplanation,
                chapters: Array.isArray(data.chapters) ? data.chapters : l.chapters,
                notebookMindMap: data.notebookMindMap ?? l.notebookMindMap,
              }
            : l
        )
      );
      if (data.overallStatus === 'completed') {
        await refreshSingleLesson(lessonId);
        showToast(
          isAr
            ? 'اكتمل تحليل الحصة الكامل (الشرح + الفصول + خريطة المفاهيم)!'
            : 'Full lesson AI analysis complete!'
        );
      } else {
        showToast(
          isAr
            ? 'بدأ التحليل الذكي الشامل للحصة (استخراج النص، الشرح، الفصول، والخريطة)...'
            : 'Full AI pipeline started (extracting text, tutor notes, chapters & map)...'
        );
      }
    } catch (err) {
      showToast(
        err?.message ||
          (isAr ? 'تعذر بدء التحليل الذكي الشامل للحصة.' : 'Failed to start full AI analysis.'),
        'error'
      );
    } finally {
      setStartingFullAiLessonId('');
    }
  };

  const handleStartAiTranscription = async (lessonId, { language = 'mix', force = true } = {}) => {
    if (isCreditsExhausted) {
      showToast(creditsExhaustedToast, 'error');
      return;
    }
    setStartingSttLessonId(lessonId);
    try {
      const res = await teacherApi.workspace.startTranscription(lessonId, {
        language,
        force,
        withExplanation: true,
      });
      const data = res?.data || {};
      const sttJob = data.sttJob || data.job || null;
      const analysisJob = data.analysisJob || null;
      setLessonsList((prev) =>
        prev.map((l) =>
          l.id === lessonId
            ? {
                ...l,
                aiSttJob: sttJob ?? l.aiSttJob,
                aiAnalysisJob: analysisJob ?? l.aiAnalysisJob,
                aiExplanation: data.aiExplanation ?? l.aiExplanation,
              }
            : l
        )
      );
      if (data.overallStatus === 'completed' || (sttJob?.status === 'completed' && !analysisJob)) {
        await refreshSingleLesson(lessonId);
        showToast(isAr ? 'اكتمل استخراج النص والشرح الذكي بنجاح!' : 'AI text extraction & explanation ready!');
      } else {
        showToast(
          isAr
            ? 'بدأ استخراج النص وتصحيح العربية وتوليد الشرح الذكي للحصة...'
            : 'Motafawweq AI extraction, proofreading & explanation started...'
        );
      }
    } catch (err) {
      showToast(
        err?.message || (isAr ? 'تعذر بدء استخراج النص الذكي.' : 'Failed to start AI extraction.'),
        'error'
      );
      throw err;
    } finally {
      setStartingSttLessonId('');
    }
  };

  const handleGenerateAiExplanation = async (lessonId, languageMode = null) => {
    if (isCreditsExhausted) {
      showToast(creditsExhaustedToast, 'error');
      return;
    }
    setStartingExplanationLessonId(lessonId);
    try {
      const existingLesson = lessonsList.find((l) => l.id === lessonId);
      const hasExistingExplanation = Boolean(existingLesson?.aiExplanation?.sections?.length);
      const chosenMode = ['ar', 'mix', 'en'].includes(languageMode) ? languageMode : null;
      const res = await teacherApi.workspace.generateExplanation(lessonId, {
        force: true,
        polishTranscript: !hasExistingExplanation,
        ...(chosenMode ? { languageMode: chosenMode } : {}),
      });
      const data = res?.data;
      if (data) {
        setLessonsList((prev) =>
          prev.map((l) =>
            l.id === lessonId
              ? {
                  ...l,
                  aiSttJob: data.sttJob ?? l.aiSttJob,
                  aiAnalysisJob: data.analysisJob ?? l.aiAnalysisJob,
                  aiExplanation: data.aiExplanation ?? l.aiExplanation,
                }
              : l
          )
        );
      }
      const modeLabelAr =
        chosenMode === 'ar'
          ? 'بالعربية الخالصة'
          : chosenMode === 'en'
            ? 'بالإنجليزية الخالصة'
            : 'بنفس لغة المصدر';
      showToast(
        isAr
          ? `بدأ توليد الشرح الذكي الكامل للحصة (${modeLabelAr})...`
          : 'AI Tutor explanation generation started...'
      );
    } catch (err) {
      showToast(
        err?.message || (isAr ? 'تعذر بدء توليد الشرح الذكي.' : 'Failed to start AI explanation.'),
        'error'
      );
    } finally {
      setStartingExplanationLessonId('');
    }
  };

  const handleGenerateAiChapters = async (lessonId) => {
    if (isCreditsExhausted) {
      showToast(creditsExhaustedToast, 'error');
      return;
    }
    setStartingChaptersLessonId(lessonId);
    try {
      const res = await teacherApi.workspace.generateChapters(lessonId, { force: true });
      const data = res?.data;
      if (data) {
        setLessonsList((prev) =>
          prev.map((l) =>
            l.id === lessonId
              ? {
                  ...l,
                  aiSttJob: data.sttJob ?? l.aiSttJob,
                  aiAnalysisJob: data.analysisJob ?? l.aiAnalysisJob,
                  chapters: Array.isArray(data.chapters) ? data.chapters : l.chapters,
                }
              : l
          )
        );
      }
      showToast(
        isAr ? 'بدأ استخراج وفهرسة فصول الحصة بالذكاء الاصطناعي...' : 'AI chapter indexing started...'
      );
    } catch (err) {
      showToast(
        err?.message || (isAr ? 'تعذر بدء فهرسة الفصول بالذكاء الاصطناعي.' : 'Failed to start AI chapter indexing.'),
        'error'
      );
    } finally {
      setStartingChaptersLessonId('');
    }
  };

  const handleGenerateAiConceptGraph = async (lessonId) => {
    if (isCreditsExhausted) {
      showToast(creditsExhaustedToast, 'error');
      return;
    }
    setStartingMindMapLessonId(lessonId);
    try {
      const res = await teacherApi.workspace.generateConceptGraph(lessonId, { force: true });
      const data = res?.data;
      if (data) {
        setLessonsList((prev) =>
          prev.map((l) =>
            l.id === lessonId
              ? {
                  ...l,
                  aiSttJob: data.sttJob ?? l.aiSttJob,
                  aiAnalysisJob: data.analysisJob ?? l.aiAnalysisJob,
                  notebookMindMap: data.notebookMindMap ?? l.notebookMindMap,
                }
              : l
          )
        );
      }
      showToast(
        isAr ? 'بدأ بناء خريطة المفاهيم التفاعلية بالذكاء الاصطناعي...' : 'AI concept map generation started...'
      );
    } catch (err) {
      showToast(
        err?.message ||
          (isAr ? 'تعذر بدء بناء خريطة المفاهيم بالذكاء الاصطناعي.' : 'Failed to start AI concept map generation.'),
        'error'
      );
      throw err;
    } finally {
      setStartingMindMapLessonId('');
    }
  };

  // Poll live AI jobs while active
  const activeSttStatus = currentLesson?.aiSttJob?.status;
  const activeAnalysisStatus = currentLesson?.aiAnalysisJob?.status;
  const activeAiLessonId = currentLesson?.id;
  const hasActiveAiJob =
    activeSttStatus === 'queued' ||
    activeSttStatus === 'processing' ||
    activeAnalysisStatus === 'queued' ||
    activeAnalysisStatus === 'processing';

  useEffect(() => {
    if (sttPollTimerRef.current) {
      window.clearTimeout(sttPollTimerRef.current);
      sttPollTimerRef.current = null;
    }

    if (!activeAiLessonId || !canUseLessonAi || !hasActiveAiJob) {
      return undefined;
    }

    let cancelled = false;
    const poll = async () => {
      try {
        const res = await teacherApi.workspace.getAiStatus(activeAiLessonId);
        if (cancelled) return;
        const data = res?.data;
        if (!data) return;

        setLessonsList((prev) =>
          prev.map((l) =>
            l.id === activeAiLessonId
              ? {
                  ...l,
                  aiSttJob: data.sttJob ?? data.job ?? l.aiSttJob,
                  aiAnalysisJob: data.analysisJob ?? l.aiAnalysisJob,
                  transcript: Array.isArray(data.transcript) ? data.transcript : l.transcript,
                  aiExplanation: data.aiExplanation ?? l.aiExplanation,
                  chapters: Array.isArray(data.chapters) ? data.chapters : l.chapters,
                  notebookMindMap: data.notebookMindMap ?? l.notebookMindMap,
                  durationSeconds: data.durationSeconds || l.durationSeconds,
                  durationFormatted: data.durationFormatted || l.durationFormatted,
                }
              : l
          )
        );

        const nextOverall = data.overallStatus || data.job?.status;
        if (nextOverall === 'completed') {
          refreshLiveCredits();
          const completedTasks = data.analysisJob?.tasks || [];
          if (completedTasks.includes('concept_graph') && completedTasks.includes('chapters')) {
            showToast(
              isAr
                ? `اكتمل التحليل: ${data.chaptersCount || 0} فصول و ${data.conceptsCount || 0} مفهوم!`
                : `AI complete: ${data.chaptersCount || 0} chapters & ${data.conceptsCount || 0} concepts!`
            );
          } else if (completedTasks.includes('concept_graph')) {
            showToast(
              isAr
                ? `اكتملت خريطة المفاهيم التفاعلية (${data.conceptsCount || 0} مفهوم)!`
                : `Interactive concept map ready (${data.conceptsCount || 0} concepts)!`
            );
          } else if (completedTasks.includes('chapters')) {
            showToast(
              isAr
                ? `تمت فهرسة فصول الحصة بنجاح (${data.chaptersCount || 0} فصول)!`
                : `Lesson chapters indexed (${data.chaptersCount || 0} chapters)!`
            );
          } else if (completedTasks.includes('explanation')) {
            showToast(
              isAr
                ? 'تم تصحيح النص وتوليد الشرح الذكي الكامل للحصة بنجاح!'
                : 'Transcript proofread & AI Tutor explanation ready!'
            );
          } else {
            showToast(
              isAr
                ? `اكتمل استخراج النص بنجاح (${data.transcriptCount || 0} فقرة)!`
                : `AI text ready (${data.transcriptCount || 0} segments)!`
            );
          }
          return;
        }
        if (nextOverall === 'failed') {
          showToast(
            data.error ||
              data.analysisJob?.error ||
              data.sttJob?.error ||
              data.job?.error ||
              (isAr ? 'تعذر إتمام المعالجة بالذكاء الاصطناعي.' : 'AI processing failed.'),
            'error'
          );
          return;
        }

        if (nextOverall === 'queued' || nextOverall === 'processing') {
          sttPollTimerRef.current = window.setTimeout(poll, 2000);
        }
      } catch {
        if (!cancelled) {
          sttPollTimerRef.current = window.setTimeout(poll, 3500);
        }
      }
    };

    sttPollTimerRef.current = window.setTimeout(poll, 1800);

    return () => {
      cancelled = true;
      if (sttPollTimerRef.current) {
        window.clearTimeout(sttPollTimerRef.current);
        sttPollTimerRef.current = null;
      }
    };
  }, [activeAiLessonId, hasActiveAiJob, canUseLessonAi, isAr, showToast, refreshLiveCredits]);

  const handleSaveConceptGraph = async (lessonId, treeData) => {
    const res = await teacherApi.workspace.saveConceptGraph(lessonId, treeData);
    const savedTree = res?.data || treeData;
    setLessonsList((prev) =>
      prev.map((l) => (l.id === lessonId ? { ...l, notebookMindMap: savedTree } : l))
    );
    showToast(isAr ? 'تم حفظ خريطة المفاهيم بنجاح.' : 'Concept map saved.');
  };

  const handleReorderWhiteboards = async (lessonId, orderedIds) => {
    try {
      await teacherApi.studio.reorderAttachments(lessonId, orderedIds, 'whiteboard_image');
      await refreshSingleLesson(lessonId);
      showToast(isAr ? 'تم تحديث ترتيب صور السبورة.' : 'Whiteboard order updated.');
    } catch (err) {
      showToast(err?.message || (isAr ? 'تعذر إعادة ترتيب الصور.' : 'Failed to reorder images.'), 'error');
    }
  };

  const handleDeleteAttachment = async (lessonId, attachmentId) => {
    try {
      await teacherApi.studio.deleteAttachment(lessonId, attachmentId);
      await refreshSingleLesson(lessonId);
      showToast(isAr ? 'تم حذف المرفق بنجاح.' : 'Attachment deleted.');
    } catch (err) {
      showToast(err?.message || (isAr ? 'تعذر حذف المرفق.' : 'Failed to delete attachment.'), 'error');
    }
  };

  // Edit Lesson Modal
  const handleOpenEditModal = () => {
    if (!currentLesson) return;
    setEditForm({
      titleAr: currentLesson.titleAr || '',
      descriptionAr: currentLesson.descriptionAr || '',
      courseId: currentLesson.courseId || '',
      classGroup: currentLesson.classGroup || '',
      embedUrl: currentLesson.embedUrl || '',
    });
    setEditMediaFile(null);
    setEditNewPdfs([]);
    setEditNewImages([]);
    setEditError('');
    setSaveProgress(0);
    setIsEditOpen(true);
  };

  const handleSaveLessonEdit = async (e) => {
    e.preventDefault();
    if (!currentLesson || isSavingEdit) return;
    setEditError('');

    if (editForm.titleAr.trim().length < 3) {
      setEditError(isAr ? 'عنوان الحصة يجب ألا يقل عن 3 أحرف.' : 'Title must be at least 3 characters.');
      return;
    }

    if (editMediaFile && editMediaFile.size > MAX_STORAGE_FILE_SIZE_BYTES) {
      setEditError(isAr ? 'حجم ملف الوسائط يتجاوز الحد الأقصى (50 ميجابايت).' : 'Media file exceeds 50 MB limit.');
      return;
    }

    const oversizedAtt = [...editNewPdfs, ...editNewImages].find((f) => f.size > MAX_STORAGE_FILE_SIZE_BYTES);
    if (oversizedAtt) {
      setEditError(
        isAr
          ? `الملف «${oversizedAtt.name}» يتجاوز الحد الأقصى (50 ميجابايت).`
          : `File "${oversizedAtt.name}" exceeds 50 MB limit.`
      );
      return;
    }

    setIsSavingEdit(true);
    setSaveProgress(10);

    try {
      await teacherApi.studio.updateLesson(currentLesson.id, {
        title_ar: editForm.titleAr.trim(),
        description_ar: editForm.descriptionAr.trim(),
        course_uuid: editForm.courseId || null,
        target_group_code: editForm.classGroup || '',
        embed_url: editForm.embedUrl.trim(),
      });
      setSaveProgress(30);

      if (editMediaFile) {
        const durSecs = await extractMediaDurationSeconds(editMediaFile);
        try {
          await teacherApi.studio.uploadMediaDirect(currentLesson.id, editMediaFile, {
            durationSeconds: durSecs,
            onProgress: (pct) => setSaveProgress(30 + Math.round((pct / 100) * 45)),
          });
        } catch {
          await teacherApi.studio.uploadMedia(currentLesson.id, editMediaFile, {
            duration_seconds: durSecs,
            onProgress: (pct) => setSaveProgress(30 + Math.round((pct / 100) * 45)),
          });
        }
      }
      setSaveProgress(75);

      for (const pdf of editNewPdfs) {
        await teacherApi.studio.uploadPdf(currentLesson.id, pdf, pdf.name.replace(/\.[^/.]+$/, ''));
      }

      const baseImgOrder = currentLesson.lessonImages?.length || 0;
      for (let i = 0; i < editNewImages.length; i += 1) {
        const img = editNewImages[i];
        await teacherApi.studio.uploadImage(currentLesson.id, img, {
          titleAr: img.name.replace(/\.[^/.]+$/, ''),
          order: baseImgOrder + i + 1,
        });
      }

      setSaveProgress(100);
      await refreshSingleLesson(currentLesson.id);
      setIsEditOpen(false);
      showToast(isAr ? 'تم حفظ تعديلات الحصة بنجاح.' : 'Lesson updated successfully.');
    } catch (err) {
      setEditError(err?.message || (isAr ? 'حدث خطأ أثناء حفظ التعديلات.' : 'Failed to save changes.'));
    } finally {
      setIsSavingEdit(false);
      setSaveProgress(0);
    }
  };

  // Delete Lesson
  const handleDeleteConfirm = async () => {
    if (!lessonToDelete || isDeleting) return;
    setIsDeleting(true);
    setDeleteError('');
    try {
      await teacherApi.studio.deleteLesson(lessonToDelete.id);
      const remaining = lessonsList.filter((l) => l.id !== lessonToDelete.id);
      setLessonsList(remaining);
      if (selectedLessonId === lessonToDelete.id) {
        setSelectedLessonId(remaining[0]?.id || '');
      }
      setLessonToDelete(null);
      showToast(isAr ? 'تم حذف الحصة بنجاح.' : 'Lesson deleted successfully.');
    } catch (err) {
      setDeleteError(err?.message || (isAr ? 'تعذر حذف الحصة. يرجى المحاولة مرة أخرى.' : 'Failed to delete lesson.'));
    } finally {
      setIsDeleting(false);
    }
  };

  // Compute current lesson AI status ribbon & badge counts
  const activeJobForRibbon = useMemo(() => {
    if (!currentLesson) return null;
    const stt = currentLesson.aiSttJob;
    const analysis = currentLesson.aiAnalysisJob;
    if (stt && (stt.status === 'queued' || stt.status === 'processing')) return stt;
    if (analysis && (analysis.status === 'queued' || analysis.status === 'processing')) return analysis;
    if (analysis?.status === 'failed') return analysis;
    if (stt?.status === 'failed') return stt;
    return null;
  }, [currentLesson]);

  const currentLessonHasAiSource = currentLesson ? lessonHasAiSource(currentLesson) : false;
  const currentLessonConceptCount = currentLesson ? countConceptNodes(currentLesson.notebookMindMap) : 0;
  const currentLessonAttachmentsCount = currentLesson
    ? (currentLesson.lessonPdfs?.length || 0) + (currentLesson.lessonImages?.length || 0)
    : 0;
  const isFullAiBusy =
    Boolean(currentLesson && startingFullAiLessonId === currentLesson.id) || hasActiveAiJob;
  const hasAnyAiOutput = Boolean(
    currentLesson &&
      (currentLesson.aiExplanation?.sections?.length > 0 ||
        currentLesson.chapters?.length > 0 ||
        currentLessonConceptCount > 0)
  );

  const activeLightboxItem = lightboxState?.images?.[lightboxState.index] || null;

  return (
    <div
      className="lw-root"
      style={{
        fontFamily: isRtl ? 'var(--font-arabic)' : 'inherit',
        direction: isRtl ? 'rtl' : 'ltr',
      }}
    >
      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`lw-toast ${toast.type === 'error' ? 'is-error' : 'is-success'}`}
        >
          {toast.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Compact Top Command Strip */}
      <header className="lw-topbar">
        <div className="lw-topbar-start">
          {/* Desktop rail toggle */}
          {!isLoading && lessonsList.length > 0 && (
            <button
              type="button"
              className="lw-btn lw-btn-icon lw-desktop-only"
              onClick={() => setIsRailCollapsed((v) => !v)}
              title={
                isRailCollapsed
                  ? isAr
                    ? 'إظهار مكتبة الحصص'
                    : 'Show lessons rail'
                  : isAr
                    ? 'إخفاء مكتبة الحصص'
                    : 'Collapse lessons rail'
              }
              aria-label={isRailCollapsed ? 'Expand library rail' : 'Collapse library rail'}
            >
              {isRailCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            </button>
          )}

          {/* Mobile rail drawer button */}
          {!isLoading && lessonsList.length > 0 && (
            <button
              type="button"
              className="lw-btn lw-btn-sm lw-mobile-only"
              onClick={() => setIsMobileRailOpen(true)}
            >
              <Layers size={14} />
              <span>{isAr ? `الحصص (${lessonsList.length})` : `Lessons (${lessonsList.length})`}</span>
            </button>
          )}

          <div style={{ minWidth: 0 }}>
            <h1 className="lw-topbar-title">
              {isAr ? 'مكتبة الحصص والذكاء الاصطناعي' : 'Lesson Studio Workspace'}
            </h1>
            {!isLoading && !loadError && (
              <div className="lw-topbar-meta lw-tabular">
                <span>
                  {workspaceStats.totalLessons} {isAr ? 'حصة' : 'lessons'}
                </span>
                {workspaceStats.totalHours > 0 && (
                  <>
                    <span className="lw-dot-sep" aria-hidden="true" />
                    <span>
                      {workspaceStats.totalHours} {isAr ? 'ساعة شرح' : 'hrs'}
                    </span>
                  </>
                )}
                {workspaceStats.aiReadyCount > 0 && (
                  <>
                    <span className="lw-dot-sep" aria-hidden="true" />
                    <span style={{ color: 'var(--color-success)' }}>
                      {workspaceStats.aiReadyCount} {isAr ? 'مجهزة بالذكاء' : 'AI ready'}
                    </span>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="lw-topbar-actions">
          <button
            type="button"
            className="lw-btn lw-btn-primary"
            onClick={() => navigate('/teacher/studio')}
          >
            <Plus size={16} />
            <span>{isAr ? 'رفع حصة جديدة' : 'New Lesson'}</span>
          </button>
        </div>
      </header>

      {/* Loading Skeleton matching the Two-Pane Workbench */}
      {isLoading ? (
        <div className="lw-workbench" aria-busy="true" aria-label={isAr ? 'جاري التحميل' : 'Loading workspace'}>
          <div className="lw-rail" style={{ padding: '14px', gap: '10px' }}>
            <div className="lw-skeleton" style={{ height: '34px' }} />
            <div className="lw-skeleton" style={{ height: '30px' }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px' }}>
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="lw-skeleton" style={{ height: '66px' }} />
              ))}
            </div>
          </div>
          <div className="lw-stage" style={{ padding: '24px', gap: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px' }}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div className="lw-skeleton" style={{ height: '26px', width: '52%' }} />
                <div className="lw-skeleton" style={{ height: '16px', width: '34%' }} />
              </div>
              <div className="lw-skeleton" style={{ height: '36px', width: '160px' }} />
            </div>
            <div className="lw-skeleton" style={{ height: '38px', width: '320px' }} />
            <div className="lw-skeleton" style={{ height: '320px' }} />
          </div>
        </div>
      ) : loadError ? (
        /* Error State */
        <div className="lw-empty-box" style={{ borderStyle: 'solid', borderColor: 'rgba(220, 38, 38, 0.25)' }}>
          <AlertCircle size={32} style={{ color: 'var(--danger)' }} />
          <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)' }}>
            {loadError}
          </div>
          <button type="button" className="lw-btn lw-btn-primary" onClick={fetchWorkspaceData}>
            <RefreshCw size={14} />
            <span>{isAr ? 'إعادة المحاولة' : 'Retry'}</span>
          </button>
        </div>
      ) : lessonsList.length === 0 ? (
        /* Guided Empty State */
        <div className="lw-empty-box" style={{ padding: '64px 24px' }}>
          <div
            style={{
              width: '52px',
              height: '52px',
              borderRadius: '14px',
              backgroundColor: 'var(--primary-surface)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Headphones size={26} />
          </div>
          <h2 style={{ margin: '4px 0 0', fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)' }}>
            {isAr ? 'مكتبة حصصك فارغة حالياً' : 'Your lesson library is empty'}
          </h2>
          <p style={{ margin: 0, maxWidth: '420px', fontSize: '13.5px', lineHeight: 1.65, color: 'var(--text-secondary)' }}>
            {isAr
              ? 'ارفع أول حصة (فيديو، صوت، ملازم PDF أو صور سبورة) ليقوم الذكاء الاصطناعي ببناء الشرح والفصول وخريطة المفاهيم تلقائياً.'
              : 'Upload your first lesson (video, audio, PDF notes, or whiteboard photos) and let AI build the explanation, chapters, and concept map.'}
          </p>
          <button
            type="button"
            className="lw-btn lw-btn-primary"
            style={{ marginTop: '6px' }}
            onClick={() => navigate('/teacher/studio')}
          >
            <Plus size={16} />
            <span>{isAr ? 'إضافة أول حصة الآن' : 'Upload First Lesson'}</span>
          </button>
        </div>
      ) : (
        /* Unified Two-Pane Academic Studio Workbench */
        <div className={`lw-workbench${isRailCollapsed ? ' is-rail-collapsed' : ''}`}>
          <WorkspaceSidebar
            lessons={filteredLessons}
            courses={coursesList}
            selectedLessonId={currentLesson?.id}
            searchQuery={lessonSearch}
            onSearchChange={setLessonSearch}
            courseFilter={courseFilter}
            onCourseFilterChange={setCourseFilter}
            mediaFilter={mediaFilter}
            onMediaFilterChange={setMediaFilter}
            lang={lang}
            isMobileOpen={isMobileRailOpen}
            onCloseMobile={() => setIsMobileRailOpen(false)}
            onSelectLesson={handleSelectLesson}
            onRequestDelete={(lesson) => {
              setDeleteError('');
              setLessonToDelete(lesson);
            }}
          />

          {currentLesson && (
            <main className="lw-stage">
              {/* Focused Lesson Header */}
              <div className="lw-stage-header">
                <div className="lw-stage-title-row">
                  <div style={{ minWidth: 0, flex: '1 1 320px' }}>
                    <h2 className="lw-stage-title">{currentLesson.titleAr}</h2>

                    {/* Clean dot-separated metadata */}
                    <div className="lw-stage-meta lw-tabular">
                      {(currentLesson.courseTitleAr || currentLesson.subjectAr) && (
                        <span className="lw-stage-meta-item lw-stage-meta-accent">
                          <BookOpen size={13} />
                          <span>{currentLesson.courseTitleAr || currentLesson.subjectAr}</span>
                        </span>
                      )}

                      {currentLesson.classGroup && (
                        <>
                          <span className="lw-dot-sep" aria-hidden="true" />
                          <span className="lw-stage-meta-item">
                            <Users size={13} />
                            <span>{currentLesson.classGroup}</span>
                          </span>
                        </>
                      )}

                      {currentLesson.durationFormatted && currentLesson.durationFormatted !== '00:00' && (
                        <>
                          <span className="lw-dot-sep" aria-hidden="true" />
                          <span className="lw-stage-meta-item">
                            <Clock size={13} />
                            <span>{currentLesson.durationFormatted}</span>
                          </span>
                        </>
                      )}

                      {currentLessonAttachmentsCount > 0 && (
                        <>
                          <span className="lw-dot-sep" aria-hidden="true" />
                          <span className="lw-stage-meta-item">
                            {currentLesson.lessonImages?.length > 0 ? <ImageIcon size={13} /> : <FileText size={13} />}
                            <span>
                              {currentLessonAttachmentsCount} {isAr ? 'مرفق' : 'files'}
                            </span>
                          </span>
                        </>
                      )}

                      {currentLesson.date && (
                        <>
                          <span className="lw-dot-sep" aria-hidden="true" />
                          <span className="lw-stage-meta-item">
                            <Calendar size={13} />
                            <span>{currentLesson.date}</span>
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Primary Lesson Actions */}
                  <div className="lw-stage-actions">
                    {canUseLessonAi && (
                      <button
                        type="button"
                        className="lw-btn lw-btn-primary"
                        disabled={isFullAiBusy || !currentLessonHasAiSource || isCreditsExhausted}
                        onClick={() => handleStartFullAiPipeline(currentLesson.id)}
                        title={
                          isCreditsExhausted
                            ? creditsExhaustedToast
                            : !currentLessonHasAiSource
                              ? isAr
                                ? 'ارفع فيديو أو صوت أو صور سبورة أو ملف PDF أولاً'
                                : 'Upload video, audio, whiteboard photos, or PDF first'
                              : isAr
                                ? 'استخراج النص + الشرح الذكي + الفصول + خريطة المفاهيم بضغطة واحدة'
                                : 'Run full AI analysis: extract text, explanation, chapters & concept map'
                        }
                      >
                        {isFullAiBusy ? <Loader2 size={15} className="lw-spin" /> : <Sparkles size={15} />}
                        <span>
                          {isFullAiBusy
                            ? isAr
                              ? 'جاري التحليل الذكي...'
                              : 'Analyzing...'
                            : isCreditsExhausted
                              ? isAr
                                ? 'رصيدك 0 كريدت'
                                : '0 Credits Left'
                              : hasAnyAiOutput
                                ? isAr
                                  ? 'تحديث تحليل AI'
                                  : 'Refresh Full AI'
                                : isAr
                                  ? 'تحليل الحصة بالذكاء'
                                  : 'Run Full AI'}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      className="lw-btn"
                      onClick={handleOpenEditModal}
                    >
                      <Edit3 size={14} />
                      <span>{isAr ? 'تعديل والمرفقات' : 'Edit & Files'}</span>
                    </button>
                  </div>
                </div>

                {currentLesson.descriptionAr && (
                  <p className="lw-stage-desc">{currentLesson.descriptionAr}</p>
                )}

                <div style={{ marginBottom: '12px' }}>
                  {effectiveCredits ? (
                    <AiCreditMeterCard compact credits={effectiveCredits} lang={lang} isRtl={isRtl} role="teacher" />
                  ) : (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '10px 14px',
                        borderRadius: '14px',
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-subtle)',
                        fontSize: '12.5px',
                        fontWeight: '700',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <Loader2 size={15} className="lw-spin" />
                      <span>{isAr ? 'جاري التحقق من رصيد كريدت الذكاء الاصطناعي...' : 'Checking live AI credits...'}</span>
                    </div>
                  )}
                </div>

                {/* Persistent Live AI Progress / Error Ribbon (visible on every tab) */}
                {canUseLessonAi && activeJobForRibbon && (
                  <div
                    className={`lw-ai-ribbon${activeJobForRibbon.status === 'failed' ? ' is-error' : ''}`}
                    role="status"
                  >
                    <div className="lw-ai-ribbon-row">
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                        {activeJobForRibbon.status === 'failed' ? (
                          <AlertCircle size={15} style={{ flexShrink: 0 }} />
                        ) : (
                          <Loader2 size={15} className="lw-spin" style={{ flexShrink: 0 }} />
                        )}
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {activeJobForRibbon.status === 'failed'
                            ? activeJobForRibbon.error ||
                              (isAr ? 'فشل التحليل الذكي، يمكنك المحاولة مجدداً.' : 'AI processing failed.')
                            : activeJobForRibbon.stageLabelAr ||
                              (isAr ? 'جاري تحليل الحصة بالذكاء الاصطناعي...' : 'Analyzing lesson with AI...')}
                        </span>
                      </span>

                      {activeJobForRibbon.status === 'failed' ? (
                        <button
                          type="button"
                          className="lw-btn lw-btn-sm"
                          disabled={isFullAiBusy || !currentLessonHasAiSource || isCreditsExhausted}
                          onClick={() => handleStartFullAiPipeline(currentLesson.id)}
                        >
                          <RefreshCw size={12} />
                          <span>{isAr ? 'إعادة المحاولة' : 'Retry'}</span>
                        </button>
                      ) : (
                        <span className="lw-tabular" style={{ flexShrink: 0 }}>
                          {activeJobForRibbon.progress || 10}%
                        </span>
                      )}
                    </div>

                    {activeJobForRibbon.status !== 'failed' && (
                      <div className="lw-progress-track">
                        <div
                          className="lw-progress-fill"
                          style={{ width: `${Math.max(8, activeJobForRibbon.progress || 10)}%` }}
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Underline Tab Strip */}
                <div className="lw-tabs" role="tablist" aria-label={isAr ? 'أقسام الحصة' : 'Lesson sections'}>
                  {[
                    {
                      id: 'media',
                      label: isAr ? 'المحتوى والمرفقات' : 'Media & Files',
                      icon: Headphones,
                      badge:
                        (currentLesson.chapters?.length || 0) + currentLessonAttachmentsCount || null,
                      proOnly: false,
                    },
                    {
                      id: 'transcript',
                      label: isAr ? 'الشرح الذكي والنص' : 'AI Tutor & Text',
                      icon: Sparkles,
                      badge:
                        currentLesson.aiExplanation?.sections?.length ||
                        currentLesson.transcript?.length ||
                        null,
                      proOnly: true,
                    },
                    {
                      id: 'graph',
                      label: isAr ? 'خريطة المفاهيم' : 'Concept Map',
                      icon: Share2,
                      badge: currentLessonConceptCount || null,
                      proOnly: true,
                    },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeSection === tab.id;
                    const isLocked = tab.proOnly && !canUseLessonAi;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        className={`lw-tab${isActive ? ' is-active' : ''}`}
                        onClick={() => setActiveSection(tab.id)}
                      >
                        <Icon size={15} />
                        <span>{tab.label}</span>
                        {isLocked ? (
                          <span className="lw-tab-lock">
                            <Lock size={9} />
                            <span>Pro</span>
                          </span>
                        ) : tab.badge ? (
                          <span className="lw-tab-badge lw-tabular">{tab.badge}</span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Tab Body */}
              <div className="lw-stage-body">
                {activeSection === 'media' && (
                  <WorkspaceMediaTab
                    key={currentLesson.id}
                    lesson={currentLesson}
                    audioRef={audioRef}
                    videoRef={videoRef}
                    lang={lang}
                    canUseLessonAi={canUseLessonAi}
                    onJumpToTimestamp={handleJumpToTimestamp}
                    onGetCurrentTime={getCurrentPlayerTime}
                    onSyncChapters={handleSyncChapters}
                    onGenerateAiChapters={handleGenerateAiChapters}
                    isStartingChaptersAi={startingChaptersLessonId === currentLesson.id}
                    onReorderWhiteboards={handleReorderWhiteboards}
                    onDeleteAttachment={handleDeleteAttachment}
                    onOpenLightbox={(img, idx) => {
                      const imgs = currentLesson.lessonImages || [];
                      const resolvedIndex =
                        typeof idx === 'number'
                          ? idx
                          : Math.max(0, imgs.findIndex((item) => item.id === img?.id || item.url === img?.url));
                      setLightboxState({
                        images: imgs.length > 0 ? imgs : img ? [img] : [],
                        index: resolvedIndex,
                      });
                    }}
                    onPreviewPdf={setPreviewPdf}
                    onOpenEditModal={handleOpenEditModal}
                  />
                )}

                {activeSection === 'transcript' && (
                  <TeacherSubscriptionGate feature="ai_transcript" inline>
                    <WorkspaceTranscriptTab
                      key={`${currentLesson.id}-${Boolean(currentLesson.aiExplanation)}`}
                      lesson={currentLesson}
                      lang={lang}
                      onJumpToTimestamp={handleJumpToTimestamp}
                      onGetCurrentTime={getCurrentPlayerTime}
                      onSyncTranscript={handleSyncTranscript}
                      onStartAiTranscription={handleStartAiTranscription}
                      onGenerateExplanation={handleGenerateAiExplanation}
                      isStartingAi={startingSttLessonId === currentLesson.id}
                      isGeneratingExplanation={startingExplanationLessonId === currentLesson.id}
                    />
                  </TeacherSubscriptionGate>
                )}

                {activeSection === 'graph' && (
                  <TeacherSubscriptionGate feature="ai_mindmap" inline>
                    <WorkspaceMindMapTab
                      key={currentLesson.id}
                      lesson={currentLesson}
                      lang={lang}
                      isRtl={isRtl}
                      onJumpToTimestamp={handleJumpToTimestamp}
                      onSaveConceptGraph={handleSaveConceptGraph}
                      onGenerateAiConceptGraph={handleGenerateAiConceptGraph}
                      isStartingAi={startingMindMapLessonId === currentLesson.id}
                    />
                  </TeacherSubscriptionGate>
                )}
              </div>
            </main>
          )}
        </div>
      )}

      {/* Whiteboard Lightbox Modal (with prev/next keyboard & button navigation) */}
      {activeLightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeLightboxItem.title || (isAr ? 'معاينة صورة السبورة' : 'Whiteboard preview')}
          className="lw-overlay"
          onClick={() => setLightboxState(null)}
        >
          <div className="lw-modal-surface" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                padding: '12px 16px',
                borderBottom: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                {lightboxState.images.length > 1 && (
                  <span className="lw-timestamp-chip lw-tabular">
                    {lightboxState.index + 1} / {lightboxState.images.length}
                  </span>
                )}
                <span
                  style={{
                    fontSize: '14px',
                    fontWeight: 800,
                    color: 'var(--text-primary)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {activeLightboxItem.title}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                {lightboxState.images.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="lw-btn lw-btn-icon-sm"
                      aria-label={isAr ? 'الصورة السابقة' : 'Previous image'}
                      onClick={() =>
                        setLightboxState((prev) => ({
                          ...prev,
                          index: (prev.index - 1 + prev.images.length) % prev.images.length,
                        }))
                      }
                    >
                      {isRtl ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
                    </button>
                    <button
                      type="button"
                      className="lw-btn lw-btn-icon-sm"
                      aria-label={isAr ? 'الصورة التالية' : 'Next image'}
                      onClick={() =>
                        setLightboxState((prev) => ({
                          ...prev,
                          index: (prev.index + 1) % prev.images.length,
                        }))
                      }
                    >
                      {isRtl ? <ChevronLeft size={15} /> : <ChevronRight size={15} />}
                    </button>
                  </>
                )}
                <a
                  href={activeLightboxItem.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="lw-btn lw-btn-sm"
                  style={{ textDecoration: 'none' }}
                >
                  <ExternalLink size={13} />
                  <span>{isAr ? 'فتح' : 'Open'}</span>
                </a>
                <button
                  type="button"
                  className="lw-btn lw-btn-icon-sm lw-btn-ghost"
                  onClick={() => setLightboxState(null)}
                  aria-label={isAr ? 'إغلاق' : 'Close'}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div style={{ backgroundColor: '#090d16', display: 'flex', justifyContent: 'center' }}>
              <img
                src={activeLightboxItem.url}
                alt={activeLightboxItem.title}
                style={{ width: '100%', maxHeight: '78vh', objectFit: 'contain', display: 'block' }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Inline PDF Preview Modal */}
      {previewPdf && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={previewPdf.title || previewPdf.fileName || 'PDF Preview'}
          className="lw-overlay"
          onClick={() => setPreviewPdf(null)}
        >
          <div className="lw-modal-surface" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                padding: '12px 16px',
                borderBottom: '1px solid var(--border-subtle)',
              }}
            >
              <span
                style={{
                  fontSize: '14px',
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {previewPdf.title || previewPdf.fileName}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <a
                  href={previewPdf.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="lw-btn lw-btn-sm lw-btn-primary"
                  style={{ textDecoration: 'none' }}
                >
                  <ExternalLink size={13} />
                  <span>{isAr ? 'فتح في تبويب جديد' : 'Open'}</span>
                </a>
                <button
                  type="button"
                  className="lw-btn lw-btn-icon-sm lw-btn-ghost"
                  onClick={() => setPreviewPdf(null)}
                  aria-label={isAr ? 'إغلاق' : 'Close'}
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <iframe
              src={previewPdf.url}
              title={previewPdf.title || 'PDF'}
              style={{ width: '100%', height: '78vh', border: 'none', display: 'block', backgroundColor: '#ffffff' }}
            />
          </div>
        </div>
      )}

      <EditLessonModal
        isOpen={isEditOpen}
        lesson={currentLesson}
        editForm={editForm}
        onChangeForm={(patch) => setEditForm((prev) => ({ ...prev, ...patch }))}
        coursesList={coursesList}
        groupsList={groupsList}
        editMediaFile={editMediaFile}
        onChangeMediaFile={setEditMediaFile}
        editNewPdfs={editNewPdfs}
        onChangeNewPdfs={setEditNewPdfs}
        editNewImages={editNewImages}
        onChangeNewImages={setEditNewImages}
        isSaving={isSavingEdit}
        saveProgress={saveProgress}
        saveError={editError}
        onClearError={() => setEditError('')}
        lang={lang}
        onClose={() => setIsEditOpen(false)}
        onSubmit={handleSaveLessonEdit}
        onDeleteExistingAttachment={handleDeleteAttachment}
      />

      <DeleteLessonModal
        lesson={lessonToDelete}
        isDeleting={isDeleting}
        deleteError={deleteError}
        lang={lang}
        onCancel={() => setLessonToDelete(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
};

export default LessonWorkspace;
