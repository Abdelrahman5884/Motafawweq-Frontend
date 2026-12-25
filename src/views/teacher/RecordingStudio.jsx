import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useSetBreadcrumbs } from '../../context/BreadcrumbContext';
import { teacherApi } from '../../services/teacherApi';
import { MAX_STORAGE_FILE_SIZE_BYTES } from '../../services/storageService';
import { AiCreditMeterCard } from '../../components/billing/AiCreditMeterCard';
import {
  Mic,
  UploadCloud,
  Video,
  Sparkles,
  CheckCircle2,
  FileText,
  Share2,
  Clock,
  Check,
  Lock,
  Crown,
  Loader2,
  AlertCircle,
  X,
  ExternalLink,
  Radio,
} from 'lucide-react';
import {
  StudioLessonConfigCard,
  LiveMicRecorder,
  AudioFileUploader,
  VideoLessonUploader,
  LessonAttachmentsManager,
  RecentStudioLessonsCard,
} from '../../features/teacher/studio';
import '../../features/teacher/studio/RecordingStudio.css';

function formatTimer(secs) {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function extractMediaDurationSeconds(file) {
  return new Promise((resolve) => {
    if (!(file instanceof File || file instanceof Blob)) {
      resolve(0);
      return;
    }
    const isVideo =
      file.type?.startsWith('video/') || /\.(mp4|webm|mov|ogv|mkv|avi)$/i.test(file.name || '');
    const el = document.createElement(isVideo ? 'video' : 'audio');
    const objectUrl = URL.createObjectURL(file);
    let settled = false;

    const cleanup = (val) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(objectUrl);
      el.removeAttribute('src');
      resolve(val);
    };

    const timer = setTimeout(() => cleanup(0), 6000);
    el.preload = 'metadata';
    el.onloadedmetadata = () => {
      clearTimeout(timer);
      const dur = Number.isFinite(el.duration) && el.duration > 0 ? Math.round(el.duration) : 0;
      cleanup(dur);
    };
    el.onerror = () => {
      clearTimeout(timer);
      cleanup(0);
    };
    el.src = objectUrl;
  });
}

