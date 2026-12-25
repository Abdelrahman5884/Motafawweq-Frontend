import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { useSetBreadcrumbs } from '../../context/BreadcrumbContext';
import { studentApi } from '../../services/studentApi';
import { NotebookMindMapCanvas } from '../../components/knowledge-map/NotebookMindMapCanvas';
import { QuizAttemptReviewModal } from '../../components/student/QuizAttemptReviewModal';
import { AiCreditMeterCard } from '../../components/billing/AiCreditMeterCard';
import {
  Sparkles,
  Brain,
  BookOpen,
  Layers,
  CheckCircle2,
  FolderCheck,
  PlayCircle,
  Loader2,
  RefreshCw,
  Image as ImageIcon,
  Award,
  Eye,
  ArrowRight,
  ArrowLeft,
  Calendar,
  Clock,
  Plus,
  FolderPlus,
  Folder,
} from 'lucide-react';
import {
  LectureRecorderUploader,
  LectureMiniPlayer,
  LectureTranscriptTab,
  LectureTopicsTab,
  LectureAttachmentsTab,
  StudentAiCourseModal,
} from '../../features/student/smart-lecture';
import '../../features/student/smart-lecture/smart-lecture.css';

function computeStageIndex(lectureData, selectedOutputs) {
  const activeStages = [
    'extract',
    ...(selectedOutputs.includes('transcript') ? ['transcript'] : []),
    ...(selectedOutputs.includes('topics') ? ['topics'] : []),
    ...(selectedOutputs.includes('graph') ? ['graph'] : []),
    ...(selectedOutputs.includes('quiz') ? ['quiz'] : []),
  ];

  const overallStatus = lectureData?.overallStatus;
  if (overallStatus === 'completed') return activeStages.length;

  const phase = lectureData?.activePhase;
  const stage = lectureData?.activeStage || '';

  if (phase === 'stt') {
    const idx = activeStages.indexOf('transcript');
    return idx >= 0 ? idx : 1;
  }

  if (phase === 'analysis') {
    if (stage === 'polishing_transcript' || stage === 'generating_explanation') {
      const idx = activeStages.indexOf('transcript');
      if (idx >= 0) return idx;
    }
    if (stage === 'generating_chapters') {
      const idx = activeStages.indexOf('topics');
      if (idx >= 0) return idx;
    }
    if (stage === 'generating_concept_graph') {
      const idx = activeStages.indexOf('graph');
      if (idx >= 0) return idx;
    }
    if (stage === 'generating_quiz') {
      const idx = activeStages.indexOf('quiz');
      if (idx >= 0) return idx;
    }
    return Math.max(1, activeStages.length - 1);
  }

  return 0;
}

const formatSecs = (s) => {
  const safe = Math.max(0, Math.floor(Number(s || 0)));
  const m = Math.floor(safe / 60).toString().padStart(2, '0');
  const sec = (safe % 60).toString().padStart(2, '0');
  return `${m}:${sec}`;
};

