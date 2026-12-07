import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Unlock,
  Lock,
  Eye,
  EyeOff,
  Printer,
  ClipboardList,
  FileCheck,
  X,
  AlertTriangle,
  CheckCircle2,
  Users,
  Building2,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { useSetBreadcrumbs } from '../../context/BreadcrumbContext';
import { useCenterNotifications } from '../../hooks/useCenterNotifications';
import { useLiveSync } from '../../hooks/useLiveSync';
import { centerApi } from '../../services/centerApi';
import {
  ExamsListView,
  ExamQuestionsTab,
  ExamSubmissionsTab,
  SubmissionGradingModal,
  ExamPrintModal,
  PrintableExamSheet,
} from '../../features/teacher/exams';

export const CenterExamsView = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { lang, isRtl } = useLanguage();
  const { isDark } = useTheme();
  const { liveRevision } = useCenterNotifications();
  const isAr = lang === 'ar';

  const [viewMode, setViewMode] = useState('list'); // 'list' | 'detail'
  const [detailTab, setDetailTab] = useState('submissions'); // 'questions' | 'submissions'
  const [exams, setExams] = useState([]);
  const [groupOptions, setGroupOptions] = useState([]);
  const [teacherOptions, setTeacherOptions] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // List filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [groupFilter, setGroupFilter] = useState(() => searchParams.get('groupId') || 'all');
  const [teacherFilter, setTeacherFilter] = useState('all');

  // Feedback banner
  const [feedback, setFeedback] = useState(null);
  const [busyExamId, setBusyExamId] = useState(null);

  // Grading modal & refresh trigger
  const [gradingSubmissionId, setGradingSubmissionId] = useState(null);
  const [submissionsRefreshKey, setSubmissionsRefreshKey] = useState(0);

  // Print modal
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printMode, setPrintMode] = useState('student');

  const showToast = useCallback((type, text) => {
    setFeedback({ type, text });
  }, []);

  useEffect(() => {
    if (!feedback) return undefined;
    const t = setTimeout(() => setFeedback(null), 4000);
    return () => clearTimeout(t);
  }, [feedback]);

  const fetchAll = useCallback(async () => {
    setLoadError('');
    try {
      const res = await centerApi.exams.list();
      const examList = Array.isArray(res?.data) ? res.data : [];
      setExams(examList);
      setGroupOptions(Array.isArray(res?.meta?.groups) ? res.meta.groups : []);
      setTeacherOptions(Array.isArray(res?.meta?.teachers) ? res.meta.teachers : []);
      setSelectedExamId((prev) => (prev && examList.some((e) => e.id === prev) ? prev : (examList[0]?.id || null)));
    } catch (err) {
      setLoadError(err?.message || (isAr ? 'تعذر تحميل اختبارات السنتر حالياً.' : 'Failed to load center exams.'));
    } finally {
      setIsLoading(false);
    }
  }, [isAr]);

  useEffect(() => {
    let active = true;
    const loadInitial = async () => {
      try {
        const res = await centerApi.exams.list();
        if (!active) return;
        const examList = Array.isArray(res?.data) ? res.data : [];
        setExams(examList);
        setGroupOptions(Array.isArray(res?.meta?.groups) ? res.meta.groups : []);
        setTeacherOptions(Array.isArray(res?.meta?.teachers) ? res.meta.teachers : []);
        if (examList.length > 0) setSelectedExamId(examList[0].id);
      } catch (err) {
        if (active) {
          setLoadError(err?.message || (isAr ? 'تعذر تحميل اختبارات السنتر حالياً.' : 'Failed to load center exams.'));
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };
    loadInitial();
    return () => { active = false; };
  }, [isAr]);

  useLiveSync(fetchAll, {
    enabled: !isLoading,
    intervalMs: 40000,
    revision: liveRevision,
  });

  const selectedExam = useMemo(
    () => exams.find((e) => e.id === selectedExamId) || null,
    [exams, selectedExamId]
  );

  useSetBreadcrumbs(
    viewMode === 'detail' && selectedExam
      ? [{
          labelAr: selectedExam.titleAr,
          labelEn: selectedExam.titleEn || selectedExam.titleAr,
          onClick: () => setViewMode('list'),
        }]
      : []
  );

  const filteredExams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return exams.filter((exam) => {
      if (statusFilter === 'pending_grading') {
        if (Number(exam.pendingGradingCount || 0) <= 0) return false;
      } else if (statusFilter !== 'all' && exam.status !== statusFilter) {
        return false;
      }
      if (groupFilter !== 'all' && String(exam.studyGroupId || '') !== String(groupFilter)) {
        return false;
      }
      if (teacherFilter !== 'all' && String(exam.teacherId || '') !== String(teacherFilter)) {
        return false;
      }
      if (!q) return true;
      return (
        (exam.titleAr || '').toLowerCase().includes(q) ||
        (exam.titleEn || '').toLowerCase().includes(q) ||
        (exam.courseTitleAr || '').toLowerCase().includes(q) ||
        (exam.studyGroupNameAr || '').toLowerCase().includes(q) ||
        (exam.teacherNameAr || '').toLowerCase().includes(q)
      );
    });
  }, [exams, searchQuery, statusFilter, groupFilter, teacherFilter]);

  const refreshSingleExam = useCallback(async (examId) => {
    if (!examId) return;
    try {
      const res = await centerApi.exams.get(examId);
      if (res?.data) {
        setExams((prev) => prev.map((ex) => (ex.id === examId ? { ...ex, ...res.data } : ex)));
      }
    } catch {
      // keep existing state cleanly
    }
  }, []);

  const handleOpenExam = useCallback((examId, initialTab = 'questions') => {
    setSelectedExamId(examId);
    setDetailTab(initialTab);
    setViewMode('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    refreshSingleExam(examId);
  }, [refreshSingleExam]);

  const handleToggleStatus = async (examId) => {
    setBusyExamId(examId);
    try {
      const res = await centerApi.exams.toggleStatus(examId);
      if (res?.data) {
        setExams((prev) => prev.map((ex) => (ex.id === examId ? { ...ex, ...res.data } : ex)));
        showToast(
          'success',
          res.data.status === 'active'
            ? (isAr ? 'تم فتح الاختبار وأصبح متاحاً لطلاب المجموعة.' : 'Exam is now open for students.')
            : (isAr ? 'تم إغلاق الاختبار أمام الطلاب.' : 'Exam has been closed.')
        );
      }
    } catch (err) {
      showToast('error', err?.message || (isAr ? 'تعذر تغيير حالة الاختبار.' : 'Failed to toggle exam status.'));
    } finally {
      setBusyExamId(null);
    }
  };

  const handleToggleResults = async (examId) => {
    setBusyExamId(examId);
    try {
      const res = await centerApi.exams.toggleResults(examId);
      if (res?.data) {
        setExams((prev) => prev.map((ex) => (ex.id === examId ? { ...ex, ...res.data } : ex)));
        showToast(
          'success',
          res.data.showResults
            ? (isAr ? 'تم إعلان النتائج للطلاب.' : 'Results are now visible to students.')
            : (isAr ? 'تم حجب النتائج عن الطلاب مؤقتاً.' : 'Results are now hidden from students.')
        );
      }
    } catch (err) {
      showToast('error', err?.message || (isAr ? 'تعذر تحديث إظهار النتيجة.' : 'Failed to toggle results visibility.'));
    } finally {
      setBusyExamId(null);
    }
  };

  const handleSubmissionGraded = () => {
    setSubmissionsRefreshKey((k) => k + 1);
    if (selectedExam?.id) {
      refreshSingleExam(selectedExam.id);
    }
    showToast('success', isAr ? 'تم اعتماد الدرجة النهائية وحفظ التصحيح بنجاح!' : 'Grade approved and finalized successfully!');
  };

  const extraFiltersNode = (groupOptions.length > 0 || teacherOptions.length > 0) ? (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      flexWrap: 'wrap',
      marginBottom: '16px',
    }}>
      {groupOptions.length > 0 && (
        <select
          aria-label={isAr ? 'تصفية حسب المجموعة' : 'Filter by group'}
          value={groupFilter}
          onChange={(e) => {
            const val = e.target.value;
            setGroupFilter(val);
            if (val === 'all') {
              searchParams.delete('groupId');
              setSearchParams(searchParams, { replace: true });
            } else {
              setSearchParams({ groupId: val }, { replace: true });
            }
          }}
          style={{
            padding: '8px 12px',
            borderRadius: '8px',
            border: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-surface-elevated)',
            color: 'var(--text-primary)',
            fontSize: '12.5px',
            fontWeight: '700',
            fontFamily: 'inherit',
            minWidth: '190px',
          }}
        >
          <option value="all">{isAr ? 'كل المجموعات' : 'All Cohorts'}</option>
          {groupOptions.map((g) => (
            <option key={g.id} value={g.id}>{g.nameAr}</option>
          ))}
        </select>
      )}

      {teacherOptions.length > 0 && (
        <select
          aria-label={isAr ? 'تصفية حسب المعلم' : 'Filter by teacher'}
          value={teacherFilter}
          onChange={(e) => setTeacherFilter(e.target.value)}
          style={{
            padding: '8px 12px',
            borderRadius: '8px',
            border: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-surface-elevated)',
            color: 'var(--text-primary)',
            fontSize: '12.5px',
            fontWeight: '700',
            fontFamily: 'inherit',
            minWidth: '175px',
          }}
        >
          <option value="all">{isAr ? 'كل المعلمين' : 'All Teachers'}</option>
          {teacherOptions.map((t) => (
            <option key={t.id} value={String(t.id)}>{isAr ? `أ/ ${t.name}` : t.name}</option>
          ))}
        </select>
      )}

      {(groupFilter !== 'all' || teacherFilter !== 'all') && (
        <button
          type="button"
          onClick={() => {
            setGroupFilter('all');
            setTeacherFilter('all');
            setSearchParams({}, { replace: true });
          }}
          style={{
            padding: '7px 12px',
            borderRadius: '8px',
            border: '1px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-subtle)',
            color: 'var(--text-secondary)',
            fontSize: '12px',
            fontWeight: '700',
            cursor: 'pointer',
          }}
        >
          {isAr ? 'إعادة ضبط الفلاتر' : 'Reset Filters'}
        </button>
      )}
    </div>
  ) : null;

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      style={{
        maxWidth: '1240px',
        margin: '0 auto',
        padding: '24px 20px 120px',
        fontFamily: 'var(--font-arabic)',
        boxSizing: 'border-box',
      }}
    >
      {/* Print-specific CSS styles */}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #exam-printable-student-sheet,
          #exam-printable-student-sheet * { visibility: visible !important; }
          #exam-printable-student-sheet {
            display: block !important;
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            padding: 10mm 14mm !important;
            background: #ffffff !important;
            color: #000000 !important;
          }
          .screen-only-modal, .no-print, nav, aside, header, footer, button { display: none !important; }
          .print-break-inside-avoid { page-break-inside: avoid !important; break-inside: avoid !important; }
          @page { size: A4 portrait; margin: 10mm; }
        }
        @media screen {
          .print-only-container { display: none !important; }
        }
      `}</style>

      {/* Inline Toast Feedback Banner */}
      {feedback && (
        <div
          role="status"
          style={{
            marginBottom: '16px',
            padding: '11px 16px',
            borderRadius: '10px',
            backgroundColor: feedback.type === 'error' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)',
            border: `1px solid ${feedback.type === 'error' ? 'rgba(239, 68, 68, 0.3)' : 'rgba(16, 185, 129, 0.3)'}`,
            color: feedback.type === 'error' ? '#EF4444' : 'var(--success)',
            fontSize: '13px',
            fontWeight: '700',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {feedback.type === 'error' ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0 }}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* VIEW 1: CENTER EXAMS LIST */}
      {viewMode === 'list' && (
        <ExamsListView
          exams={exams}
          filteredExams={filteredExams}
          isLoading={isLoading}
          loadError={loadError}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          isAr={isAr}
          isDark={isDark}
          busyExamId={busyExamId}
          onRetry={fetchAll}
          allowCreate={false}
          allowDuplicate={false}
          allowDelete={false}
          badgeText={isAr ? 'امتحانات ونتائج مجموعات السنتر' : 'Center Cohorts Exams & Results'}
          titleText={isAr ? 'الامتحانات ومراجعة نتائج الطلاب' : 'Center Exams & Student Results'}
          subtitleText={isAr
            ? 'جميع الاختبارات التي ينشئها معلمو السنتر لمجموعاتهم تظهر هنا تلقائياً لمتابعة الإجابات والدرجات والطباعة'
            : 'All exams created by affiliated teachers for your cohorts sync here automatically for grading, results, and printing'}
          emptyTitleText={isAr ? 'لا توجد اختبارات مرتبطة بمجموعات السنتر بعد' : 'No cohort exams synced yet'}
          emptySubtitleText={isAr
            ? 'عندما يقوم أي معلم معتمد بالسنتر بإنشاء امتحان لمجموعته، سيظهر هنا تلقائياً مع نتائج جميع الطلاب.'
            : 'When an affiliated teacher creates an exam for their assigned center group, it will appear here automatically.'}
          extraFilters={extraFiltersNode}
          onOpenExam={(id) => handleOpenExam(id, 'questions')}
          onOpenSubmissions={(id) => handleOpenExam(id, 'submissions')}
          onToggleStatus={handleToggleStatus}
          onToggleResults={handleToggleResults}
        />
      )}

      {/* VIEW 2: CENTER EXAM DETAIL WORKSPACE */}
      {viewMode === 'detail' && selectedExam && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Top Action Bar */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 12px',
                  borderRadius: '7px',
                  backgroundColor: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                  fontSize: '12px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                <ArrowRight size={14} style={{ transform: isRtl ? 'none' : 'rotate(180deg)' }} />
                <span>{isAr ? 'الرجوع للاختبارات' : 'Back'}</span>
              </button>

              {selectedExam.studyGroupNameAr && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11.5px', fontWeight: '800', color: 'var(--primary)', backgroundColor: 'var(--primary-surface)', padding: '4px 9px', borderRadius: '6px' }}>
                  <Users size={12} />
                  <span>{selectedExam.studyGroupNameAr}</span>
                </span>
              )}

              {selectedExam.teacherNameAr && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11.5px', fontWeight: '700', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-subtle)', padding: '4px 9px', borderRadius: '6px' }}>
                  <Building2 size={12} />
                  <span>{isAr ? `أ/ ${selectedExam.teacherNameAr}` : selectedExam.teacherNameAr}</span>
                </span>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={busyExamId === selectedExam.id}
                onClick={() => handleToggleStatus(selectedExam.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '6px 12px',
                  borderRadius: '7px',
                  border: `1px solid ${selectedExam.status === 'active' ? 'var(--primary)' : 'var(--border-subtle)'}`,
                  backgroundColor: selectedExam.status === 'active' ? 'var(--primary-surface)' : 'var(--bg-subtle)',
                  color: selectedExam.status === 'active' ? 'var(--primary)' : 'var(--text-secondary)',
                  fontSize: '11.5px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                {selectedExam.status === 'active' ? <Unlock size={12} /> : <Lock size={12} />}
                <span>{selectedExam.status === 'active' ? (isAr ? 'متاح للطلاب' : 'Open') : (isAr ? 'مغلق' : 'Closed')}</span>
              </button>

              <button
                type="button"
                disabled={busyExamId === selectedExam.id}
                onClick={() => handleToggleResults(selectedExam.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '6px 12px',
                  borderRadius: '7px',
                  border: `1px solid ${selectedExam.showResults !== false ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.3)'}`,
                  backgroundColor: selectedExam.showResults !== false
                    ? (isDark ? 'rgba(16, 185, 129, 0.15)' : '#ECFDF5')
                    : (isDark ? 'rgba(245, 158, 11, 0.15)' : '#FFFBEB'),
                  color: selectedExam.showResults !== false ? 'var(--success)' : '#D97706',
                  fontSize: '11.5px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                {selectedExam.showResults !== false ? <Eye size={12} /> : <EyeOff size={12} />}
                <span>{selectedExam.showResults !== false ? (isAr ? 'النتيجة: معلنة' : 'Results: On') : (isAr ? 'النتيجة: محجوبة' : 'Results: Off')}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowPrintModal(true)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '6px 12px',
                  borderRadius: '7px',
                  backgroundColor: 'var(--bg-surface-elevated)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                  fontSize: '11.5px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                <Printer size={13} color="var(--primary)" />
                <span>{isAr ? 'طباعة PDF' : 'Print PDF'}</span>
              </button>
            </div>
          </div>

          {/* Exam Specs Summary Card */}
          <div style={{
            backgroundColor: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-lg)',
            padding: '16px 18px',
            boxShadow: 'var(--shadow-xs)',
          }}>
            <h2 style={{ fontSize: '17.5px', fontWeight: '900', color: 'var(--text-primary)', margin: '0 0 10px' }}>
              {isAr ? selectedExam.titleAr : (selectedExam.titleEn || selectedExam.titleAr)}
            </h2>

            <div style={{
              display: 'flex',
              gap: '14px',
              flexWrap: 'wrap',
              fontSize: '12px',
              color: 'var(--text-secondary)',
              borderTop: '1px solid var(--border-subtle)',
              paddingTop: '10px',
              alignItems: 'center',
            }}>
              <span>{isAr ? 'الأسئلة:' : 'Questions:'} <strong style={{ color: 'var(--text-primary)' }}>{(selectedExam.questions || []).length}</strong></span>
              <span>{isAr ? 'المدة:' : 'Duration:'} <strong style={{ color: 'var(--text-primary)' }}>{selectedExam.durationMinutes} {isAr ? 'دقيقة' : 'min'}</strong></span>
              <span>{isAr ? 'الدرجة الكلية:' : 'Full Mark:'} <strong style={{ color: 'var(--primary)' }}>{selectedExam.fullMark} {isAr ? 'درجة' : 'pts'}</strong></span>
              <span>{isAr ? 'درجة النجاح:' : 'Pass Score:'} <strong style={{ color: 'var(--success)' }}>{selectedExam.passScore} {isAr ? 'درجة' : 'pts'}</strong></span>
              {selectedExam.dueDate && (
                <span>{isAr ? 'آخر موعد:' : 'Due:'} <strong style={{ color: 'var(--text-primary)' }}>{selectedExam.dueDate}</strong></span>
              )}
            </div>
          </div>

          {/* 2-Tab Navigation: Questions vs Student Submissions & Grading */}
          <div style={{
            display: 'flex',
            gap: '8px',
            borderBottom: '1px solid var(--border-subtle)',
            paddingBottom: '10px',
            flexWrap: 'wrap',
          }}>
            <button
              type="button"
              onClick={() => setDetailTab('questions')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '9px 16px',
                borderRadius: '8px',
                border: `1.5px solid ${detailTab === 'questions' ? 'var(--primary)' : 'var(--border-subtle)'}`,
                backgroundColor: detailTab === 'questions' ? 'rgba(0, 102, 204, 0.1)' : 'var(--bg-surface-elevated)',
                color: detailTab === 'questions' ? 'var(--primary)' : 'var(--text-secondary)',
                fontSize: '13px',
                fontWeight: '800',
                cursor: 'pointer',
              }}
            >
              <ClipboardList size={15} />
              <span>{isAr ? 'الأسئلة ونموذج الإجابة' : 'Questions & Answer Key'}</span>
              <span style={{
                fontSize: '11px',
                padding: '1px 7px',
                borderRadius: '999px',
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-primary)',
              }}>
                {(selectedExam.questions || []).length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setDetailTab('submissions')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '9px 16px',
                borderRadius: '8px',
                border: `1.5px solid ${detailTab === 'submissions' ? 'var(--primary)' : Number(selectedExam.pendingGradingCount || 0) > 0 ? 'rgba(245, 158, 11, 0.45)' : 'var(--border-subtle)'}`,
                backgroundColor: detailTab === 'submissions' ? 'rgba(0, 102, 204, 0.1)' : 'var(--bg-surface-elevated)',
                color: detailTab === 'submissions' ? 'var(--primary)' : 'var(--text-secondary)',
                fontSize: '13px',
                fontWeight: '800',
                cursor: 'pointer',
              }}
            >
              <FileCheck size={15} />
              <span>{isAr ? 'إجابات الطلاب والدرجات' : 'Student Submissions & Scores'}</span>
              <span style={{
                fontSize: '11px',
                padding: '1px 7px',
                borderRadius: '999px',
                backgroundColor: Number(selectedExam.pendingGradingCount || 0) > 0 ? 'rgba(245, 158, 11, 0.18)' : 'var(--bg-subtle)',
                color: Number(selectedExam.pendingGradingCount || 0) > 0 ? '#D97706' : 'var(--text-primary)',
                fontWeight: '900',
              }}>
                {Number(selectedExam.pendingGradingCount || 0) > 0
                  ? (isAr ? `${selectedExam.pendingGradingCount} للتصحيح` : `${selectedExam.pendingGradingCount} pending`)
                  : Number(selectedExam.submissionsCount || 0)}
              </span>
            </button>
          </div>

          {/* Active Detail Tab Content */}
          {detailTab === 'questions' ? (
            <ExamQuestionsTab
              exam={selectedExam}
              isAr={isAr}
              isDark={isDark}
              readOnly
            />
          ) : (
            <ExamSubmissionsTab
              exam={selectedExam}
              isAr={isAr}
              isDark={isDark}
              refreshKey={submissionsRefreshKey}
              examsApi={centerApi.exams}
              onOpenGradeModal={(submissionId) => setGradingSubmissionId(submissionId)}
            />
          )}
        </div>
      )}

      {/* STUDENT SUBMISSION REVIEW & ESSAY GRADING MODAL */}
      {gradingSubmissionId && selectedExam && (
        <SubmissionGradingModal
          examId={selectedExam.id}
          examPassScore={selectedExam.passScore}
          submissionId={gradingSubmissionId}
          isAr={isAr}
          isDark={isDark}
          examsApi={centerApi.exams}
          onClose={() => setGradingSubmissionId(null)}
          onGraded={handleSubmissionGraded}
        />
      )}

      {/* PRINT EXAM PAPER MODAL */}
      {showPrintModal && selectedExam && (
        <ExamPrintModal
          exam={selectedExam}
          printMode={printMode}
          setPrintMode={setPrintMode}
          isAr={isAr}
          isDark={isDark}
          onClose={() => setShowPrintModal(false)}
        />
      )}

      {/* PRINT-ONLY DOM SHEET */}
      <div id="exam-printable-student-sheet" className="print-only-container">
        <PrintableExamSheet exam={selectedExam} mode={printMode} />
      </div>
    </div>
  );
};

export default CenterExamsView;