export const RecordingStudio = () => {
  const { navigate, teacherPlanTier, teacherPlanQuotas, aiCredits, syncUserProfile } = useAuth();
  const { lang, isRtl } = useLanguage();
  const isAr = lang === 'ar';

  useSetBreadcrumbs([
    {
      labelAr: 'استوديو إعداد الحصص',
      labelEn: 'Recording Studio',
    },
  ]);

  // Media mode: 'mic' | 'audio' | 'video'
  const [mode, setMode] = useState('mic');
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [uploadedAudioFile, setUploadedAudioFile] = useState(null);
  const [recordedMicFile, setRecordedMicFile] = useState(null);
  const [videoData, setVideoData] = useState(null);

  // AI Output Modules Selection (Pro only)
  const [aiFeatures, setAiFeatures] = useState(() => {
    try {
      const saved = sessionStorage.getItem('selectedAIFeatures');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore storage errors
    }
    return {
      speechToText: true,
      conceptGraph: true,
      chapterIndexing: true,
    };
  });

  const [fetchedPlanTier, setFetchedPlanTier] = useState(null);
  const [liveCredits, setLiveCredits] = useState(aiCredits || null);
  const [creditsLoading, setCreditsLoading] = useState(true);
  const [lessonsMeta, setLessonsMeta] = useState(() => ({
    maxLessons: teacherPlanQuotas?.maxLessons ?? null,
    activeLessonsCount: 0,
  }));

  const effectiveCredits = liveCredits || aiCredits || null;
  const remainingCreditsValue = Number(effectiveCredits?.remainingCredits ?? 0);
  const totalBudgetValue = Number(
    effectiveCredits?.totalBudget ??
      Number(effectiveCredits?.planCreditsTotal ?? 0) + Number(effectiveCredits?.extraCreditsBalance ?? 0)
  );
  const isCreditsExhausted =
    !effectiveCredits || Boolean(effectiveCredits.isExhausted) || remainingCreditsValue <= 0;

  const effectivePlanTier = fetchedPlanTier || effectiveCredits?.planTier || teacherPlanTier || 'free';
  const hasAiAccess = effectivePlanTier === 'plus' || effectivePlanTier === 'pro';
  // Fail-closed: AI is strictly disabled while loading, on Free plan, or at 0 remaining credits.
  const isProPlan = hasAiAccess && !creditsLoading && !isCreditsExhausted;
  const isProAiActive = isProPlan && Object.values(aiFeatures).some(Boolean);

  // Lesson Metadata & Catalogs
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [defaultSubject, setDefaultSubject] = useState('');
  const [defaultGrade, setDefaultGrade] = useState('');
  const [classGroup, setClassGroup] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [availableGroups, setAvailableGroups] = useState([]);
  const [availableCourses, setAvailableCourses] = useState([]);
  const [recentLessons, setRecentLessons] = useState([]);
  const [loadingLessons, setLoadingLessons] = useState(true);

  // Attachments
  const [lessonPdfs, setLessonPdfs] = useState([]);
  const [lessonImages, setLessonImages] = useState([]);

  // Submission & Feedback state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadStatusText, setUploadStatusText] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [studioError, setStudioError] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const toastTimerRef = useRef(null);
  const draftLessonUuidRef = useRef(null);

  const showToast = useCallback((msg) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToastMessage(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage('');
      toastTimerRef.current = null;
    }, 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Load groups, courses, settings, and recent studio lessons on mount
  useEffect(() => {
    let mounted = true;
    const params = new URLSearchParams(window.location.search);
    const courseFromQuery = params.get('courseId') || '';

    Promise.allSettled([
      teacherApi.groups.list(),
      teacherApi.courses.list(),
      teacherApi.settings.get(),
      teacherApi.studio.listLessons(),
      teacherApi.billing.getCredits(),
    ]).then(([groupsRes, coursesRes, settingsRes, lessonsRes, creditsRes]) => {
      if (!mounted) return;

      if (groupsRes.status === 'fulfilled' && Array.isArray(groupsRes.value?.data)) {
        setAvailableGroups(groupsRes.value.data);
      }

      if (coursesRes.status === 'fulfilled' && Array.isArray(coursesRes.value?.data)) {
        const crses = coursesRes.value.data;
        setAvailableCourses(crses);
        if (courseFromQuery) {
          setSelectedCourseId(courseFromQuery);
        } else if (crses.length > 0) {
          setSelectedCourseId((prev) => prev || crses[0].uuid || crses[0].id || '');
        }
      }

      if (settingsRes.status === 'fulfilled' && settingsRes.value?.data) {
        const s = settingsRes.value.data;
        if (s.planTier) setFetchedPlanTier(s.planTier);
        if (s.subjectAr || s.subjectEn) {
          setDefaultSubject(s.subjectAr || s.subjectEn);
        }
        const catalog = Array.isArray(s.stagesCatalog) ? s.stagesCatalog : [];
        const taught = Array.isArray(s.stagesTaught) ? s.stagesTaught : [];
        const firstStage = taught[0]
          ? catalog.find((c) => c.id === taught[0] || c.nameAr === taught[0] || c.nameEn === taught[0])?.nameAr || taught[0]
          : catalog[0]?.nameAr || '';
        if (firstStage) setDefaultGrade(firstStage);
      }

      if (lessonsRes.status === 'fulfilled' && Array.isArray(lessonsRes.value?.data)) {
        const list = lessonsRes.value.data;
        setRecentLessons(list);
        if (lessonsRes.value?.meta) {
          setLessonsMeta({
            maxLessons: lessonsRes.value.meta.maxLessons ?? null,
            activeLessonsCount: Number(lessonsRes.value.meta.activeLessonsCount ?? list.length),
          });
          if (lessonsRes.value.meta.planTier) {
            setFetchedPlanTier(lessonsRes.value.meta.planTier);
          }
        }
      }

      const freshCredits =
        (creditsRes.status === 'fulfilled' ? creditsRes.value?.data : null) ||
        (lessonsRes.status === 'fulfilled' ? lessonsRes.value?.meta?.aiCredits : null);
      if (freshCredits) {
        setLiveCredits(freshCredits);
        syncUserProfile?.({ ai_credits: freshCredits });
      }
      setCreditsLoading(false);
      setLoadingLessons(false);
    });

    return () => {
      mounted = false;
    };
  }, [syncUserProfile]);

  // Derive active subject & grade from selected course (falling back to teacher profile)
  const selectedCourse = useMemo(
    () => availableCourses.find((c) => (c.uuid || c.id) === selectedCourseId) || null,
    [availableCourses, selectedCourseId]
  );

  const effectiveSubject = selectedCourse?.subjectAr || selectedCourse?.subject || defaultSubject || '';
  const effectiveGrade = selectedCourse?.gradeAr || selectedCourse?.grade || defaultGrade || '';

  const effectiveMaxLessons =
    lessonsMeta.maxLessons !== undefined ? lessonsMeta.maxLessons : (teacherPlanQuotas?.maxLessons ?? null);
  const currentLessonsCount = recentLessons.length;
  const isLessonQuotaReached = effectiveMaxLessons !== null && currentLessonsCount >= effectiveMaxLessons;

  // Live recording timer
  useEffect(() => {
    if (!isRecording || isPaused) return undefined;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isRecording, isPaused]);

  const handleToggleAIFeature = (key) => {
    if (!isProPlan) return;
    setAiFeatures((prev) => {
      const count = Object.values(prev).filter(Boolean).length;
      if (prev[key] && count <= 1) return prev;
      const next = { ...prev, [key]: !prev[key] };
      try {
        sessionStorage.setItem('selectedAIFeatures', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const uploadAttachmentsSequentially = async (lessonUuid) => {
    const failedNames = [];
    const totalAttachments =
      lessonPdfs.filter((p) => p.fileObj).length + lessonImages.filter((i) => i.fileObj).length;
    if (totalAttachments === 0) return failedNames;

    let completed = 0;

    for (const pdf of lessonPdfs) {
      if (!pdf.fileObj) continue;
      setUploadStatusText(
        isAr
          ? `جاري رفع ملزمة PDF (${completed + 1} من ${totalAttachments})...`
          : `Uploading PDF (${completed + 1} of ${totalAttachments})...`
      );
      try {
        await teacherApi.studio.uploadPdf(lessonUuid, pdf.fileObj, pdf.title || pdf.fileName, null);
      } catch {
        failedNames.push(pdf.fileName);
      }
      completed += 1;
      setUploadProgress(Math.min(99, 75 + Math.round((completed / totalAttachments) * 24)));
    }

    for (let idx = 0; idx < lessonImages.length; idx += 1) {
      const img = lessonImages[idx];
      if (!img.fileObj) continue;
      setUploadStatusText(
        isAr
          ? `جاري رفع صورة السبورة #${idx + 1} (${completed + 1} من ${totalAttachments})...`
          : `Uploading whiteboard #${idx + 1} (${completed + 1} of ${totalAttachments})...`
      );
      try {
        await teacherApi.studio.uploadImage(lessonUuid, img.fileObj, {
          titleAr: img.title || img.fileName,
          captionAr: img.caption || '',
          order: idx + 1,
        });
      } catch {
        failedNames.push(img.fileName);
      }
      completed += 1;
      setUploadProgress(Math.min(99, 75 + Math.round((completed / totalAttachments) * 24)));
    }

    return failedNames;
  };

  const submitLessonAndUpload = async ({
    mediaMode,
    mediaFile = null,
    embedUrl = '',
    isYoutube = false,
    durationSeconds = 0,
    defaultTitle,
  }) => {
    if (isSubmitting) return;
    setStudioError('');

    if (isLessonQuotaReached && !draftLessonUuidRef.current) {
      setStudioError(
        isAr
          ? `وصلت للحد الأقصى للباقة المجانية (${effectiveMaxLessons} حصص). اشترك في باقة المعلم بلس (199 ج.م/شهر • 150 كريدت AI) لرفع حصص غير محدودة.`
          : `You reached the Free plan lesson limit (${effectiveMaxLessons} lessons). Subscribe to Teacher Plus for unlimited lessons.`
      );
      return;
    }

    if (!selectedCourseId) {
      setStudioError(
        isAr
          ? 'يرجى اختيار مقرر دراسي أولاً قبل نشر الحصة.'
          : 'Please select a target course before publishing the lesson.'
      );
      return;
    }

    const resolvedTitle = title.trim() || defaultTitle;
    if (resolvedTitle.length < 3) {
      setStudioError(
        isAr
          ? 'يرجى إدخال عنوان الحصة (3 أحرف على الأقل).'
          : 'Please enter a lesson title (at least 3 characters).'
      );
      return;
    }

    if (mediaFile && mediaFile.size > MAX_STORAGE_FILE_SIZE_BYTES) {
      setStudioError(
        isAr
          ? 'حجم ملف الوسائط يتجاوز 50 ميجابايت (الحد الأقصى للتخزين السحابي).'
          : 'Media file exceeds the 50 MB cloud upload limit.'
      );
      return;
    }

    setIsSubmitting(true);
    setUploadProgress(5);
    setUploadStatusText(isAr ? 'جاري حفظ بيانات الحصة...' : 'Saving lesson metadata...');

    const effectiveAiFeatures = isProPlan
      ? aiFeatures
      : { speechToText: false, conceptGraph: false, chapterIndexing: false };

    try {
      sessionStorage.setItem('selectedAIFeatures', JSON.stringify(effectiveAiFeatures));
    } catch {
      // ignore
    }

    let finalLessonUuid = null;

    try {
      let resolvedDurationSeconds = Number(durationSeconds) > 0 ? Math.round(Number(durationSeconds)) : 0;
      if (mediaFile && resolvedDurationSeconds === 0) {
        const extracted = await extractMediaDurationSeconds(mediaFile);
        if (extracted > 0) resolvedDurationSeconds = extracted;
      }

      const lessonPayload = {
        title_ar: resolvedTitle,
        description_ar: description.trim(),
        subject_ar: effectiveSubject || undefined,
        grade_ar: effectiveGrade || undefined,
        course_uuid: selectedCourseId || undefined,
        target_group_code: classGroup || undefined,
        media_mode: mediaMode,
        embed_url: embedUrl || undefined,
        is_youtube: isYoutube,
        duration_seconds: resolvedDurationSeconds,
        ai_features_requested: effectiveAiFeatures,
      };

      // Reuse draft lesson UUID if retrying after an interrupted upload
      let lessonUuid = draftLessonUuidRef.current;
      if (lessonUuid) {
        await teacherApi.studio.updateLesson(lessonUuid, lessonPayload);
      } else {
        const res = await teacherApi.studio.createLesson(lessonPayload);
        lessonUuid = res?.data?.uuid || res?.data?.id;
        if (!lessonUuid) {
          throw new Error(isAr ? 'تعذر إنشاء الحصة على الخادم.' : 'Failed to create lesson on server.');
        }
        draftLessonUuidRef.current = lessonUuid;
      }

      setUploadProgress(20);
      sessionStorage.setItem('currentLessonUuid', lessonUuid);

      // Step 2: Upload Media (Direct Presigned PUT with server fallback)
      if (mediaFile) {
        setUploadStatusText(isAr ? 'جاري رفع ملف الحصة إلى السحابة (0%)...' : 'Uploading media to cloud (0%)...');
        try {
          await teacherApi.studio.uploadMediaDirect(lessonUuid, mediaFile, {
            durationSeconds: resolvedDurationSeconds,
            onProgress: (pct) => {
              setUploadProgress(20 + Math.round((pct / 100) * 55));
              setUploadStatusText(
                isAr
                  ? `جاري رفع ملف الحصة إلى السحابة (${pct}%)...`
                  : `Uploading media to cloud (${pct}%)...`
              );
            },
          });
        } catch {
          setUploadStatusText(isAr ? 'جاري رفع ملف الحصة عبر الخادم...' : 'Uploading media via server...');
          await teacherApi.studio.uploadMedia(lessonUuid, mediaFile, {
            mode: mediaMode,
            duration_seconds: resolvedDurationSeconds,
            onProgress: (pct) => {
              setUploadProgress(20 + Math.round((pct / 100) * 55));
              setUploadStatusText(
                isAr
                  ? `جاري رفع ملف الحصة عبر الخادم (${pct}%)...`
                  : `Uploading media via server (${pct}%)...`
              );
            },
          });
        }
      }

      setUploadProgress(75);

      // Step 3: Upload PDFs & Ordered Whiteboard Images
      const failedAttachments = await uploadAttachmentsSequentially(lessonUuid);
      if (failedAttachments.length > 0) {
        throw new Error(
          isAr
            ? `تم حفظ الحصة ولكن تعذر رفع المرفقات التالية: ${failedAttachments.join('، ')}. يمكنك المحاولة مجدداً.`
            : `Lesson saved, but failed to upload: ${failedAttachments.join(', ')}.`
        );
      }

      setUploadProgress(100);
      draftLessonUuidRef.current = null;
      finalLessonUuid = lessonUuid;
    } catch (err) {
      setStudioError(
        err?.message ||
          (isAr ? 'حدث خطأ أثناء رفع وحفظ الحصة. يرجى المحاولة مرة أخرى.' : 'Failed to upload lesson. Please try again.')
      );
    } finally {
      setIsSubmitting(false);
      setUploadStatusText('');
      setUploadProgress(0);

      if (finalLessonUuid) {
        const hasAiSource = Boolean(
          mediaFile || embedUrl || lessonPdfs.length > 0 || lessonImages.length > 0
        );
        const target =
          isProAiActive && hasAiSource
            ? `/teacher/processing?lesson=${encodeURIComponent(finalLessonUuid)}`
            : `/teacher/workspace?lesson=${encodeURIComponent(finalLessonUuid)}`;
        navigate(target);
      }
    }
  };

  const handleFinalSubmitAll = async () => {
    setStudioError('');
    if (isRecording) {
      setStudioError(
        isAr
          ? 'يرجى إيقاف التسجيل الصوتي أولاً قبل حفظ ونشر الحصة.'
          : 'Please stop the live microphone recording before publishing.'
      );
      return;
    }

    const audioUploadRaw = uploadedAudioFile?.rawFile || null;
    const videoFile = videoData?.type === 'file' ? videoData.file : null;
    const rawUrl = videoData?.type === 'url' ? videoData.url || '' : '';
    const safeEmbedUrl = rawUrl.startsWith('https://') ? rawUrl : '';

    let mediaMode = 'audio';
    let mediaFile = null;
    let durationSeconds = 0;

    if (mode === 'video' && (videoFile || safeEmbedUrl)) {
      mediaMode = safeEmbedUrl ? 'embed' : 'video';
      mediaFile = videoFile;
      durationSeconds = videoData?.durationSeconds || 0;
    } else if (mode === 'audio' && audioUploadRaw) {
      mediaMode = 'audio';
      mediaFile = audioUploadRaw;
    } else if (recordedMicFile) {
      mediaMode = 'audio';
      mediaFile = recordedMicFile;
      durationSeconds = elapsedSeconds || 0;
    } else if (audioUploadRaw) {
      mediaMode = 'audio';
      mediaFile = audioUploadRaw;
    } else if (videoFile || safeEmbedUrl) {
      mediaMode = safeEmbedUrl ? 'embed' : 'video';
      mediaFile = videoFile;
      durationSeconds = videoData?.durationSeconds || 0;
    }

    await submitLessonAndUpload({
      mediaMode,
      mediaFile,
      embedUrl: safeEmbedUrl,
      isYoutube: Boolean(videoData?.isYoutube),
      durationSeconds,
      defaultTitle: isAr ? 'حصة دراسية جديدة' : 'New Lesson',
    });
  };

  const handleDeleteRecentLesson = async (lessonId) => {
    setStudioError('');
    try {
      await teacherApi.studio.deleteLesson(lessonId);
      setRecentLessons((prev) => prev.filter((l) => (l.id || l.uuid) !== lessonId));
      showToast(isAr ? 'تم حذف الحصة بنجاح.' : 'Lesson deleted successfully.');
    } catch (err) {
      setStudioError(err?.message || (isAr ? 'تعذر حذف الحصة.' : 'Failed to delete lesson.'));
    }
  };

  // Readiness indicators for the Publish Dock
  const hasAnyMedia = Boolean(recordedMicFile || uploadedAudioFile || videoData);
  const hasAnyAttachments = lessonPdfs.length > 0 || lessonImages.length > 0;
  const hasAnySource = hasAnyMedia || hasAnyAttachments;
  const mediaSummaryLabel = recordedMicFile
    ? isAr
      ? `تسجيل ميكروفون (${formatTimer(elapsedSeconds)})`
      : `Mic recording (${formatTimer(elapsedSeconds)})`
    : uploadedAudioFile
      ? isAr
        ? 'ملف صوتي مرفق'
        : 'Audio file attached'
      : videoData
        ? videoData.type === 'url'
          ? isAr
            ? 'رابط فيديو مضمّن'
            : 'Video link embedded'
          : isAr
            ? 'ملف فيديو مرفق'
            : 'Video file attached'
        : hasAnyAttachments
          ? isAr
            ? 'ملازم وصور سبورة فقط'
            : 'PDFs / Whiteboards only'
          : isAr
            ? 'لم يُرفق محتوى بعد'
            : 'No media or files yet';

  return (
    <div
      className="rs-root"
      style={{
        fontFamily: isRtl ? 'var(--font-arabic)' : 'inherit',
        direction: isRtl ? 'rtl' : 'ltr',
      }}
    >
      {/* Toast */}
      {toastMessage && (
        <div role="status" aria-live="polite" className="rs-toast">
          <CheckCircle2 size={16} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Compact Top Command Strip */}
      <header className="rs-topbar">
        <div style={{ minWidth: 0 }}>
          <h1 className="rs-topbar-title">
            {isAr ? 'استوديو إعداد ورفع الحصص' : 'Lesson Recording Studio'}
          </h1>
          <div className="rs-topbar-meta rs-tabular">
            <span>
              {isAr
                ? 'سجل صوتك أو ارفع فيديو وملفات PDF وصور السبورة في مكان واحد'
                : 'Record live audio or upload video, PDF booklets, and whiteboard photos'}
            </span>
            {effectiveMaxLessons !== null && (
              <>
                <span className="rs-dot-sep" aria-hidden="true" />
                <span className={`rs-quota-pill${isLessonQuotaReached ? ' is-warning' : ''}`}>
                  {isAr
                    ? `رصيد الحصص: ${currentLessonsCount} / ${effectiveMaxLessons}`
                    : `Quota: ${currentLessonsCount} / ${effectiveMaxLessons}`}
                </span>
              </>
            )}
          </div>
        </div>

        <button
          type="button"
          className="rs-btn"
          onClick={() => navigate('/teacher/workspace')}
        >
          <ExternalLink size={14} />
          <span>{isAr ? 'مكتبة الحصص' : 'Lesson Library'}</span>
        </button>
      </header>

      {/* Live AI Credit Meter Strip (Always visible so remaining credits are transparent) */}
      <div style={{ marginBottom: '14px' }}>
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
            <Loader2 size={15} className="rs-spin" />
            <span>{isAr ? 'جاري التحقق من رصيد كريدت الذكاء الاصطناعي...' : 'Checking live AI credits balance...'}</span>
          </div>
        )}
      </div>

      {/* Free Plan Quota Banner */}
      {isLessonQuotaReached && (
        <div className="rs-banner is-warning" role="alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: '1 1 320px' }}>
            <Lock size={16} style={{ flexShrink: 0 }} />
            <span>
              {isAr
                ? `وصلت للحد الأقصى للباقة المجانية (${effectiveMaxLessons} حصص). اشترك في المعلم بلس (199 ج.م/شهر • 150 كريدت AI) لحصص غير محدودة، أو برو (299 ج.م/شهر • 300 كريدت AI).`
                : `Free plan limit reached (${effectiveMaxLessons} lessons). Upgrade to Teacher Plus (199 EGP/mo • 150 AI cr) or Pro (299 EGP/mo • 300 AI cr).`}
            </span>
          </div>
          <button
            type="button"
            className="rs-btn rs-btn-sm rs-btn-primary"
            onClick={() => navigate('/teacher/billing?plan=plus')}
          >
            <Crown size={13} />
            <span>{isAr ? 'ترقية الباقة' : 'Upgrade Plan'}</span>
          </button>
        </div>
      )}

      {/* Global Inline Error Banner */}
      {studioError && (
        <div className="rs-banner is-error" role="alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{studioError}</span>
          </div>
          <button
            type="button"
            className="rs-btn rs-btn-icon-sm rs-btn-ghost"
            onClick={() => setStudioError('')}
            aria-label={isAr ? 'إغلاق التنبيه' : 'Dismiss error'}
            style={{ color: 'var(--danger)' }}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Unified Two-Pane Studio Console */}
      <div className="rs-workbench">
        {/* Primary Creation Canvas: Media Capture + Attachments */}
        <div className="rs-canvas">
          {/* Media Input Section */}
          <section className="rs-section" aria-label={isAr ? 'وسائط الحصة' : 'Lesson Media'}>
            <div className="rs-section-head">
              <div>
                <h2 className="rs-section-title">
                  <Radio size={16} style={{ color: 'var(--primary)' }} />
                  <span>{isAr ? 'تسجيل أو رفع شرح الحصة' : 'Record or Upload Lesson Media'}</span>
                </h2>
                <p className="rs-section-sub">
                  {isAr
                    ? 'اختياري إذا كنت ستنشر الحصة بملازم PDF أو صور السبورة فقط.'
                    : 'Optional if you are publishing with PDF booklets or whiteboard photos only.'}
                </p>
              </div>
            </div>

            {/* 3-Way Mode Switcher */}
            <div className="rs-mode-tabs" role="tablist" aria-label={isAr ? 'طريقة إضافة الشرح' : 'Media source'}>
              {[
                {
                  id: 'mic',
                  icon: Mic,
                  labelAr: 'تسجيل بالميكروفون',
                  labelEn: 'Live Mic',
                  hasSource: Boolean(recordedMicFile || isRecording),
                },
                {
                  id: 'audio',
                  icon: UploadCloud,
                  labelAr: 'رفع ملف صوتي',
                  labelEn: 'Upload Audio',
                  hasSource: Boolean(uploadedAudioFile),
                },
                {
                  id: 'video',
                  icon: Video,
                  labelAr: 'فيديو / يوتيوب',
                  labelEn: 'Video / Link',
                  hasSource: Boolean(videoData),
                },
              ].map((tab) => {
                const TabIcon = tab.icon;
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`rs-mode-tab${active ? ' is-active' : ''}`}
                    onClick={() => setMode(tab.id)}
                  >
                    <TabIcon size={15} />
                    <span>{isAr ? tab.labelAr : tab.labelEn}</span>
                    {tab.hasSource && <span className="rs-mode-ready-dot" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>

            {mode === 'mic' && (
              <LiveMicRecorder
                isRecording={isRecording}
                isPaused={isPaused}
                elapsedSeconds={elapsedSeconds}
                formatTime={formatTimer}
                lang={lang}
                recordedFile={recordedMicFile}
                onStartRecording={() => {
                  setIsRecording(true);
                  setIsPaused(false);
                }}
                onPauseRecording={() => setIsPaused((p) => !p)}
                onResetTimer={() => setElapsedSeconds(0)}
                onRecordedFileReady={(file) => {
                  setIsRecording(false);
                  setIsPaused(false);
                  setRecordedMicFile(file || null);
                }}
              />
            )}

            {mode === 'audio' && (
              <AudioFileUploader
                uploadedFile={uploadedAudioFile}
                lang={lang}
                isSubmitting={isSubmitting}
                onSelectFile={setUploadedAudioFile}
              />
            )}

            {mode === 'video' && (
              <VideoLessonUploader
                videoData={videoData}
                setVideoData={setVideoData}
                lang={lang}
                isRtl={isRtl}
                isSubmitting={isSubmitting}
              />
            )}
          </section>

          {/* Attachments Section (PDFs & Ordered Whiteboards) */}
          <LessonAttachmentsManager
            pdfs={lessonPdfs}
            setPdfs={setLessonPdfs}
            images={lessonImages}
            setImages={setLessonImages}
            lang={lang}
          />
        </div>

        {/* Inspector Rail: Lesson Metadata + AI Modules + Single Publish Dock */}
        <aside className="rs-rail" aria-label={isAr ? 'إعدادات الحصة والنشر' : 'Lesson settings and publish'}>
          <StudioLessonConfigCard
            title={title}
            setTitle={setTitle}
            description={description}
            setDescription={setDescription}
            classGroup={classGroup}
            setClassGroup={setClassGroup}
            groups={availableGroups}
            courses={availableCourses}
            selectedCourseId={selectedCourseId}
            setSelectedCourseId={setSelectedCourseId}
            subject={effectiveSubject}
            grade={effectiveGrade}
            lang={lang}
            onCreateCourse={() => navigate('/teacher/courses')}
          />

          {/* AI Output Capabilities */}
          <section className="rs-rail-section" aria-label={isAr ? 'مخرجات الذكاء الاصطناعي' : 'AI Output Capabilities'}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                marginBottom: '6px',
                flexWrap: 'wrap',
              }}
            >
              <h2 className="rs-rail-title">
                <Sparkles size={15} style={{ color: 'var(--primary)' }} />
                <span>{isAr ? 'مخرجات الذكاء الاصطناعي' : 'AI Automation'}</span>
              </h2>

              <span
                className="rs-tabular"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '3px 9px',
                  borderRadius: '999px',
                  fontSize: '11px',
                  fontWeight: 900,
                  backgroundColor: isCreditsExhausted
                    ? 'rgba(220, 38, 38, 0.12)'
                    : 'rgba(21, 136, 199, 0.12)',
                  color: isCreditsExhausted ? '#DC2626' : 'var(--primary)',
                  border: `1px solid ${isCreditsExhausted ? 'rgba(220, 38, 38, 0.35)' : 'rgba(21, 136, 199, 0.25)'}`,
                }}
              >
                {creditsLoading
                  ? isAr
                    ? 'جاري التحقق...'
                    : 'Checking...'
                  : isAr
                    ? `متبقي لك: ${Number.isInteger(remainingCreditsValue) ? remainingCreditsValue : remainingCreditsValue.toFixed(2).replace(/\.?0+$/, '')}${totalBudgetValue > 0 ? ` / ${totalBudgetValue}` : ''} كريدت`
                    : `Left: ${Number.isInteger(remainingCreditsValue) ? remainingCreditsValue : remainingCreditsValue.toFixed(2).replace(/\.?0+$/, '')}${totalBudgetValue > 0 ? ` / ${totalBudgetValue}` : ''} cr`}
              </span>

              {!isProPlan && !creditsLoading && (
                <button
                  type="button"
                  className="rs-btn rs-btn-sm rs-btn-warning"
                  style={{ height: '26px', padding: '0 9px', fontSize: '11px' }}
                  onClick={() => navigate(hasAiAccess ? '/teacher/billing?topup=1' : '/teacher/billing?plan=plus')}
                >
                  <Crown size={11} />
                  <span>{isAr ? (hasAiAccess ? 'شحن كريدت الآن' : 'ترقية إلى Plus') : (hasAiAccess ? 'Top Up Credits' : 'Upgrade Plus')}</span>
                </button>
              )}
            </div>

            <p style={{ margin: '0 0 12px', fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {creditsLoading
                ? isAr
                  ? 'جاري التحقق من رصيدك قبل تفعيل أدوات الذكاء الاصطناعي...'
                  : 'Verifying your live AI credit balance...'
                : !isProPlan
                  ? isAr
                    ? hasAiAccess
                      ? 'رصيدك الحالي 0 كريدت — لا يمكن تشغيل أي أداة AI بدون كريدت. اشحن كريدت إضافي للمتابعة أو انشر الحصة بدون AI.'
                      : 'الشرح الذكي وخريطة المفاهيم وفهرسة الفصول تعمل بالكريدت — متاحة في بلس (150 كريدت) وبرو (300 كريدت).'
                    : hasAiAccess
                      ? '0 AI credits remaining — AI actions are locked until you top up credits. You can still publish without AI.'
                      : 'AI tutor notes, concept maps, and chapters use AI credits (Plus 150 cr / Pro 300 cr).'
                  : isAr
                    ? 'يعمل تلقائياً على الصوت والفيديو وصور السبورة وملفات PDF ويُخصم من رصيدك.'
                    : 'Runs automatically on audio, video, PDFs, and whiteboard photos using your credit balance.'}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', opacity: isProPlan ? 1 : 0.55 }}>
              {[
                {
                  key: 'speechToText',
                  icon: FileText,
                  titleAr: 'الشرح الذكي واستخراج النص',
                  titleEn: 'AI Tutor & Text Extraction',
                  descAr: 'تفريغ الصوت أو قراءة الصور وPDF وتوليد شرح منظم للطالب.',
                  descEn: 'Transcribe audio or OCR files & generate structured tutor notes.',
                },
                {
                  key: 'conceptGraph',
                  icon: Share2,
                  titleAr: 'خريطة المفاهيم التفاعلية',
                  titleEn: 'Interactive Concept Map',
                  descAr: 'شجرة مفاهيم مترابطة لتسهيل المراجعة السريعة.',
                  descEn: 'Hierarchical concept tree for rapid revision.',
                },
                {
                  key: 'chapterIndexing',
                  icon: Clock,
                  titleAr: 'فهرسة الفصول والمحاور',
                  titleEn: 'Smart Chapter Indexing',
                  descAr: 'تقسيم الحصة إلى فصول وعناوين للقفز السريع.',
                  descEn: 'Automatic topic chapters & timestamps.',
                },
              ].map((item) => {
                const Icon = item.icon;
                const active = Boolean(isProPlan && aiFeatures[item.key]);
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="checkbox"
                    aria-checked={active}
                    disabled={!isProPlan}
                    className={`rs-ai-option${active ? ' is-active' : ''}`}
                    onClick={() => handleToggleAIFeature(item.key)}
                  >
                    <span className="rs-check-box" aria-hidden="true">
                      {active && <Check size={12} strokeWidth={3} />}
                    </span>
                    <Icon size={15} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: '2px' }} />
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', fontSize: '12.5px', fontWeight: 800, color: 'var(--text-primary)' }}>
                        {isAr ? item.titleAr : item.titleEn}
                      </span>
                      <span style={{ display: 'block', fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '2px', lineHeight: 1.45 }}>
                        {isAr ? item.descAr : item.descEn}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Single Authoritative Publish Dock */}
          <div className="rs-publish-dock">
            <div className="rs-checklist rs-tabular">
              <div className="rs-check-row">
                <span className="rs-check-row-start">
                  <span className={`rs-check-dot${selectedCourseId ? ' is-ready' : ''}`} />
                  <span>{isAr ? 'المقرر الدراسي' : 'Target Course'}</span>
                </span>
                <span style={{ color: selectedCourseId ? 'var(--text-primary)' : 'var(--danger)', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '170px' }}>
                  {selectedCourse
                    ? isAr
                      ? selectedCourse.titleAr || selectedCourse.title
                      : selectedCourse.titleEn || selectedCourse.title
                    : isAr
                      ? 'مطلوب'
                      : 'Required'}
                </span>
              </div>

              <div className="rs-check-row">
                <span className="rs-check-row-start">
                  <span className={`rs-check-dot${hasAnySource ? ' is-ready' : ''}`} />
                  <span>{isAr ? 'محتوى الحصة' : 'Lesson Content'}</span>
                </span>
                <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{mediaSummaryLabel}</span>
              </div>

              {hasAnyAttachments && (
                <div className="rs-check-row">
                  <span className="rs-check-row-start">
                    <span className="rs-check-dot is-ready" />
                    <span>{isAr ? 'المرفقات' : 'Attachments'}</span>
                  </span>
                  <span style={{ color: 'var(--primary)', fontWeight: 700 }}>
                    {lessonPdfs.length} PDF · {lessonImages.length} {isAr ? 'سبورة' : 'boards'}
                  </span>
                </div>
              )}
            </div>

            {isLessonQuotaReached ? (
              <button
                type="button"
                className="rs-btn rs-btn-lg rs-btn-warning"
                style={{ width: '100%' }}
                onClick={() => navigate('/teacher/billing?plan=plus')}
              >
                <Lock size={15} />
                <span>{isAr ? 'ترقية إلى Plus لرفع المزيد' : 'Upgrade to Plus'}</span>
              </button>
            ) : (
              <button
                type="button"
                className="rs-btn rs-btn-lg rs-btn-primary"
                style={{ width: '100%' }}
                disabled={isSubmitting || isRecording}
                onClick={handleFinalSubmitAll}
              >
                {isSubmitting ? (
                  <Loader2 size={17} className="rs-spin" />
                ) : isProAiActive && hasAnySource ? (
                  <Sparkles size={17} />
                ) : (
                  <CheckCircle2 size={17} />
                )}
                <span>
                  {isProAiActive && hasAnySource
                    ? isAr
                      ? 'حفظ الحصة وبدء التحليل بالذكاء'
                      : 'Publish & Run AI Analysis'
                    : isAr
                      ? 'حفظ ونشر الحصة ومرفقاتها'
                      : 'Save & Publish Lesson'}
                </span>
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* Recent Uploaded Lessons */}
      <RecentStudioLessonsCard
        lessons={recentLessons}
        isLoading={loadingLessons}
        lang={lang}
        onOpenWorkspace={(lessonId) =>
          navigate(lessonId ? `/teacher/workspace?lesson=${encodeURIComponent(lessonId)}` : '/teacher/workspace')
        }
        onDeleteLesson={handleDeleteRecentLesson}
      />

      {/* Upload Progress Overlay */}
      {isSubmitting && (
        <div className="rs-overlay" role="dialog" aria-modal="true" aria-label={isAr ? 'جاري رفع الحصة' : 'Uploading lesson'}>
          <div className="rs-modal-surface" style={{ maxWidth: '390px', padding: '26px 28px', textAlign: 'center' }}>
            <Loader2 size={32} className="rs-spin" style={{ color: 'var(--primary)', margin: '0 auto 12px' }} />
            <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '4px' }}>
              {uploadStatusText || (isAr ? 'جاري رفع ملفات الحصة...' : 'Uploading lesson files...')}
            </div>
            <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              {isAr ? 'يرجى الانتظار حتى يكتمل الحفظ السحابي.' : 'Please wait until cloud upload completes.'}
            </div>
            <div className="rs-progress-track">
              <div className="rs-progress-fill" style={{ width: `${Math.max(6, uploadProgress)}%` }} />
            </div>
            <div className="rs-tabular" style={{ marginTop: '8px', fontSize: '12px', fontWeight: 800, color: 'var(--primary)' }}>
              {uploadProgress}%
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecordingStudio;