export const StudentSmartLectureView = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedLectureId = searchParams.get('lecture') || '';
  const requestedCourseId = searchParams.get('course') || '';
  const { lang, isRtl } = useLanguage();
  const isAr = lang === 'ar';
  const { aiCredits, currentUser, syncUserProfile } = useAuth();
  const [liveAiCredits, setLiveAiCredits] = useState(aiCredits || null);
  const [creditsLoading, setCreditsLoading] = useState(!aiCredits);

  useEffect(() => {
    if (aiCredits) {
      setLiveAiCredits(aiCredits);
      setCreditsLoading(false);
    }
  }, [aiCredits]);

  const refreshLiveCredits = useCallback(async () => {
    try {
      const res = await studentApi.billing.getCredits();
      if (res?.data) {
        setLiveAiCredits(res.data);
        syncUserProfile?.({ ai_credits: res.data });
      }
    } catch {
      // keep fail-closed state
    } finally {
      setCreditsLoading(false);
    }
  }, [syncUserProfile]);

  useEffect(() => {
    refreshLiveCredits();
  }, [refreshLiveCredits]);

  const effectiveCredits = liveAiCredits || aiCredits || null;
  const remainingCredits = Number(effectiveCredits?.remainingCredits ?? 0);
  // Fail closed: block AI actions while unknown/exhausted (0 credits)
  const isCreditsExhausted =
    !creditsLoading &&
    (!effectiveCredits || Boolean(effectiveCredits.isExhausted) || remainingCredits <= 0);
  const creditsExhaustedMsg = isAr
    ? 'رصيدك من الكريدت انتهى (0 كريدت متبقٍ). لا يمكن تشغيل الذكاء الاصطناعي بدون كريدت — اشحن كريدت زيادة من صفحة الباقات.'
    : 'You have 0 AI credits remaining. AI cannot run without credits — add extra credits on your Billing page.';

  const [aiCourses, setAiCourses] = useState([]);
  const [selectedAiCourseId, setSelectedAiCourseId] = useState(requestedCourseId);
  const [courseModalOpen, setCourseModalOpen] = useState(false);

  const [inputMode, setInputMode] = useState('file'); // 'file' | 'mic' | 'url' | 'lesson'
  const [generatedLecture, setGeneratedLecture] = useState(null);
  const [selectedOutputs, setSelectedOutputs] = useState(['graph', 'transcript', 'topics', 'quiz']);
  const [hasGenerated, setHasGenerated] = useState(false);

  // Multi-file queue: supports Video + Audio + Images + PDF/DOCX/PPTX/TXT all together!
  const [attachedFiles, setAttachedFiles] = useState([]);
  const [recordedFile, setRecordedFile] = useState(null);
  const [embedUrl, setEmbedUrl] = useState('');
  const [accessibleLessons, setAccessibleLessons] = useState([]);
  const [selectedLessonId, setSelectedLessonId] = useState('');
  const [language, setLanguage] = useState('mix');

  const [lectureTitle, setLectureTitle] = useState('');
  const [uploadStatus, setUploadStatus] = useState('idle'); // 'idle' | 'uploading' | 'processing' | 'done' | 'failed'
  const [uploadProgress, setUploadProgress] = useState(0);
  const [overallProgress, setOverallProgress] = useState(0);
  const [currentStageIndex, setCurrentStageIndex] = useState(0);
  const [isRegeneratingQuiz, setIsRegeneratingQuiz] = useState(false);
  const [isGeneratingExplanation, setIsGeneratingExplanation] = useState(false);
  const [isAddingAttachments, setIsAddingAttachments] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const stageTimeoutRef = useRef(null);

  const [activeSeconds, setActiveSeconds] = useState(0);
  const [seekNonce, setSeekNonce] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeTab, setActiveTab] = useState('map'); // 'map' | 'transcript' | 'topics' | 'attachments' | 'quiz'

  // Pick first local audio/video file (or mic recording) for instant preview fallback
  const localMediaFile = useMemo(() => {
    if (recordedFile) return recordedFile;
    return (
      attachedFiles.find((f) => {
        const type = (f.type || '').toLowerCase();
        const name = (f.name || '').toLowerCase();
        return type.startsWith('video/') || type.startsWith('audio/') || /\.(mp4|mkv|mov|avi|mp3|wav|m4a|ogg|webm)$/.test(name);
      }) || null
    );
  }, [recordedFile, attachedFiles]);

  const localPreviewUrl = useMemo(
    () => (localMediaFile ? URL.createObjectURL(localMediaFile) : ''),
    [localMediaFile]
  );

  useEffect(() => {
    if (!localPreviewUrl) return undefined;
    return () => URL.revokeObjectURL(localPreviewUrl);
  }, [localPreviewUrl]);

  const userScope = currentUser?.id ? String(currentUser.id) : 'guest';
  const [reviewAttempt, setReviewAttempt] = useState(null);

  const lectureQuizHistory = useMemo(() => {
    const lid = generatedLecture?.id;
    if (!lid) return [];
    try {
      const saved = localStorage.getItem(`mtfq_converted_quiz_results_${userScope}_${lid}`);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [generatedLecture?.id, userScope]);

  const resolvedMediaUrl = generatedLecture?.mediaUrl || localPreviewUrl || '';
  const resolvedMediaType =
    generatedLecture?.mediaType ||
    (localMediaFile?.type?.startsWith('video/') ? 'video' : localMediaFile ? 'audio' : 'document');

  const lesson = {
    titleAr: generatedLecture?.titleAr || '',
    title: generatedLecture?.titleAr || '',
    unitAr: generatedLecture?.subjectAr || '',
    unit: generatedLecture?.subjectAr || '',
    durationFmt: generatedLecture?.duration || '00:00',
    transcript: Array.isArray(generatedLecture?.transcript) ? generatedLecture.transcript : [],
    aiExplanation: generatedLecture?.aiExplanation || null,
    chapters: Array.isArray(generatedLecture?.topics) ? generatedLecture.topics : [],
    notebookMindMap: generatedLecture?.mindmap || null,
    quizQuestions: Array.isArray(generatedLecture?.quizQuestions) ? generatedLecture.quizQuestions : [],
    attachments: Array.isArray(generatedLecture?.attachments) ? generatedLecture.attachments : [],
    summaryAr: generatedLecture?.summaryAr || '',
  };

  const tabLabels = {
    map: { ar: 'الخريطة الذهنية التفاعلية', en: 'Mind Map' },
    transcript: { ar: 'الشرح الذكي للمحاضرة', en: 'AI Lecture Explanation' },
    topics: { ar: 'الفصول والموضوعات', en: 'Chapters & Topics' },
    attachments: { ar: 'الصور والمرفقات', en: 'Images & Attachments' },
    quiz: { ar: 'كويز المحاضرة', en: 'Lecture Quiz' },
  };

  useSetBreadcrumbs(
    tabLabels[activeTab]
      ? [
          {
            labelAr: tabLabels[activeTab].ar,
            labelEn: tabLabels[activeTab].en,
            onClick: () => setActiveTab('map'),
          },
        ]
      : []
  );

  useEffect(() => {
    let mounted = true;
    studentApi.ai
      .listLessons()
      .then((res) => {
        if (mounted && Array.isArray(res?.data)) {
          setAccessibleLessons(res.data);
        }
      })
      .catch(() => {});
    studentApi.aiCourses
      .list()
      .then((res) => {
        if (mounted && Array.isArray(res?.data)) {
          setAiCourses(res.data);
          if (!requestedCourseId && res.data.length > 0) {
            setSelectedAiCourseId((prev) => prev || res.data[0].id);
          }
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (requestedCourseId) {
      setSelectedAiCourseId(requestedCourseId);
    }
  }, [requestedCourseId]);

  const handleSaveAiCourse = async (payload) => {
    const res = await studentApi.aiCourses.create({
      title_ar: payload.title_ar,
      subject_ar: payload.subject_ar,
      description_ar: payload.description_ar,
      color: payload.color,
    });
    if (res?.data) {
      setAiCourses((prev) => [res.data, ...prev]);
      setSelectedAiCourseId(res.data.id);
    }
  };

  const pickBestTab = useCallback((lectureData, outs) => {
    if (outs.includes('graph') && lectureData?.mindmap) {
      setActiveTab('map');
    } else if (outs.includes('transcript') && Array.isArray(lectureData?.transcript) && lectureData.transcript.length > 0) {
      setActiveTab('transcript');
    } else if (outs.includes('topics') && Array.isArray(lectureData?.topics) && lectureData.topics.length > 0) {
      setActiveTab('topics');
    } else if (Array.isArray(lectureData?.attachments) && lectureData.attachments.length > 0) {
      setActiveTab('attachments');
    } else if (outs.includes('quiz')) {
      setActiveTab('quiz');
    }
  }, []);

  const pollUntilComplete = useCallback(async (lectureId, targetOutputs) => {
    let latestData = null;
    for (let attempt = 0; attempt < 240; attempt += 1) {
      await new Promise((r) => {
        stageTimeoutRef.current = window.setTimeout(r, 2000);
      });
      const statusRes = await studentApi.convertedLectures.status(lectureId);
      if (statusRes?.data) {
        latestData = statusRes.data;
        setGeneratedLecture(latestData);
        setOverallProgress(Number(latestData.overallProgress || 0));
        setCurrentStageIndex(computeStageIndex(latestData, targetOutputs));

        const st = latestData.overallStatus;
        if (st === 'completed' || st === 'failed') {
          break;
        }
      }
    }
    return latestData;
  }, []);

  useEffect(() => {
    if (!requestedLectureId) return undefined;
    let mounted = true;

    studentApi.convertedLectures
      .get(requestedLectureId)
      .then(async (res) => {
        if (!mounted || !res?.data) return;
        let data = res.data;
        const outs = Array.isArray(data.outputs) && data.outputs.length > 0 ? data.outputs : ['graph', 'transcript', 'topics'];
        setGeneratedLecture(data);
        setSelectedOutputs(outs);
        setLectureTitle(data.titleAr || '');
        setHasGenerated(true);
        setOverallProgress(Number(data.overallProgress || 100));
        setCurrentStageIndex(computeStageIndex(data, outs));

        if (data.overallStatus === 'processing' || data.overallStatus === 'queued') {
          setUploadStatus('processing');
          const finished = await pollUntilComplete(data.id, outs);
          if (!mounted) return;
          if (finished) data = finished;
        }

        if (data.overallStatus === 'failed') {
          setUploadStatus('failed');
          setErrorMessage(data.error || (isAr ? 'تعذر إتمام معالجة المحاضرة بالذكاء الاصطناعي.' : 'AI processing failed.'));
        } else {
          setUploadStatus('done');
          setErrorMessage('');
          pickBestTab(data, outs);
        }
      })
      .catch((err) => {
        if (mounted) {
          setErrorMessage(err?.message || (isAr ? 'تعذر تحميل بيانات المحاضرة.' : 'Failed to load lecture.'));
        }
      });

    return () => {
      mounted = false;
    };
  }, [requestedLectureId, pollUntilComplete, pickBestTab, isAr]);

  useEffect(() => {
    return () => {
      if (stageTimeoutRef.current) window.clearTimeout(stageTimeoutRef.current);
    };
  }, []);

  const handleToggleOutput = (id) => {
    setSelectedOutputs((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev;
        const next = prev.filter((item) => item !== id);
        if (id === 'graph' && activeTab === 'map') {
          setActiveTab(next.includes('transcript') ? 'transcript' : next.includes('topics') ? 'topics' : 'attachments');
        } else if (id === 'transcript' && activeTab === 'transcript') {
          setActiveTab(next.includes('graph') ? 'map' : next.includes('topics') ? 'topics' : 'attachments');
        } else if (id === 'topics' && activeTab === 'topics') {
          setActiveTab(next.includes('graph') ? 'map' : next.includes('transcript') ? 'transcript' : 'attachments');
        } else if (id === 'quiz' && activeTab === 'quiz') {
          setActiveTab(next.includes('graph') ? 'map' : next.includes('transcript') ? 'transcript' : 'attachments');
        }
        return next;
      }
      return [...prev, id];
    });
  };

  const handleFilesAdd = (newFiles) => {
    setErrorMessage('');
    setAttachedFiles((prev) => {
      const merged = [...prev];
      for (const file of newFiles) {
        if (merged.length >= 10) break;
        const dup = merged.some((x) => x.name === file.name && x.size === file.size);
        if (!dup) merged.push(file);
      }
      if (!lectureTitle && merged.length > 0) {
        const stem = merged[0].name.replace(/\.[^/.]+$/, '').trim();
        const isGenericCameraName =
          /^(?:photo|img|image|screenshot|whatsapp[\s_-]*image|pxl|dsc|dcim|scan|cam|vid|video|audio|voice|recording|media|file|doc)[\s_-]*[\d_-]*$/i.test(
            stem
          ) || /^[\d_\-\s.]+$/.test(stem);
        if (stem && !isGenericCameraName) {
          setLectureTitle(stem);
        }
      }
      return merged;
    });
    setUploadStatus('idle');
  };

  const handleRemoveAttachedFile = (idx) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleRecordedFileReady = (file) => {
    setErrorMessage('');
    setRecordedFile(file);
    if (file && !lectureTitle) {
      setLectureTitle(isAr ? 'تسجيل محاضرة صوتية مباشر' : 'Live Voice Lecture');
    }
  };

  const handleSelectLesson = (lid) => {
    setErrorMessage('');
    setSelectedLessonId(lid);
    const found = accessibleLessons.find((l) => l.id === lid);
    if (found) {
      setLectureTitle(found.titleAr || '');
    }
  };

  const runAiStages = async (targetOutputs) => {
    setErrorMessage('');
    setCurrentStageIndex(0);
    setOverallProgress(10);

    try {
      const filesToSend = [];
      if (recordedFile) filesToSend.push(recordedFile);
      attachedFiles.forEach((f) => {
        if (filesToSend.length < 10) filesToSend.push(f);
      });

      const pickedLesson = selectedLessonId
        ? accessibleLessons.find((l) => l.id === selectedLessonId)
        : null;
      const pickedAiCourse = selectedAiCourseId
        ? aiCourses.find((c) => c.id === selectedAiCourseId)
        : null;

      let body;
      if (filesToSend.length > 0) {
        body = new FormData();
        filesToSend.forEach((f) => body.append('files[]', f));
        if (lectureTitle.trim()) body.append('title_ar', lectureTitle.trim());
        if (embedUrl.trim()) body.append('embed_url', embedUrl.trim());
        if (selectedAiCourseId) {
          body.append('ai_course_uuid', selectedAiCourseId);
          if (pickedAiCourse?.subjectAr || pickedAiCourse?.titleAr) {
            body.append('subject_ar', pickedAiCourse.subjectAr || pickedAiCourse.titleAr);
          }
        }
        if (selectedLessonId) {
          body.append('lesson_uuid', selectedLessonId);
          if (!selectedAiCourseId && pickedLesson?.subjectAr) body.append('subject_ar', pickedLesson.subjectAr);
          if (pickedLesson?.gradeAr) body.append('grade_ar', pickedLesson.gradeAr);
        }
        const resolvedMode = ['ar', 'mix', 'en'].includes(language) ? language : 'mix';
        body.append('language', resolvedMode);
        body.append('explanation_language', resolvedMode);
        targetOutputs.forEach((out) => body.append('outputs[]', out));
      } else if (embedUrl.trim()) {
        const resolvedMode = ['ar', 'mix', 'en'].includes(language) ? language : 'mix';
        body = {
          title_ar: lectureTitle.trim() || 'محاضرة من رابط فيديو',
          embed_url: embedUrl.trim(),
          ...(selectedAiCourseId ? { ai_course_uuid: selectedAiCourseId } : {}),
          ...(pickedAiCourse ? { subject_ar: pickedAiCourse.subjectAr || pickedAiCourse.titleAr } : {}),
          language: resolvedMode,
          explanation_language: resolvedMode,
          outputs: targetOutputs,
        };
      } else if (selectedLessonId) {
        const resolvedMode = ['ar', 'mix', 'en'].includes(language) ? language : 'mix';
        body = {
          title_ar: lectureTitle.trim() || pickedLesson?.titleAr || 'محاضرة من حصصي',
          subject_ar: pickedAiCourse?.subjectAr || pickedAiCourse?.titleAr || pickedLesson?.subjectAr || null,
          grade_ar: pickedLesson?.gradeAr || null,
          lesson_uuid: selectedLessonId,
          ...(selectedAiCourseId ? { ai_course_uuid: selectedAiCourseId } : {}),
          language: resolvedMode,
          explanation_language: resolvedMode,
          outputs: targetOutputs,
        };
      } else {
        throw new Error(isAr ? 'يرجى إضافة ملف أو صورة أو تسجيل صوتي أو رابط أولاً.' : 'Please add a source first.');
      }

      const res = await studentApi.convertedLectures.create(body);
      let lectureData = res?.data || null;
      if (lectureData) {
        setGeneratedLecture(lectureData);
        setOverallProgress(Number(lectureData.overallProgress || 15));
        setCurrentStageIndex(computeStageIndex(lectureData, targetOutputs));
      }

      const lectureId = lectureData?.id;
      const initialOverall = lectureData?.overallStatus;

      if (lectureId && (initialOverall === 'queued' || initialOverall === 'processing')) {
        const finalData = await pollUntilComplete(lectureId, targetOutputs);
        if (finalData) {
          lectureData = finalData;
        }
      }

      if (lectureData?.overallStatus !== 'completed') {
        setUploadStatus('failed');
        setErrorMessage(
          lectureData?.error ||
            (isAr
              ? 'لم تكتمل المعالجة بالذكاء الاصطناعي في الوقت المتوقع. يمكنك الضغط على «إعادة المحاولة».'
              : 'AI processing did not complete in time. You can retry below.')
        );
        return;
      }

      setOverallProgress(100);
      setCurrentStageIndex(1 + targetOutputs.length);
      setUploadStatus('done');
      setHasGenerated(true);
      pickBestTab(lectureData, targetOutputs);
      refreshLiveCredits();
    } catch (err) {
      setUploadStatus('idle');
      setErrorMessage(err?.message || (isAr ? 'تعذر حفظ طلب تحويل المحاضرة.' : 'Failed to start lecture AI conversion.'));
      if (err?.status === 402 || err?.errorCode === 'INSUFFICIENT_AI_CREDITS') {
        refreshLiveCredits();
      }
    }
  };

  const handleAddLectureAttachments = async (files, reanalyze = true) => {
    if (!generatedLecture?.id || !files.length || isAddingAttachments) return;
    if (reanalyze && isCreditsExhausted) {
      setErrorMessage(creditsExhaustedMsg);
      return;
    }
    setIsAddingAttachments(true);
    setErrorMessage('');

    try {
      const fd = new FormData();
      files.slice(0, 10).forEach((f) => fd.append('files[]', f));
      fd.append('reanalyze', reanalyze ? '1' : '0');

      const res = await studentApi.convertedLectures.addAttachments(generatedLecture.id, fd);
      if (res?.data) {
        setGeneratedLecture(res.data);
        if (reanalyze && (res.data.overallStatus === 'queued' || res.data.overallStatus === 'processing')) {
          setUploadStatus('processing');
          const finished = await pollUntilComplete(generatedLecture.id, selectedOutputs);
          if (finished?.overallStatus === 'failed') {
            setUploadStatus('failed');
            setErrorMessage(finished.error || (isAr ? 'تعذر تحديث التحليل بالذكاء الاصطناعي.' : 'Failed to refresh AI analysis.'));
          } else {
            setUploadStatus('done');
            refreshLiveCredits();
          }
        }
      }
    } catch (err) {
      setErrorMessage(err?.message || (isAr ? 'تعذر إضافة الصور أو الملفات للمحاضرة.' : 'Failed to add attachments.'));
      if (err?.status === 402 || err?.errorCode === 'INSUFFICIENT_AI_CREDITS') {
        refreshLiveCredits();
      }
    } finally {
      setIsAddingAttachments(false);
    }
  };

  const handleDeleteLectureAttachment = async (attId) => {
    if (!generatedLecture?.id || !attId) return;
    try {
      const res = await studentApi.convertedLectures.deleteAttachment(generatedLecture.id, attId);
      if (res?.data) {
        setGeneratedLecture(res.data);
      }
    } catch (err) {
      setErrorMessage(err?.message || (isAr ? 'تعذر حذف المرفق.' : 'Failed to delete attachment.'));
    }
  };

  const handleRetry = async () => {
    if (!generatedLecture?.id) return;
    if (isCreditsExhausted) {
      setErrorMessage(creditsExhaustedMsg);
      return;
    }
    setErrorMessage('');
    setUploadStatus('processing');
    setOverallProgress(10);
    setCurrentStageIndex(0);
    try {
      const res = await studentApi.convertedLectures.retry(generatedLecture.id);
      if (res?.data) setGeneratedLecture(res.data);
      const finalData = await pollUntilComplete(generatedLecture.id, selectedOutputs);
      if (finalData?.overallStatus !== 'completed') {
        setUploadStatus('failed');
        setErrorMessage(
          finalData?.error ||
            (isAr
              ? 'لم تكتمل المعالجة الذكية في الوقت المتوقع. يرجى إعادة المحاولة.'
              : 'AI processing did not complete in time. Please retry.')
        );
      } else {
        setUploadStatus('done');
        setHasGenerated(true);
        pickBestTab(finalData, selectedOutputs);
      }
    } catch (err) {
      setUploadStatus('failed');
      setErrorMessage(err?.message || (isAr ? 'تعذر إعادة تشغيل المعالجة الذكية.' : 'Failed to retry AI processing.'));
    }
  };

  const handleRegenerateQuiz = async () => {
    if (!generatedLecture?.id || isRegeneratingQuiz) return;
    if (isCreditsExhausted) {
      setErrorMessage(creditsExhaustedMsg);
      return;
    }
    setIsRegeneratingQuiz(true);
    setErrorMessage('');
    try {
      const quizLangMode = ['ar', 'mix', 'en'].includes(generatedLecture?.aiExplanation?.languageMode)
        ? generatedLecture.aiExplanation.languageMode
        : ['ar', 'mix', 'en'].includes(language)
          ? language
          : 'mix';
      const res = await studentApi.convertedLectures.generateQuiz(generatedLecture.id, {
        quizCount: 5,
        languageMode: quizLangMode,
      });
      if (res?.data) setGeneratedLecture(res.data);
      const finalData = await pollUntilComplete(generatedLecture.id, selectedOutputs);
      if (finalData?.overallStatus === 'failed') {
        setErrorMessage(finalData.error || (isAr ? 'تعذر توليد أسئلة الكويز بالذكاء الاصطناعي.' : 'Failed to generate AI quiz.'));
      }
    } catch (err) {
      setErrorMessage(err?.message || (isAr ? 'تعذر توليد أسئلة الكويز بالذكاء الاصطناعي.' : 'Failed to generate AI quiz.'));
    } finally {
      setIsRegeneratingQuiz(false);
    }
  };

  const handleGenerateExplanation = async (targetMode = null) => {
    if (!generatedLecture?.id || isGeneratingExplanation) return;
    if (isCreditsExhausted) {
      setErrorMessage(creditsExhaustedMsg);
      return;
    }
    const chosenMode = ['ar', 'mix', 'en'].includes(targetMode)
      ? targetMode
      : ['ar', 'mix', 'en'].includes(language)
        ? language
        : 'mix';
    setLanguage(chosenMode);
    setIsGeneratingExplanation(true);
    setErrorMessage('');
    try {
      const hasExistingExplanation = Boolean(generatedLecture?.aiExplanation?.sections?.length);
      const res = await studentApi.convertedLectures.generateExplanation(generatedLecture.id, {
        polishTranscript: !hasExistingExplanation,
        languageMode: chosenMode,
      });
      if (res?.data) setGeneratedLecture(res.data);
      const finalData = await pollUntilComplete(generatedLecture.id, selectedOutputs);
      if (finalData?.overallStatus === 'failed') {
        setErrorMessage(finalData.error || (isAr ? 'تعذر توليد الشرح الذكي وتصحيح النص.' : 'Failed to generate AI explanation.'));
      }
    } catch (err) {
      setErrorMessage(err?.message || (isAr ? 'تعذر توليد الشرح الذكي وتصحيح النص.' : 'Failed to generate AI explanation.'));
    } finally {
      setIsGeneratingExplanation(false);
    }
  };

  const handleGenerate = () => {
    if (uploadStatus === 'processing' || uploadStatus === 'uploading') return;
    setErrorMessage('');

    if (creditsLoading || isCreditsExhausted) {
      setErrorMessage(
        creditsLoading
          ? (isAr ? 'جاري التحقق من رصيد الكريدت، لحظة واحدة...' : 'Verifying your AI credits balance...')
          : creditsExhaustedMsg
      );
      return;
    }

    if (!selectedAiCourseId) {
      setErrorMessage(
        isAr
          ? 'يرجى اختيار مقرر أو إنشاء مقرر جديد أولاً قبل تحويل المحاضرة.'
          : 'Please select a course or create a new course first before converting a lecture.'
      );
      if (aiCourses.length === 0) {
        setCourseModalOpen(true);
      }
      return;
    }

    const hasAnySource =
      attachedFiles.length > 0 ||
      Boolean(recordedFile) ||
      Boolean(embedUrl.trim()) ||
      Boolean(selectedLessonId);

    if (!hasAnySource) {
      setErrorMessage(
        isAr
          ? 'يرجى إضافة ملف أو صورة أو تسجيل صوتي أو رابط فيديو أو اختيار حصة أولاً.'
          : 'Please add a file, photo, mic recording, video URL, or lesson first.'
      );
      return;
    }
    if (embedUrl.trim() && !embedUrl.trim().startsWith('https://')) {
      setErrorMessage(isAr ? 'يرجى إدخال رابط HTTPS صحيح (مثل رابط يوتيوب أو فيميو).' : 'Please enter a valid HTTPS video URL.');
      return;
    }

    if (stageTimeoutRef.current) window.clearTimeout(stageTimeoutRef.current);

    setUploadStatus('uploading');
    setUploadProgress(65);
    setOverallProgress(12);
    setCurrentStageIndex(0);

    window.setTimeout(() => {
      setUploadProgress(100);
      setUploadStatus('processing');
      runAiStages(selectedOutputs);
    }, 120);
  };

  const handleResetFile = () => {
    if (stageTimeoutRef.current) window.clearTimeout(stageTimeoutRef.current);
    setAttachedFiles([]);
    setRecordedFile(null);
    setEmbedUrl('');
    setSelectedLessonId('');
    setGeneratedLecture(null);
    setLectureTitle('');
    setErrorMessage('');
    setUploadStatus('idle');
    setUploadProgress(0);
    setOverallProgress(0);
    setCurrentStageIndex(0);
    setHasGenerated(false);
    setIsPlaying(false);
    setActiveSeconds(0);
  };

  const handleJumpToTime = (secs) => {
    setActiveSeconds(Math.max(0, Math.floor(Number(secs || 0))));
    setSeekNonce((n) => n + 1);
    setIsPlaying(true);
  };

  const quizCount = lesson.quizQuestions.length || generatedLecture?.questionsCount || 0;

  const availableTabs = [
    ...(selectedOutputs.includes('graph')
      ? [{ id: 'map', labelAr: 'خريطة المفاهيم التفاعلية', labelEn: 'Knowledge Map', icon: Brain }]
      : []),
    ...(selectedOutputs.includes('transcript')
      ? [
          {
            id: 'transcript',
            labelAr: 'الشرح الذكي للمحاضرة',
            labelEn: 'AI Lecture Explanation',
            icon: BookOpen,
          },
        ]
      : []),
    ...(selectedOutputs.includes('topics')
      ? [
          {
            id: 'topics',
            labelAr: `محاور الحصة (${lesson.chapters.length})`,
            labelEn: `Topics (${lesson.chapters.length})`,
            icon: Layers,
          },
        ]
      : []),
    {
      id: 'attachments',
      labelAr: `الصور والمرفقات (${lesson.attachments.length})`,
      labelEn: `Images & Files (${lesson.attachments.length})`,
      icon: ImageIcon,
    },
    ...(selectedOutputs.includes('quiz')
      ? [
          {
            id: 'quiz',
            labelAr: `كويز المحاضرة (${quizCount})`,
            labelEn: `Generated Quiz (${quizCount})`,
            icon: Sparkles,
          },
        ]
      : []),
  ];

  const isViewingSavedLecture = Boolean(requestedLectureId);

  return (
    <div className="smart-lecture-container">
      <div style={{ marginBottom: '16px' }}>
        {creditsLoading && !effectiveCredits ? (
          <div
            style={{
              padding: '12px 16px',
              borderRadius: '14px',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              fontSize: '12.5px',
              fontWeight: '700',
              color: 'var(--text-secondary)',
            }}
          >
            {isAr ? 'جاري تحميل رصيد كريدت الذكاء الاصطناعي المتبقي لك...' : 'Loading your remaining AI credits...'}
          </div>
        ) : (
          <AiCreditMeterCard
            compact
            credits={effectiveCredits || { remainingCredits: 0, totalBudget: 0, usedThisCycle: 0, usagePercent: 100, isExhausted: true }}
            lang={lang}
            isRtl={isRtl}
            role="student"
          />
        )}
      </div>
      {/* Header: Dedicated Lecture Viewer Header vs New Lecture Studio Header */}
      {isViewingSavedLecture ? (
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(6, 37, 78, 0.04) 0%, rgba(2, 132, 199, 0.07) 100%)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '20px',
            padding: '20px 24px',
            marginBottom: '18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <div style={{ minWidth: 0, flex: '1 1 320px' }}>
            <button
              type="button"
              onClick={() => navigate('/student/converted-lectures')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '5px 11px',
                borderRadius: '9px',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: '800',
                cursor: 'pointer',
                marginBottom: '10px',
                fontFamily: 'var(--font-arabic)',
              }}
            >
              {isRtl ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
              <span>{isAr ? 'العودة لمكتبة محاضراتي' : 'Back to My Lectures'}</span>
            </button>

            <h1
              style={{
                fontSize: '22px',
                fontWeight: '900',
                color: 'var(--text-primary)',
                margin: '0 0 8px 0',
                lineHeight: 1.35,
                fontFamily: 'var(--font-arabic)',
                overflowWrap: 'anywhere',
              }}
            >
              {lesson.titleAr || (isAr ? 'جاري تحميل المحاضرة...' : 'Loading Lecture...')}
            </h1>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
                fontSize: '12px',
                color: 'var(--text-secondary)',
                fontWeight: '700',
              }}
            >
              {generatedLecture?.aiCourseTitleAr && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '3px 10px',
                    borderRadius: '8px',
                    backgroundColor: `${generatedLecture.aiCourseColor || '#0284C7'}1A`,
                    color: generatedLecture.aiCourseColor || 'var(--primary)',
                    border: `1px solid ${generatedLecture.aiCourseColor || '#0284C7'}33`,
                    fontWeight: '800',
                  }}
                >
                  <Folder size={12} />
                  <span>{generatedLecture.aiCourseTitleAr}</span>
                </span>
              )}
              {lesson.unitAr && lesson.unitAr !== generatedLecture?.aiCourseTitleAr && (
                <span
                  style={{
                    padding: '3px 10px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--primary-surface)',
                    color: 'var(--primary)',
                    fontWeight: '800',
                  }}
                >
                  {lesson.unitAr}
                </span>
              )}
              {generatedLecture?.dateAr && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Calendar size={13} color="var(--text-muted)" />
                  <span>{generatedLecture.dateAr}</span>
                </span>
              )}
              {generatedLecture?.duration && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Clock size={13} color="var(--text-muted)" />
                  <span dir="ltr">{generatedLecture.duration}</span>
                </span>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {hasGenerated && quizCount > 0 && (
              <button
                type="button"
                onClick={() =>
                  navigate(`/student/quiz?convertedLecture=${encodeURIComponent(generatedLecture?.id || '')}`, {
                    state: { convertedLecture: generatedLecture },
                  })
                }
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '10px 18px',
                  borderRadius: '12px',
                  backgroundColor: 'var(--primary)',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '13px',
                  fontWeight: '800',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-arabic)',
                  boxShadow: '0 4px 12px rgba(2, 132, 199, 0.25)',
                }}
              >
                <PlayCircle size={16} />
                <span>{isAr ? 'بدء الكويز' : 'Start Quiz'}</span>
              </button>
            )}

            {hasGenerated && generatedLecture?.lessonId && (
              <button
                type="button"
                onClick={() => navigate(`/student/lesson?id=${encodeURIComponent(generatedLecture.lessonId)}`)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '10px 16px',
                  borderRadius: '12px',
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                  fontSize: '13px',
                  fontWeight: '800',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-arabic)',
                }}
              >
                <BookOpen size={15} color="var(--primary)" />
                <span>{isAr ? 'فتح في حصصي' : 'Open in My Lessons'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                handleResetFile();
                navigate('/student/smart-lecture');
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '10px 15px',
                borderRadius: '12px',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
                fontSize: '12.5px',
                fontWeight: '800',
                cursor: 'pointer',
                fontFamily: 'var(--font-arabic)',
              }}
            >
              <Plus size={15} />
              <span>{isAr ? 'محاضرة جديدة' : 'New Lecture'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="smart-lecture-header">
          <div>
            <h1
              style={{
                fontSize: '22px',
                fontWeight: '900',
                color: 'var(--text-primary)',
                margin: 0,
                lineHeight: 1.3,
                fontFamily: 'var(--font-arabic)',
              }}
            >
              {isAr ? 'إضافة محاضرة تفاعلية جديدة' : 'Add New Interactive Lecture'}
            </h1>
            <p
              style={{
                fontSize: '13.5px',
                color: 'var(--text-secondary)',
                margin: '4px 0 0 0',
                fontFamily: 'var(--font-arabic)',
                lineHeight: 1.4,
              }}
            >
              {isAr
                ? 'ارفع الفيديو أو التسجيل الصوتي مع صور السبورة والملخصات لتحويلها إلى شرح منظم وخريطة مفاهيم وكويز تدريبي.'
                : 'Upload video, audio, whiteboard photos, or notes to organize them into a study map, summary, and practice quiz.'}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => navigate('/student/converted-lectures')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 16px',
                borderRadius: '12px',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
                fontSize: '13px',
                fontWeight: '800',
                cursor: 'pointer',
                fontFamily: 'var(--font-arabic)',
              }}
            >
              <FolderCheck size={16} color="var(--primary)" />
              <span>{isAr ? 'مكتبة محاضراتي' : 'My Lectures'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Step 1: Personal AI Course / Subject Selector (Create a course first or pick an existing one) */}
      {!isViewingSavedLecture && (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '18px',
            padding: '16px 18px',
            marginBottom: '16px',
            boxShadow: 'var(--shadow-xs)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
              marginBottom: '12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Folder size={17} color="var(--primary)" />
              <div>
                <div style={{ fontSize: '13.5px', fontWeight: '900', color: 'var(--text-primary)' }}>
                  {isAr ? 'اختر المقرر / المادة' : 'Select Course / Subject'}{' '}
                  <span style={{ color: '#EF4444' }}>*</span>
                </div>
                <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                  {isAr
                    ? 'يجب اختيار مقرر أو إنشاء مقرر جديد أولاً قبل تحويل المحاضرة وحفظها.'
                    : 'You must select or create a course before converting and saving a lecture.'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCourseModalOpen(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 14px',
                borderRadius: '10px',
                border: '1px solid var(--primary)',
                backgroundColor: 'var(--primary-surface)',
                color: 'var(--primary)',
                fontSize: '12.5px',
                fontWeight: '800',
                cursor: 'pointer',
                fontFamily: 'inherit',
                whiteSpace: 'nowrap',
              }}
            >
              <FolderPlus size={14} />
              <span>{isAr ? 'إنشاء مقرر جديد' : 'New Course'}</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {aiCourses.length === 0 ? (
              <div
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '11px',
                  backgroundColor: 'rgba(245, 158, 11, 0.1)',
                  border: '1px dashed rgba(245, 158, 11, 0.45)',
                  color: 'var(--text-primary)',
                  fontSize: '12.5px',
                  fontWeight: '700',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <span>
                  {isAr
                    ? 'لا توجد مقررات بعد — أنشئ مقررك الأول الآن لتتمكن من تحويل المحاضرات بداخله.'
                    : 'No courses yet — create your first course to start converting lectures inside it.'}
                </span>
                <button
                  type="button"
                  onClick={() => setCourseModalOpen(true)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: 'var(--primary)',
                    color: '#FFFFFF',
                    fontSize: '12px',
                    fontWeight: '800',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}
                >
                  <FolderPlus size={13} />
                  <span>{isAr ? 'إنشاء أول مقرر' : 'Create First Course'}</span>
                </button>
              </div>
            ) : (
              aiCourses.map((course) => {
                const active = selectedAiCourseId === course.id;
                const accent = course.color || '#0284C7';
                return (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => {
                      setSelectedAiCourseId(course.id);
                      setErrorMessage('');
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '7px',
                      padding: '7px 13px',
                      borderRadius: '10px',
                      border: `1.5px solid ${active ? accent : 'var(--border-subtle)'}`,
                      backgroundColor: active ? `${accent}18` : 'var(--bg-subtle)',
                      color: active ? accent : 'var(--text-primary)',
                      fontSize: '12.5px',
                      fontWeight: '800',
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                    }}
                  >
                    <span
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '999px',
                        backgroundColor: accent,
                        flexShrink: 0,
                      }}
                    />
                    <span>{course.titleAr}</span>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: '800',
                        padding: '1px 6px',
                        borderRadius: '999px',
                        backgroundColor: active ? `${accent}24` : 'var(--bg-surface)',
                        color: active ? accent : 'var(--text-muted)',
                      }}
                    >
                      {course.lecturesCount ?? 0}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Uploader ONLY shown when adding a new lecture (NOT when viewing an opened saved lecture!) */}
      {!isViewingSavedLecture && (
        <LectureRecorderUploader
          lang={lang}
          inputMode={inputMode}
          onInputModeChange={(m) => {
            setInputMode(m);
            setErrorMessage('');
          }}
          attachedFiles={attachedFiles}
          onFilesAdd={handleFilesAdd}
          onRemoveAttachedFile={handleRemoveAttachedFile}
          recordedFile={recordedFile}
          onRecordedFileReady={handleRecordedFileReady}
          embedUrl={embedUrl}
          onEmbedUrlChange={setEmbedUrl}
          accessibleLessons={accessibleLessons}
          selectedLessonId={selectedLessonId}
          onSelectLesson={handleSelectLesson}
          language={language}
          onLanguageChange={setLanguage}
          uploadProgress={uploadProgress}
          overallProgress={overallProgress}
          uploadStatus={uploadStatus}
          currentStageIndex={currentStageIndex}
          selectedOutputs={selectedOutputs}
          hasGenerated={hasGenerated}
          lectureTitle={lectureTitle}
          errorMessage={errorMessage}
          onTitleChange={setLectureTitle}
          onGenerate={handleGenerate}
          onRetry={handleRetry}
          onToggleOutput={handleToggleOutput}
          onResetFile={handleResetFile}
          aiCredits={effectiveCredits}
          creditsLoading={creditsLoading}
          isCreditsExhausted={isCreditsExhausted}
          onGoToBilling={() => navigate('/student/billing?topup=1')}
        />
      )}

      {/* Clean Loading / Error state when opening a saved lecture directly */}
      {isViewingSavedLecture && !hasGenerated && (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '20px',
            padding: '48px 20px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          {errorMessage ? (
            <>
              <div style={{ fontSize: '14px', fontWeight: '800', color: '#DC2626' }}>{errorMessage}</div>
              <button
                type="button"
                onClick={() => navigate('/student/converted-lectures')}
                style={{
                  padding: '9px 18px',
                  borderRadius: '11px',
                  backgroundColor: 'var(--primary)',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '13px',
                  fontWeight: '800',
                  cursor: 'pointer',
                }}
              >
                {isAr ? 'العودة لمكتبة محاضراتي' : 'Back to My Lectures'}
              </button>
            </>
          ) : (
            <>
              <Loader2 size={28} className="spin" color="var(--primary)" />
              <div style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-secondary)' }}>
                {uploadStatus === 'processing'
                  ? isAr
                    ? `جاري تجهيز محتوى المحاضرة (${overallProgress || 15}%)...`
                    : `Preparing lecture content (${overallProgress || 15}%)...`
                  : isAr
                    ? 'جاري تحميل المحاضرة...'
                    : 'Loading lecture...'}
              </div>
            </>
          )}
        </div>
      )}

      {/* Generated Results */}
      {hasGenerated ? (
        <div className="smart-generated-results">
          {lesson.summaryAr && (
            <div
              dir="auto"
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '16px',
                padding: '14px 18px',
                marginBottom: '14px',
                fontSize: '13.5px',
                color: 'var(--text-secondary)',
                lineHeight: 1.65,
              }}
            >
              <strong style={{ color: 'var(--primary)', marginInlineEnd: '8px' }}>
                {isAr ? 'ملخص المحاضرة:' : 'Lecture Summary:'}
              </strong>
              <span>{lesson.summaryAr}</span>
            </div>
          )}

          <LectureMiniPlayer
            lesson={lesson}
            mediaUrl={resolvedMediaUrl}
            mediaType={resolvedMediaType}
            sourceUrl={generatedLecture?.sourceUrl || ''}
            hasLinkedLesson={Boolean(generatedLecture?.lessonId)}
            activeSeconds={activeSeconds}
            seekNonce={seekNonce}
            isPlaying={isPlaying}
            formatSecs={formatSecs}
            isRtl={isRtl}
            lang={lang}
            onTimeUpdate={setActiveSeconds}
            onPlayingChange={setIsPlaying}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onOpenFullRoom={() =>
              navigate(
                generatedLecture?.lessonId
                  ? `/student/lesson?id=${encodeURIComponent(generatedLecture.lessonId)}`
                  : '/student/converted-lectures'
              )
            }
          />

          <div
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '20px',
              overflow: 'hidden',
              boxShadow: 'var(--shadow-xs)',
            }}
          >
            <div className="smart-lecture-tabs-container">
              {availableTabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`smart-tab-btn ${isActive ? 'active' : ''}`}
                  >
                    <tab.icon size={15} />
                    <span>{isAr ? tab.labelAr : tab.labelEn}</span>
                  </button>
                );
              })}
            </div>

            {activeTab === 'map' && selectedOutputs.includes('graph') && (
              <div className="smart-map-wrapper" style={{ minHeight: '580px', borderRadius: '16px', overflow: 'hidden' }}>
                <NotebookMindMapCanvas
                  key={`${generatedLecture?.id || 'smart'}-${lesson.notebookMindMap?.labelAr || ''}-${lesson.notebookMindMap?.children?.length || 0}`}
                  treeData={lesson.notebookMindMap}
                  lessonTitle={isAr ? lesson.titleAr : lesson.title}
                  unitTitle={isAr ? lesson.unitAr : lesson.unit}
                  onJumpToTimestamp={(secs) => handleJumpToTime(secs)}
                  lang={lang}
                  isRtl={isRtl}
                />
              </div>
            )}

            {activeTab === 'transcript' && selectedOutputs.includes('transcript') && (
              <LectureTranscriptTab
                key={`${generatedLecture?.id || 'tr'}-${Boolean(lesson.aiExplanation)}-${lesson.aiExplanation?.languageMode || ''}`}
                totalTranscriptCount={lesson.transcript.length}
                aiExplanation={lesson.aiExplanation}
                selectedLanguageMode={language}
                onGenerateExplanation={handleGenerateExplanation}
                isGeneratingExplanation={isGeneratingExplanation}
                lang={lang}
                onJumpToTime={handleJumpToTime}
              />
            )}

            {activeTab === 'topics' && selectedOutputs.includes('topics') && (
              <LectureTopicsTab
                chapters={lesson.chapters}
                lang={lang}
                isRtl={isRtl}
                onJumpToTime={handleJumpToTime}
              />
            )}

            {activeTab === 'attachments' && (
              <LectureAttachmentsTab
                attachments={lesson.attachments}
                lang={lang}
                isUploading={isAddingAttachments}
                onAddAttachments={handleAddLectureAttachments}
                onDeleteAttachment={handleDeleteLectureAttachment}
              />
            )}

            {activeTab === 'quiz' && selectedOutputs.includes('quiz') && (
              <div style={{ padding: '28px 24px', textAlign: 'center' }}>
                <div
                  style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '14px',
                    backgroundColor: 'var(--primary-light)',
                    color: 'var(--primary)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '12px',
                  }}
                >
                  <CheckCircle2 size={26} />
                </div>
                <h3
                  style={{
                    fontSize: '16.5px',
                    fontWeight: '800',
                    color: 'var(--text-primary)',
                    margin: '0 0 6px 0',
                    fontFamily: 'var(--font-arabic)',
                  }}
                >
                  {quizCount > 0
                    ? isAr
                      ? `كويز تدريبي جاهز (${quizCount} أسئلة)`
                      : `Practice Quiz Ready (${quizCount} Questions)`
                    : isAr
                      ? 'جاهز لإعداد كويز تدريبي من هذه المحاضرة'
                      : 'Ready to Prepare a Practice Quiz'}
                </h3>
                <p
                  style={{
                    fontSize: '13px',
                    color: 'var(--text-secondary)',
                    margin: '0 auto 20px auto',
                    maxWidth: '500px',
                    fontFamily: 'var(--font-arabic)',
                    lineHeight: 1.6,
                  }}
                >
                  {quizCount > 0
                    ? isAr
                      ? 'أسئلة اختيار من متعدد مع التفسير العلمي لكل سؤال مبنية على محتوى المحاضرة ومرفقاتها.'
                      : 'Multiple-choice practice questions with clear explanations grounded in your lecture and attachments.'
                    : isAr
                      ? 'اضغط لإعداد أسئلة اختيار من متعدد فورية لاختبار فهمك لمحتوى المحاضرة.'
                      : 'Click below to prepare instant multiple-choice practice questions from the lecture.'}
                </p>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  {quizCount > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/student/quiz?convertedLecture=${encodeURIComponent(generatedLecture?.id || '')}`, {
                          state: { convertedLecture: generatedLecture },
                        })
                      }
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '11px 24px',
                        borderRadius: '12px',
                        backgroundColor: 'var(--primary)',
                        color: '#FFFFFF',
                        border: 'none',
                        fontSize: '13.5px',
                        fontWeight: '800',
                        cursor: 'pointer',
                        fontFamily: 'var(--font-arabic)',
                      }}
                    >
                      <PlayCircle size={16} />
                      <span>{isAr ? 'بدء حل الكويز الآن' : 'Start Quiz Now'}</span>
                    </button>
                  )}

                  {lesson.transcript.length > 0 && (
                    <button
                      type="button"
                      onClick={handleRegenerateQuiz}
                      disabled={isRegeneratingQuiz || isCreditsExhausted}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '7px',
                        padding: '10px 18px',
                        borderRadius: '12px',
                        backgroundColor: 'var(--bg-subtle)',
                        color: isCreditsExhausted ? 'var(--text-muted)' : 'var(--text-primary)',
                        border: '1px solid var(--border-subtle)',
                        fontSize: '13px',
                        fontWeight: '700',
                        cursor: isCreditsExhausted ? 'not-allowed' : isRegeneratingQuiz ? 'wait' : 'pointer',
                        opacity: isCreditsExhausted ? 0.6 : 1,
                        fontFamily: 'var(--font-arabic)',
                      }}
                    >
                      {isRegeneratingQuiz ? <Loader2 size={15} className="spin" /> : <RefreshCw size={15} />}
                      <span>
                        {isRegeneratingQuiz
                          ? isAr ? 'جاري إعداد الأسئلة...' : 'Preparing Questions...'
                          : quizCount > 0
                            ? isAr ? 'إعداد أسئلة جديدة' : 'Prepare Fresh Questions'
                            : isAr ? 'إعداد الكويز الآن' : 'Prepare Quiz Now'}
                      </span>
                    </button>
                  )}
                </div>

                {/* Saved Past Quiz Attempts for this Converted Lecture */}
                {lectureQuizHistory.length > 0 && (
                  <div
                    style={{
                      marginTop: '28px',
                      paddingTop: '20px',
                      borderTop: '1px solid var(--border-subtle)',
                      textAlign: isAr ? 'right' : 'left',
                      maxWidth: '640px',
                      marginInline: 'auto',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '7px',
                        fontSize: '13.5px',
                        fontWeight: '900',
                        color: 'var(--text-primary)',
                        marginBottom: '12px',
                      }}
                    >
                      <Award size={16} color="var(--primary)" />
                      <span>
                        {isAr
                          ? `سجل نتائج كويزاتك السابقة (${lectureQuizHistory.length})`
                          : `Your Previous Quiz Results (${lectureQuizHistory.length})`}
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {lectureQuizHistory.map((att, idx) => {
                        const pct = Number(att.scorePercent || 0);
                        const isHigh = pct >= 85;
                        const isPassed = pct >= 60;
                        const badgeColor = isHigh ? '#059669' : isPassed ? '#0284C7' : '#D97706';
                        const badgeBg = isHigh
                          ? 'rgba(5, 150, 105, 0.1)'
                          : isPassed
                            ? 'rgba(2, 132, 199, 0.1)'
                            : 'rgba(217, 119, 6, 0.1)';

                        return (
                          <div
                            key={att.id || idx}
                            style={{
                              backgroundColor: 'var(--bg-subtle)',
                              border: '1px solid var(--border-subtle)',
                              borderRadius: '12px',
                              padding: '11px 14px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              flexWrap: 'wrap',
                              gap: '10px',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <span
                                style={{
                                  padding: '4px 10px',
                                  borderRadius: '8px',
                                  backgroundColor: badgeBg,
                                  color: badgeColor,
                                  fontSize: '13px',
                                  fontWeight: '900',
                                }}
                              >
                                {pct}%
                              </span>
                              <div>
                                <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-primary)' }}>
                                  {isAr
                                    ? `${att.correctCount || 0} من أصل ${att.totalQuestions || 5} إجابات صحيحة`
                                    : `${att.correctCount || 0} / ${att.totalQuestions || 5} correct`}
                                </div>
                                {att.dateStr && (
                                  <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                                    {att.dateStr}
                                  </div>
                                )}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => setReviewAttempt(att)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                                padding: '6px 12px',
                                borderRadius: '8px',
                                border: '1px solid rgba(2, 132, 199, 0.28)',
                                backgroundColor: 'var(--bg-surface)',
                                color: 'var(--primary)',
                                fontSize: '12px',
                                fontWeight: '800',
                                cursor: 'pointer',
                              }}
                            >
                              <Eye size={13} />
                              <span>{isAr ? 'مراجعة الإجابات' : 'Review Answers'}</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <QuizAttemptReviewModal
                  attempt={reviewAttempt}
                  onClose={() => setReviewAttempt(null)}
                  lang={lang}
                />
              </div>
            )}
          </div>
        </div>
      ) : !isViewingSavedLecture ? (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px dashed var(--border-subtle)',
            borderRadius: '20px',
            padding: '36px 20px',
            textAlign: 'center',
            boxShadow: 'var(--shadow-xs)',
          }}
        >
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '14px',
              backgroundColor: 'var(--primary-light)',
              color: 'var(--primary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '10px',
            }}
          >
            <Brain size={22} />
          </div>
          <div
            style={{
              fontSize: '14.5px',
              fontWeight: '700',
              color: 'var(--text-primary)',
              marginBottom: '4px',
              fontFamily: 'var(--font-arabic)',
            }}
          >
            {isAr ? 'اختر ملفات المحاضرة وابدأ التحويل' : 'Select Lecture Files to Get Started'}
          </div>
          <div
            style={{
              fontSize: '12.5px',
              color: 'var(--text-secondary)',
              maxWidth: '520px',
              margin: '0 auto',
              lineHeight: 1.5,
              fontFamily: 'var(--font-arabic)',
            }}
          >
            {isAr
              ? 'ارفع الفيديو أو التسجيل الصوتي وأضف صور السبورة وملفاتك الدراسية لتنظيمها في خريطة مفاهيم وشرح مكتوب وكويز تدريبي.'
              : 'Upload video, audio, whiteboard photos, and study notes to organize everything into one concept map, summary, and quiz.'}
          </div>
        </div>
      ) : null}

      <StudentAiCourseModal
        isOpen={courseModalOpen}
        lang={lang}
        onClose={() => setCourseModalOpen(false)}
        onSave={handleSaveAiCourse}
      />
    </div>
  );
};
