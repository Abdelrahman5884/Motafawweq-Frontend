import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { useSetBreadcrumbs } from '../../context/BreadcrumbContext';
import { useCenterNotifications } from '../../hooks/useCenterNotifications';
import { useLiveSync } from '../../hooks/useLiveSync';
import { centerApi } from '../../services/centerApi';
import {
  HomeworkListView,
  HomeworkDetailView,
  HomeworkGradingDesk,
  AttachmentPreviewModal,
} from '../../features/teacher/homework';

const ASSISTANT_NAME_STORAGE_KEY = 'motafawweq_center_active_assistant_name';

export const CenterHomeworkView = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { lang, isRtl } = useLanguage();
  const { isDark } = useTheme();
  const { liveRevision } = useCenterNotifications();
  const isAr = lang === 'ar';

  const [homeworks, setHomeworks] = useState([]);
  const [groupOptions, setGroupOptions] = useState([]);
  const [teacherOptions, setTeacherOptions] = useState([]);
  const [assistantOptions, setAssistantOptions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Navigation: 'list' | 'detail' | 'grading'
  const [viewMode, setViewMode] = useState('list');
  const [selectedHwId, setSelectedHwId] = useState(null);
  const [selectedSubmissionId, setSelectedSubmissionId] = useState(null);

  // Submissions for the active homework
  const [submissions, setSubmissions] = useState([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  const [submissionsError, setSubmissionsError] = useState('');

  // List filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [groupFilter, setGroupFilter] = useState(() => searchParams.get('groupId') || 'all');
  const [teacherFilter, setTeacherFilter] = useState('all');

  // Detail table filters
  const [tableSearchQuery, setTableSearchQuery] = useState('');
  const [tableStatusFilter, setTableStatusFilter] = useState('all');

  // Grading Desk state
  const [gradeInput, setGradeInput] = useState('');
  const [feedbackInput, setFeedbackInput] = useState('');
  const [assistantName, setAssistantName] = useState(() => {
    try {
      return window.sessionStorage.getItem(ASSISTANT_NAME_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [isSavingGrade, setIsSavingGrade] = useState(false);
  const [gradeError, setGradeError] = useState('');
  const [gradeSuccess, setGradeSuccess] = useState('');

  // Attachment preview
  const [previewAttachment, setPreviewAttachment] = useState(null);

  // Toast
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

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

  const handleAssistantNameChange = useCallback((val) => {
    setAssistantName(val);
    try {
      if (val.trim()) {
        window.sessionStorage.setItem(ASSISTANT_NAME_STORAGE_KEY, val);
      } else {
        window.sessionStorage.removeItem(ASSISTANT_NAME_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const fetchAll = useCallback(async () => {
    setLoadError('');
    try {
      const res = await centerApi.homeworks.list();
      const hwList = Array.isArray(res?.data) ? res.data : [];
      setHomeworks(hwList);
      setGroupOptions(Array.isArray(res?.meta?.groups) ? res.meta.groups : []);
      setTeacherOptions(Array.isArray(res?.meta?.teachers) ? res.meta.teachers : []);
      setAssistantOptions(Array.isArray(res?.meta?.assistants) ? res.meta.assistants : []);
    } catch (err) {
      setLoadError(
        err?.message || (isAr ? 'تعذر تحميل واجبات السنتر حالياً.' : 'Failed to load center homeworks.')
      );
    } finally {
      setIsLoading(false);
    }
  }, [isAr]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const res = await centerApi.homeworks.list();
        if (!active) return;
        setHomeworks(Array.isArray(res?.data) ? res.data : []);
        setGroupOptions(Array.isArray(res?.meta?.groups) ? res.meta.groups : []);
        setTeacherOptions(Array.isArray(res?.meta?.teachers) ? res.meta.teachers : []);
        setAssistantOptions(Array.isArray(res?.meta?.assistants) ? res.meta.assistants : []);
      } catch (err) {
        if (active) {
          setLoadError(
            err?.message || (isAr ? 'تعذر تحميل واجبات السنتر حالياً.' : 'Failed to load center homeworks.')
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
  }, [isAr]);

  useLiveSync(fetchAll, {
    enabled: !isLoading,
    intervalMs: 40000,
    revision: liveRevision,
  });

  const fetchSubmissions = useCallback(
    async (hwId) => {
      if (!hwId) return;
      setLoadingSubmissions(true);
      setSubmissionsError('');
      try {
        const res = await centerApi.homeworks.listSubmissions(hwId);
        const list = Array.isArray(res?.data) ? res.data : [];
        setSubmissions(list);
        if (res?.meta) {
          setHomeworks((prev) =>
            prev.map((hw) =>
              hw.id === hwId
                ? {
                    ...hw,
                    totalAssigned: res.meta.totalAssigned ?? hw.totalAssigned,
                    submittedCount: res.meta.submittedCount ?? hw.submittedCount,
                    gradedCount: res.meta.gradedCount ?? hw.gradedCount,
                    pendingGrading: res.meta.pendingGrading ?? hw.pendingGrading,
                    avgGrade: res.meta.avgGrade ?? hw.avgGrade,
                  }
                : hw
            )
          );
        }
      } catch (err) {
        setSubmissionsError(
          err?.message || (isAr ? 'تعذر تحميل تسليمات الطلاب.' : 'Failed to load student submissions.')
        );
      } finally {
        setLoadingSubmissions(false);
      }
    },
    [isAr]
  );

  const scopedHomeworks = useMemo(() => {
    return homeworks.filter((hw) => {
      if (groupFilter !== 'all' && String(hw.studyGroupId || '') !== String(groupFilter)) {
        return false;
      }
      if (teacherFilter !== 'all' && String(hw.teacherId || '') !== String(teacherFilter)) {
        return false;
      }
      return true;
    });
  }, [homeworks, groupFilter, teacherFilter]);

  const selectedHw = useMemo(
    () => homeworks.find((h) => h.id === selectedHwId) || null,
    [homeworks, selectedHwId]
  );

  const activeSubmission = useMemo(
    () => submissions.find((s) => s.id === selectedSubmissionId) || submissions[0] || null,
    [submissions, selectedSubmissionId]
  );

  useSetBreadcrumbs(
    (viewMode === 'detail' || viewMode === 'grading') && selectedHw
      ? [
          {
            labelAr: selectedHw.titleAr,
            labelEn: selectedHw.titleAr,
            onClick: () => setViewMode('list'),
          },
        ]
      : []
  );

  const handleOpenDetail = (hwId) => {
    setSelectedHwId(hwId);
    setViewMode('detail');
    setTableSearchQuery('');
    setTableStatusFilter('all');
    setSubmissions([]);
    fetchSubmissions(hwId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSubmissionForGrading = (sub) => {
    if (!sub) return;
    setSelectedSubmissionId(sub.id);
    setGradeInput(sub.score !== null && sub.score !== undefined ? String(sub.score) : '');
    setFeedbackInput(sub.feedbackAr || '');
    setGradeError('');
    setGradeSuccess('');
  };

  const handleOpenGradingDesk = (subId) => {
    const target = submissions.find((s) => s.id === subId);
    if (target) {
      handleSelectSubmissionForGrading(target);
      setViewMode('grading');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const applyGradedResult = (res) => {
    const updatedSub = res?.data;
    if (!updatedSub || !selectedHw) return;

    setSubmissions((prev) => prev.map((s) => (s.id === updatedSub.id ? updatedSub : s)));

    if (res?.meta) {
      setHomeworks((prev) =>
        prev.map((hw) =>
          hw.id === selectedHw.id
            ? {
                ...hw,
                totalAssigned: res.meta.totalAssigned ?? hw.totalAssigned,
                submittedCount: res.meta.submittedCount ?? hw.submittedCount,
                gradedCount: res.meta.gradedCount ?? hw.gradedCount,
                pendingGrading: res.meta.pendingGrading ?? hw.pendingGrading,
                avgGrade: res.meta.avgGrade ?? hw.avgGrade,
              }
            : hw
        )
      );
    }
  };

  const handleSaveGrading = async (e) => {
    if (e) e.preventDefault();
    if (!activeSubmission || !selectedHw || isSavingGrade) return;

    const maxGrade = Number(selectedHw.maxGrade || 20);
    const parsed = Number(gradeInput);
    if (gradeInput === '' || Number.isNaN(parsed) || parsed < 0 || parsed > maxGrade) {
      setGradeError(
        isAr
          ? `يرجى إدخال درجة صالحة بين 0 و ${maxGrade}.`
          : `Please enter a valid score between 0 and ${maxGrade}.`
      );
      return;
    }

    setIsSavingGrade(true);
    setGradeError('');
    setGradeSuccess('');

    try {
      const res = await centerApi.homeworks.gradeSubmission(selectedHw.id, activeSubmission.id, {
        status: 'graded',
        score: parsed,
        feedbackAr: feedbackInput.trim(),
        assistantName: assistantName.trim(),
      });
      applyGradedResult(res);
      setGradeSuccess(
        isAr
          ? `تم اعتماد الدرجة (${parsed}/${maxGrade}) وإرسال النتيجة للطالب وولي الأمر.`
          : `Grade (${parsed}/${maxGrade}) approved and sent to student.`
      );
      showToast(isAr ? 'تم اعتماد درجة الواجب بنجاح.' : 'Homework grade saved.');
    } catch (err) {
      setGradeError(err?.message || (isAr ? 'تعذر حفظ الدرجة. يرجى المحاولة مرة أخرى.' : 'Failed to save grade.'));
    } finally {
      setIsSavingGrade(false);
    }
  };

  const handleRejectSubmission = async () => {
    if (!activeSubmission || !selectedHw || isSavingGrade) return;

    setIsSavingGrade(true);
    setGradeError('');
    setGradeSuccess('');

    try {
      const res = await centerApi.homeworks.gradeSubmission(selectedHw.id, activeSubmission.id, {
        status: 'rejected',
        score: 0,
        feedbackAr:
          feedbackInput.trim() ||
          (isAr
            ? 'يرجى مراجعة الحل وإعادة رفع الملف بشكل واضح ومكتمل.'
            : 'Please review your solution and resubmit clearly.'),
        assistantName: assistantName.trim(),
      });
      applyGradedResult(res);
      setGradeInput('0');
      setGradeSuccess(
        isAr
          ? 'تم رفض التسليم وإخطار الطالب بإمكانية إعادة رفع الحل.'
          : 'Submission rejected; student can resubmit.'
      );
      showToast(isAr ? 'تم طلب إعادة تسليم الواجب من الطالب.' : 'Resubmission requested.');
    } catch (err) {
      setGradeError(err?.message || (isAr ? 'تعذر رفض التسليم. يرجى المحاولة مرة أخرى.' : 'Failed to reject submission.'));
    } finally {
      setIsSavingGrade(false);
    }
  };

  const extraFiltersNode =
    groupOptions.length > 0 || teacherOptions.length > 0 ? (
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        {groupOptions.length > 0 && (
          <select
            aria-label={isAr ? 'تصفية حسب المجموعة' : 'Filter by group'}
            value={groupFilter}
            onChange={(e) => {
              const val = e.target.value;
              setGroupFilter(val);
              if (val === 'all') {
                const next = new URLSearchParams(searchParams);
                next.delete('groupId');
                setSearchParams(next, { replace: true });
              } else {
                setSearchParams({ groupId: val }, { replace: true });
              }
            }}
            style={{
              padding: '7px 12px',
              borderRadius: '10px',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-primary)',
              fontSize: '12.5px',
              fontWeight: '700',
              fontFamily: 'inherit',
              outline: 'none',
              cursor: 'pointer',
            }}
          >
            <option value="all">{isAr ? 'كل المجموعات' : 'All Cohorts'}</option>
            {groupOptions.map((g) => (
              <option key={g.id} value={g.id}>
                {g.nameAr}
              </option>
            ))}
          </select>
        )}

        {teacherOptions.length > 0 && (
          <select
            aria-label={isAr ? 'تصفية حسب المعلم' : 'Filter by teacher'}
            value={teacherFilter}
            onChange={(e) => setTeacherFilter(e.target.value)}
            style={{
              padding: '7px 12px',
              borderRadius: '10px',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-primary)',
              fontSize: '12.5px',
              fontWeight: '700',
              fontFamily: 'inherit',
              outline: 'none',
              cursor: 'pointer',
            }}
          >
            <option value="all">{isAr ? 'كل المعلمين' : 'All Teachers'}</option>
            {teacherOptions.map((t) => (
              <option key={t.id} value={String(t.id)}>
                {isAr ? `أ/ ${t.name}` : t.name}
              </option>
            ))}
          </select>
        )}
      </div>
    ) : null;

  return (
    <div
      className="hw-container"
      style={{
        maxWidth: '1240px',
        margin: '0 auto',
        fontFamily: 'var(--font-arabic)',
        direction: isRtl ? 'rtl' : 'ltr',
        boxSizing: 'border-box',
      }}
    >
      <style>{`
        .hw-container { padding: 28px 24px 100px; }
        @keyframes hwSpin { to { transform: rotate(360deg); } }
        .hw-spin { animation: hwSpin 0.8s linear infinite; }
        @media (max-width: 768px) {
          .hw-container { padding: 16px 12px 100px !important; }
          .hw-header-row { flex-direction: column !important; align-items: stretch !important; gap: 14px !important; }
          .hw-submissions-table-wrap { display: none !important; }
          .hw-submissions-mobile-cards { display: flex !important; flex-direction: column !important; gap: 12px !important; width: 100% !important; }
        }
        @media (min-width: 769px) {
          .hw-submissions-table-wrap { display: block !important; }
          .hw-submissions-mobile-cards { display: none !important; }
        }
        .hw-grading-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.35fr) minmax(320px, 0.95fr);
          gap: 20px;
          align-items: start;
        }
        @media (max-width: 991px) {
          .hw-grading-grid { display: flex !important; flex-direction: column !important; gap: 16px !important; width: 100% !important; }
          .hw-grading-grid > div { width: 100% !important; max-width: 100% !important; box-sizing: border-box !important; }
        }
      `}</style>

      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            left: isRtl ? '24px' : 'auto',
            right: isRtl ? 'auto' : '24px',
            zIndex: 9999,
            backgroundColor: toast.type === 'error' ? '#EF4444' : '#059669',
            color: '#FFFFFF',
            padding: '11px 16px',
            borderRadius: '10px',
            boxShadow: 'var(--shadow-lg)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '13px',
            fontWeight: '800',
          }}
        >
          {toast.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{toast.message}</span>
        </div>
      )}

      {viewMode === 'list' && (
        <HomeworkListView
          homeworks={scopedHomeworks}
          availableCourses={[]}
          isLoading={isLoading}
          loadError={loadError}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          filterCourse="all"
          onFilterCourseChange={null}
          filterStatus={filterStatus}
          onFilterStatusChange={setFilterStatus}
          isAr={isAr}
          isDark={isDark}
          onRetry={fetchAll}
          onOpenCreate={null}
          onOpenEdit={null}
          onOpenDetail={handleOpenDetail}
          onPromptDelete={null}
          headerBadge={isAr ? 'مكتب الأسيستنت وتصحيح الواجبات' : 'Assistant & Center Homework Desk'}
          headerTitle={isAr ? 'الواجبات والتصحيح لمجموعات السنتر' : 'Center Cohorts Homework & Grading'}
          headerSubtitle={
            isAr
              ? 'جميع الواجبات التي ينشئها المعلمون لمجموعات السنتر تظهر هنا تلقائياً ليتولى الأسيستنت أو إدارة السنتر تصحيحها ورصد الدرجات.'
              : 'All homeworks created by affiliated teachers for your cohorts sync here automatically for Assistant and Center grading.'
          }
          extraFiltersNode={extraFiltersNode}
          showTeacherMeta
          emptyTitle={isAr ? 'لا توجد واجبات لمجموعات السنتر حتى الآن' : 'No center cohort homeworks yet'}
          emptySubtitle={
            isAr
              ? 'عندما يضيف المعلم واجباً لأي مجموعة تابعة للسنتر سيظهر هنا فوراً مع تسليمات الطلاب لتصحيحها.'
              : 'When an assigned teacher adds a homework for a center cohort, it appears here automatically.'
          }
        />
      )}

      {viewMode === 'detail' && selectedHw && (
        <HomeworkDetailView
          homework={selectedHw}
          submissions={submissions}
          loadingSubmissions={loadingSubmissions}
          submissionsError={submissionsError}
          searchQuery={tableSearchQuery}
          onSearchChange={setTableSearchQuery}
          statusFilter={tableStatusFilter}
          onStatusFilterChange={setTableStatusFilter}
          isAr={isAr}
          isRtl={isRtl}
          isDark={isDark}
          onBack={() => setViewMode('list')}
          onRefreshSubmissions={() => fetchSubmissions(selectedHw.id)}
          onOpenEdit={null}
          onPromptDelete={null}
          onPreviewAttachment={setPreviewAttachment}
          onOpenGradingDesk={handleOpenGradingDesk}
        />
      )}

      {viewMode === 'grading' && selectedHw && activeSubmission && (
        <HomeworkGradingDesk
          homework={selectedHw}
          submissions={submissions}
          activeSubmission={activeSubmission}
          gradeInput={gradeInput}
          onGradeInputChange={setGradeInput}
          feedbackInput={feedbackInput}
          onFeedbackInputChange={setFeedbackInput}
          isSavingGrade={isSavingGrade}
          gradeError={gradeError}
          gradeSuccess={gradeSuccess}
          isAr={isAr}
          isRtl={isRtl}
          isDark={isDark}
          onBack={() => setViewMode('detail')}
          onSelectSubmission={handleSelectSubmissionForGrading}
          onSaveGrading={handleSaveGrading}
          onRejectSubmission={handleRejectSubmission}
          onPreviewAttachment={setPreviewAttachment}
          assistants={assistantOptions}
          assistantName={assistantName}
          onAssistantNameChange={handleAssistantNameChange}
        />
      )}

      <AttachmentPreviewModal
        attachment={previewAttachment}
        isAr={isAr}
        onClose={() => setPreviewAttachment(null)}
      />
    </div>
  );
};

export default CenterHomeworkView;
