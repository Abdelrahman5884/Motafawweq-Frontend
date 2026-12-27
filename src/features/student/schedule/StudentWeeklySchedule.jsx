import React, { useState, useMemo, useCallback } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { useTheme } from '../../../context/ThemeContext';
import { useGroups } from '../../../context/GroupsContext';
import { useAuth } from '../../../context/AuthContext';
import {
  Calendar,
  Clock,
  Building2,
  BookOpen,
  MapPin,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Pencil,
  Check,
  AlertCircle,
  StickyNote,
  Target,
  Printer,
  RefreshCw,
} from 'lucide-react';
import {
  DAYS_CONFIG,
  NOTE_PRIORITIES,
  DEFAULT_SUBJECTS,
  getTodayDayKey,
  getColorPreset,
  parseTimeToMinutes,
  formatTimeTo12h,
  findScheduleConflict,
} from './scheduleUtils';
import { StudySessionModal } from './StudySessionModal';
import { ScheduleNoteModal } from './ScheduleNoteModal';
import { printStudentWeeklySchedule } from './studentSchedulePrintTemplate';

const EMPTY_TIMETABLE = () => ({
  saturday: [],
  sunday: [],
  monday: [],
  tuesday: [],
  wednesday: [],
  thursday: [],
  friday: [],
});

export const StudentWeeklySchedule = () => {
  const { lang } = useLanguage();
  const { isDark } = useTheme();
  const { currentUser } = useAuth();
  const isAr = lang === 'ar';

  const {
    groups,
    loadingGroups,
    groupsError,
    loadingSchedule,
    scheduleError,
    refreshGroups,
    enrolledStudents,
    studentStudySessions,
    addStudySession,
    updateStudySession,
    toggleStudySession,
    deleteStudySession,
    scheduleNotes,
    addScheduleNote,
    updateScheduleNote,
    toggleScheduleNote,
    deleteScheduleNote,
  } = useGroups();

  const todayKey = useMemo(() => getTodayDayKey(), []);

  const [selectedDayKey, setSelectedDayKey] = useState(todayKey);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'focus'
  const [filterType, setFilterType] = useState('all'); // 'all' | 'center' | 'study'
  const [busyIds, setBusyIds] = useState(() => new Set());

  // Add / Edit Study Session Modal State
  const [studyModalOpen, setStudyModalOpen] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState(null);
  const [isSavingStudy, setIsSavingStudy] = useState(false);
  const [studyServerError, setStudyServerError] = useState('');
  const [studyForm, setStudyForm] = useState({
    subject: DEFAULT_SUBJECTS[0],
    title: '',
    day: todayKey,
    startTime: '19:00',
    endTime: '21:00',
    notes: '',
    color: '#1588C7',
  });

  // Add / Edit Daily Note Modal State
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState(null); // { id, previousDay } | null
  const [isSavingNote, setIsSavingNote] = useState(false);
  const [noteServerError, setNoteServerError] = useState('');
  const [noteForm, setNoteForm] = useState({
    day: todayKey,
    text: '',
    time: '',
    priority: 'medium',
  });

  const studentNameAr = currentUser?.nameAr || currentUser?.name || '';
  const studentPhone = currentUser?.phone || '';

  // Strictly confirmed ENROLLED center groups only (matches backend overlap & timetable rules)
  const enrolledGroups = useMemo(() => {
    const list = Array.isArray(groups) ? groups : [];
    if (currentUser?.role === 'student') {
      return list.filter((g) => g.enrollmentStatus === 'enrolled');
    }
    return list.filter((g) => {
      const roster = enrolledStudents[g.id] || [];
      return roster.some(
        (s) =>
          s.nameAr === studentNameAr ||
          s.phone === studentPhone ||
          s.name === currentUser?.name
      );
    });
  }, [groups, enrolledStudents, studentNameAr, studentPhone, currentUser]);

  // 1. Unfiltered complete timetable (used for conflict checking, stats & print)
  const allTimetableByDay = useMemo(() => {
    const map = EMPTY_TIMETABLE();

    enrolledGroups.forEach((group) => {
      const slots = group.scheduleSlots || [];
      slots.forEach((slot) => {
        const d = String(slot.day || '').toLowerCase();
        if (!map[d]) return;

        const start = slot.startTime || '16:00';
        const end = slot.endTime || '18:00';
        const dur = Math.max(
          0,
          parseTimeToMinutes(end) - parseTimeToMinutes(start)
        );

        map[d].push({
          id: `center-slot-${group.id}-${slot.id}`,
          type: 'center',
          group,
          subject: isAr
            ? group.subjectAr || 'المادة الدراسية'
            : group.subjectEn || group.subjectAr || 'Subject',
          title: isAr
            ? group.nameAr || group.nameEn || ''
            : group.nameEn || group.nameAr || '',
          centerName: group.centerName || '',
          hall: slot.hall || group.hallName || (isAr ? 'القاعة الرئيسية' : 'Main Hall'),
          teacherName: group.teacherName || group.teacherNameAr || '',
          startTime: start,
          endTime: end,
          durationMinutes: dur || 120,
          priceEgp: group.priceEgp,
          joinCode: group.joinCode || '',
        });
      });
    });

    (studentStudySessions || []).forEach((sess) => {
      const d = String(sess.day || '').toLowerCase();
      if (!map[d]) return;

      const start = sess.startTime || '19:00';
      const end = sess.endTime || '21:00';
      const computedDur =
        Number(sess.durationMinutes) > 0
          ? Number(sess.durationMinutes)
          : Math.max(15, parseTimeToMinutes(end) - parseTimeToMinutes(start));

      map[d].push({
        id: sess.id,
        type: 'study',
        subject: sess.subject || (isAr ? 'مذاكرة عامة' : 'General Study'),
        title: sess.title || '',
        startTime: start,
        endTime: end,
        durationMinutes: computedDur,
        isCompleted: Boolean(sess.isCompleted),
        color: sess.color || '#1588C7',
        notes: sess.notes || '',
      });
    });

    Object.keys(map).forEach((k) => {
      map[k].sort((a, b) =>
        (a.startTime || '00:00').localeCompare(b.startTime || '00:00')
      );
    });

    return map;
  }, [enrolledGroups, studentStudySessions, isAr]);

  // 2. Filtered timetable for display
  const filteredTimetableByDay = useMemo(() => {
    const map = EMPTY_TIMETABLE();
    Object.keys(map).forEach((dayKey) => {
      map[dayKey] = (allTimetableByDay[dayKey] || []).filter(
        (item) => filterType === 'all' || item.type === filterType
      );
    });
    return map;
  }, [allTimetableByDay, filterType]);

  // Weekly KPI statistics (used for print summary)
  const stats = useMemo(() => {
    let totalCenterSessions = 0;
    enrolledGroups.forEach((g) => {
      totalCenterSessions += (g.scheduleSlots || []).length;
    });

    const studyList = studentStudySessions || [];
    const totalStudySessions = studyList.length;
    const completedStudySessions = studyList.filter((s) => s.isCompleted).length;
    const totalStudyMinutes = studyList.reduce((acc, s) => {
      const explicit = Number(s.durationMinutes);
      if (explicit > 0) return acc + explicit;
      const diff = parseTimeToMinutes(s.endTime) - parseTimeToMinutes(s.startTime);
      return acc + (diff > 0 ? diff : 60);
    }, 0);
    const completionRate =
      totalStudySessions > 0
        ? Math.round((completedStudySessions / totalStudySessions) * 100)
        : 0;

    return {
      totalCenterSessions,
      totalStudySessions,
      completedStudySessions,
      totalStudyMinutes,
      completionRate,
    };
  }, [enrolledGroups, studentStudySessions]);

  const availableSubjects = useMemo(() => {
    const enrolledSubjs = enrolledGroups
      .map((g) => (g.subjectAr || '').trim())
      .filter(Boolean);
    return Array.from(new Set([...enrolledSubjs, ...DEFAULT_SUBJECTS]));
  }, [enrolledGroups]);

  // Conflict check against ALL sessions (unfiltered!)
  const studyConflictError = useMemo(
    () =>
      findScheduleConflict({
        day: studyForm.day,
        startTime: studyForm.startTime,
        endTime: studyForm.endTime,
        allTimetableByDay,
        editingSessionId,
        isAr,
      }),
    [
      studyForm.day,
      studyForm.startTime,
      studyForm.endTime,
      allTimetableByDay,
      editingSessionId,
      isAr,
    ]
  );

  const totalUnfilteredCount = stats.totalCenterSessions + stats.totalStudySessions;

  const markBusy = useCallback((id, busy) => {
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  // Study Session Modal Handlers
  const closeStudyModal = useCallback(() => {
    setStudyModalOpen(false);
    setEditingSessionId(null);
    setStudyServerError('');
  }, []);

  const openCreateStudyModal = useCallback(
    (dayKey) => {
      setEditingSessionId(null);
      setStudyServerError('');
      setStudyForm({
        subject: availableSubjects[0] || DEFAULT_SUBJECTS[0],
        title: '',
        day: dayKey || selectedDayKey,
        startTime: '19:00',
        endTime: '21:00',
        notes: '',
        color: '#1588C7',
      });
      setStudyModalOpen(true);
    },
    [availableSubjects, selectedDayKey]
  );

  const openEditStudyModal = useCallback(
    (item, dayKey) => {
      setEditingSessionId(item.id);
      setStudyServerError('');
      setStudyForm({
        subject: item.subject || availableSubjects[0] || DEFAULT_SUBJECTS[0],
        title: item.title || '',
        day: dayKey || selectedDayKey,
        startTime: item.startTime || '19:00',
        endTime: item.endTime || '21:00',
        notes: item.notes || '',
        color: item.color || '#1588C7',
      });
      setStudyModalOpen(true);
    },
    [availableSubjects, selectedDayKey]
  );

  const handleSaveStudySession = async (e) => {
    e.preventDefault();
    if (
      (studyForm.subject || '').trim().length < 2 ||
      studyForm.title.trim().length < 2 ||
      studyConflictError ||
      isSavingStudy
    ) {
      return;
    }

    setIsSavingStudy(true);
    setStudyServerError('');

    const startMin = parseTimeToMinutes(studyForm.startTime);
    const endMin = parseTimeToMinutes(studyForm.endTime);
    const computedDuration = Math.max(15, endMin - startMin);

    try {
      const payload = {
        ...studyForm,
        subject: studyForm.subject.trim(),
        title: studyForm.title.trim(),
        notes: (studyForm.notes || '').trim(),
        durationMinutes: computedDuration,
      };
      if (editingSessionId) {
        await updateStudySession(editingSessionId, payload);
      } else {
        await addStudySession(payload);
      }
      setSelectedDayKey(studyForm.day);
      closeStudyModal();
    } catch (err) {
      const firstErr = err?.errors ? Object.values(err.errors)[0]?.[0] : null;
      setStudyServerError(
        firstErr ||
          err?.message ||
          (isAr ? 'تعذر حفظ جلسة المذاكرة.' : 'Failed to save study session.')
      );
    } finally {
      setIsSavingStudy(false);
    }
  };

  // Daily Note Modal Handlers
  const closeNoteModal = useCallback(() => {
    setNoteModalOpen(false);
    setEditingNote(null);
    setNoteServerError('');
  }, []);

  const openCreateNoteModal = useCallback(
    (dayKey) => {
      setEditingNote(null);
      setNoteServerError('');
      setNoteForm({
        day: dayKey || selectedDayKey,
        text: '',
        time: '',
        priority: 'medium',
      });
      setNoteModalOpen(true);
    },
    [selectedDayKey]
  );

  const openEditNoteModal = useCallback((note, dayKey) => {
    setEditingNote({ id: note.id, previousDay: dayKey });
    setNoteServerError('');
    setNoteForm({
      day: dayKey,
      text: note.text || '',
      time: note.time || '',
      priority: note.priority || 'medium',
    });
    setNoteModalOpen(true);
  }, []);

  const handleSaveNote = async (e) => {
    e.preventDefault();
    if (!noteForm.text.trim() || isSavingNote) return;

    setIsSavingNote(true);
    setNoteServerError('');

    try {
      const payload = {
        day: noteForm.day,
        text: noteForm.text.trim(),
        time: noteForm.time || null,
        priority: noteForm.priority || 'medium',
      };
      if (editingNote) {
        await updateScheduleNote(editingNote.previousDay, editingNote.id, payload);
      } else {
        await addScheduleNote(noteForm.day, payload);
      }
      setSelectedDayKey(noteForm.day);
      closeNoteModal();
    } catch (err) {
      const firstErr = err?.errors ? Object.values(err.errors)[0]?.[0] : null;
      setNoteServerError(
        firstErr ||
          err?.message ||
          (isAr ? 'تعذر حفظ الملحوظة.' : 'Failed to save note.')
      );
    } finally {
      setIsSavingNote(false);
    }
  };

  const handleToggleStudy = async (id) => {
    if (busyIds.has(id)) return;
    markBusy(id, true);
    try {
      await toggleStudySession(id);
    } finally {
      markBusy(id, false);
    }
  };

  const handleDeleteStudy = async (id) => {
    if (busyIds.has(id)) return;
    markBusy(id, true);
    try {
      await deleteStudySession(id);
    } finally {
      markBusy(id, false);
    }
  };

  const handleToggleNote = async (dayKey, noteId) => {
    if (busyIds.has(noteId)) return;
    markBusy(noteId, true);
    try {
      await toggleScheduleNote(dayKey, noteId);
    } finally {
      markBusy(noteId, false);
    }
  };

  const handleDeleteNote = async (dayKey, noteId) => {
    if (busyIds.has(noteId)) return;
    markBusy(noteId, true);
    try {
      await deleteScheduleNote(dayKey, noteId);
    } finally {
      markBusy(noteId, false);
    }
  };

  const handlePrintSchedule = () => {
    printStudentWeeklySchedule({
      studentName: studentNameAr,
      timetableByDay: allTimetableByDay,
      scheduleNotes,
      stats,
      lang,
    });
  };

  const openDayFocus = (dayKey) => {
    setSelectedDayKey(dayKey);
    setViewMode('focus');
  };

  const isInitialLoading = (loadingGroups || loadingSchedule) && totalUnfilteredCount === 0;
  const activeError = scheduleError || groupsError;

  const selectedDayMeta = DAYS_CONFIG.find((d) => d.key === selectedDayKey) || DAYS_CONFIG[0];
  const focusItems = filteredTimetableByDay[selectedDayKey] || [];
  const focusNotes = scheduleNotes[selectedDayKey] || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0 }}>
      {/* ── ERROR ALERT WITH RETRY ── */}
      {activeError && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            padding: '12px 16px',
            borderRadius: '14px',
            backgroundColor: 'rgba(220, 38, 38, 0.08)',
            border: '1px solid rgba(220, 38, 38, 0.3)',
            color: '#DC2626',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span style={{ fontSize: '13px', fontWeight: '700' }}>{activeError}</span>
          </div>
          <button
            type="button"
            onClick={refreshGroups}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '8px',
              border: '1px solid rgba(220, 38, 38, 0.35)',
              backgroundColor: 'var(--bg-surface)',
              color: '#DC2626',
              fontSize: '12px',
              fontWeight: '800',
              cursor: 'pointer',
            }}
          >
            <RefreshCw size={13} />
            <span>{isAr ? 'إعادة المحاولة' : 'Retry'}</span>
          </button>
        </div>
      )}

      {/* ── COMPACT CONTROLS BAR ── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
          padding: '10px 12px',
          borderRadius: '14px',
          backgroundColor: isDark ? 'var(--bg-surface)' : '#EAF4FC',
          border: isDark ? '1px solid var(--border-subtle)' : '1px solid #C4DFF2',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {/* View Mode Switcher */}
          <div
            style={{
              display: 'inline-flex',
              backgroundColor: isDark ? 'var(--bg-subtle)' : '#FFFFFF',
              padding: '3px',
              borderRadius: '10px',
              border: isDark ? '1px solid var(--border-subtle)' : '1px solid #C4DFF2',
            }}
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '7px',
                border: 'none',
                backgroundColor: viewMode === 'grid' ? (isDark ? 'var(--primary)' : '#06254E') : 'transparent',
                color: viewMode === 'grid' ? '#FFFFFF' : 'var(--text-primary)',
                fontSize: '12px',
                fontWeight: '800',
                cursor: 'pointer',
              }}
            >
              <Calendar size={13} />
              <span>{isAr ? 'الأسبوع' : 'Week'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setViewMode('focus');
                setSelectedDayKey(todayKey);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '7px',
                border: 'none',
                backgroundColor: viewMode === 'focus' ? (isDark ? 'var(--primary)' : '#06254E') : 'transparent',
                color: viewMode === 'focus' ? '#FFFFFF' : 'var(--text-primary)',
                fontSize: '12px',
                fontWeight: '800',
                cursor: 'pointer',
              }}
            >
              <Target size={13} />
              <span>{isAr ? 'اليوم' : 'Day'}</span>
            </button>
          </div>

          {/* Type Filter Pills */}
          <div
            style={{
              display: 'inline-flex',
              backgroundColor: isDark ? 'var(--bg-subtle)' : '#FFFFFF',
              padding: '3px',
              borderRadius: '10px',
              border: isDark ? '1px solid var(--border-subtle)' : '1px solid #C4DFF2',
            }}
          >
            {[
              { id: 'all', ar: 'الكل', en: 'All' },
              { id: 'center', ar: 'سنتر', en: 'Center' },
              { id: 'study', ar: 'مذاكرة', en: 'Study' },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setFilterType(pill.id)}
                style={{
                  padding: '5px 10px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: filterType === pill.id ? (isDark ? 'var(--bg-surface)' : '#0E6BA8') : 'transparent',
                  color: filterType === pill.id ? (isDark ? 'var(--primary)' : '#FFFFFF') : 'var(--text-secondary)',
                  fontWeight: filterType === pill.id ? '800' : '600',
                  fontSize: '12px',
                  cursor: 'pointer',
                }}
              >
                {isAr ? pill.ar : pill.en}
              </button>
            ))}
          </div>
        </div>

        {/* Print + Add Study Session */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handlePrintSchedule}
            title={isAr ? 'طباعة' : 'Print'}
            aria-label={isAr ? 'طباعة' : 'Print'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '8px 11px',
              borderRadius: '10px',
              border: isDark ? '1px solid var(--border-subtle)' : '1px solid #B5D5EC',
              backgroundColor: isDark ? 'var(--bg-surface)' : '#FFFFFF',
              color: isDark ? 'var(--text-secondary)' : '#06254E',
              fontSize: '12px',
              fontWeight: '700',
              cursor: 'pointer',
            }}
          >
            <Printer size={14} color="var(--primary)" />
            <span>{isAr ? 'طباعة' : 'Print'}</span>
          </button>

          <button
            type="button"
            onClick={() => openCreateStudyModal(selectedDayKey)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '8px 14px',
              borderRadius: '10px',
              backgroundColor: isDark ? 'var(--primary)' : '#0E6BA8',
              color: '#FFFFFF',
              border: 'none',
              fontSize: '12.5px',
              fontWeight: '800',
              cursor: 'pointer',
            }}
          >
            <Plus size={15} />
            <span>{isAr ? 'إضافة جلسة' : 'Add Session'}</span>
          </button>
        </div>
      </div>

      {/* ── INITIAL LOADING SKELETON ── */}
      {isInitialLoading && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 172px), 1fr))',
            gap: '12px',
          }}
        >
          {DAYS_CONFIG.map((day) => (
            <div
              key={day.key}
              style={{
                backgroundColor: 'var(--bg-surface-elevated)',
                borderRadius: '16px',
                border: '1px solid var(--border-subtle)',
                padding: '14px',
                minHeight: '220px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              <div style={{ height: '18px', width: '60%', borderRadius: '6px', backgroundColor: 'var(--bg-subtle)' }} />
              <div style={{ height: '74px', width: '100%', borderRadius: '10px', backgroundColor: 'var(--bg-subtle)' }} />
              <div style={{ height: '56px', width: '100%', borderRadius: '10px', backgroundColor: 'var(--bg-subtle)', opacity: 0.65 }} />
            </div>
          ))}
        </div>
      )}

      {/* ── FOCUS MODE DAY SELECTOR TABS ── */}
      {!isInitialLoading && viewMode === 'focus' && (
        <div
          style={{
            display: 'flex',
            gap: '6px',
            overflowX: 'auto',
            paddingBottom: '4px',
            scrollbarWidth: 'none',
          }}
        >
          {DAYS_CONFIG.map((day) => {
            const isToday = day.key === todayKey;
            const isSelected = day.key === selectedDayKey;
            const dayItems = filteredTimetableByDay[day.key] || [];
            const centerCount = dayItems.filter((i) => i.type === 'center').length;
            const studyCount = dayItems.filter((i) => i.type === 'study').length;

            return (
              <button
                key={day.key}
                type="button"
                onClick={() => setSelectedDayKey(day.key)}
                style={{
                  flex: '1 0 112px',
                  padding: '9px 12px',
                  borderRadius: '12px',
                  border: isSelected
                    ? '2px solid #0E6BA8'
                    : isToday
                      ? '1.5px solid #5CB6DB'
                      : isDark ? '1px solid var(--border-subtle)' : '1px solid #C4DFF2',
                  backgroundColor: isSelected
                    ? (isDark ? 'var(--primary-surface)' : '#06254E')
                    : (isDark ? 'var(--bg-surface-elevated)' : '#EAF4FC'),
                  cursor: 'pointer',
                  textAlign: 'center',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '3px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
                  <span
                    style={{
                      fontSize: '13px',
                      fontWeight: isSelected || isToday ? '900' : '700',
                      color: isSelected ? (isDark ? 'var(--primary)' : '#FFFFFF') : 'var(--text-primary)',
                    }}
                  >
                    {isAr ? day.ar : day.en}
                  </span>
                  {isToday && (
                    <span
                      style={{
                        fontSize: '8.5px',
                        fontWeight: '900',
                        padding: '1px 5px',
                        borderRadius: '4px',
                        backgroundColor: isSelected && !isDark ? '#5CB6DB' : 'var(--primary)',
                        color: isSelected && !isDark ? '#06254E' : '#FFFFFF',
                      }}
                    >
                      {isAr ? 'اليوم' : 'Today'}
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px', fontSize: '10.5px' }}>
                  {centerCount > 0 && (
                    <span style={{ color: 'var(--primary)', fontWeight: '800' }}>
                      {centerCount} {isAr ? 'سنتر' : 'Class'}
                    </span>
                  )}
                  {centerCount > 0 && studyCount > 0 && <span>•</span>}
                  {studyCount > 0 && (
                    <span style={{ color: '#7C3AED', fontWeight: '800' }}>
                      {studyCount} {isAr ? 'مذاكرة' : 'Study'}
                    </span>
                  )}
                  {centerCount === 0 && studyCount === 0 && (
                    <span style={{ color: 'var(--text-muted)', fontSize: '10px' }}>
                      {isAr ? 'راحة' : 'Rest'}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* ── VIEW MODE 1: 7-DAY GRID VIEW ── */}
      {!isInitialLoading && viewMode === 'grid' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 172px), 1fr))',
            gap: '12px',
            alignItems: 'stretch',
          }}
        >
          {DAYS_CONFIG.map((day) => {
            const isToday = day.key === todayKey;
            const isSelected = day.key === selectedDayKey;
            const items = filteredTimetableByDay[day.key] || [];
            const dayNotes = scheduleNotes[day.key] || [];

            return (
              <div
                key={day.key}
                onClick={() => setSelectedDayKey(day.key)}
                style={{
                  minWidth: 0,
                  overflow: 'hidden',
                  backgroundColor: isDark ? 'var(--bg-surface-elevated)' : '#FFFFFF',
                  borderRadius: '14px',
                  border: isToday
                    ? '2px solid #0E6BA8'
                    : isSelected
                      ? '1.5px solid #5CB6DB'
                      : isDark ? '1px solid var(--border-subtle)' : '1.5px solid #C6DDF0',
                  boxShadow: isToday
                    ? '0 6px 18px rgba(14, 107, 168, 0.14)'
                    : isDark ? 'var(--shadow-xs)' : '0 2px 8px rgba(6, 37, 78, 0.05)',
                  display: 'flex',
                  flexDirection: 'column',
                  height: '100%',
                  transition: 'box-shadow 0.18s ease',
                }}
              >
                {/* Column Day Header */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openDayFocus(day.key);
                  }}
                  title={isAr ? `عرض تفاصيل يوم ${day.ar}` : `Focus on ${day.en}`}
                  style={{
                    width: '100%',
                    padding: '11px 12px',
                    backgroundColor: isToday
                      ? (isDark ? 'rgba(92, 182, 219, 0.18)' : '#06254E')
                      : isDark ? 'var(--bg-subtle)' : '#E8F4FC',
                    border: 'none',
                    borderBottom: isToday
                      ? '1px solid rgba(14, 107, 168, 0.35)'
                      : isDark ? '1px solid var(--border-subtle)' : '1px solid #C6DDF0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '6px',
                    cursor: 'pointer',
                    textAlign: 'inherit',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', minWidth: 0 }}>
                    <span
                      style={{
                        fontSize: '13.5px',
                        fontWeight: '900',
                        color: isToday ? (isDark ? '#5CB6DB' : '#FFFFFF') : (isDark ? 'var(--text-primary)' : '#06254E'),
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {isAr ? day.ar : day.en}
                    </span>
                    {isToday && (
                      <span
                        style={{
                          fontSize: '9px',
                          fontWeight: '900',
                          padding: '1px 6px',
                          borderRadius: '4px',
                          backgroundColor: isDark ? '#5CB6DB' : '#5CB6DB',
                          color: '#06254E',
                          flexShrink: 0,
                        }}
                      >
                        {isAr ? 'اليوم' : 'Today'}
                      </span>
                    )}
                  </div>

                  {items.length > 0 && (
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: '900',
                        padding: '1px 7px',
                        borderRadius: '99px',
                        backgroundColor: isToday && !isDark ? 'rgba(255,255,255,0.18)' : isDark ? 'rgba(92,182,219,0.18)' : '#0E6BA8',
                        color: '#FFFFFF',
                        flexShrink: 0,
                      }}
                    >
                      {items.length}
                    </span>
                  )}
                </button>

                {/* Day Items List */}
                <div
                  style={{
                    padding: '10px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    flex: 1,
                    minWidth: 0,
                  }}
                >
                  {items.length === 0 ? (
                    <div
                      style={{
                        flex: 1,
                        minHeight: '92px',
                        padding: '16px 8px',
                        textAlign: 'center',
                        color: isDark ? 'var(--text-muted)' : '#64829E',
                        backgroundColor: isDark ? 'rgba(255,255,255,0.02)' : '#F4F9FD',
                        border: isDark ? '1px dashed var(--border-subtle)' : '1px dashed #C7DDF0',
                        borderRadius: '10px',
                        fontSize: '11.5px',
                        fontWeight: '700',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <span>{isAr ? 'فاضي' : 'Free'}</span>
                    </div>
                  ) : (
                    items.map((item) => {
                      const isCenter = item.type === 'center';
                      const preset = getColorPreset(item.color);
                      const accentColor = isCenter
                        ? '#0E6BA8'
                        : item.isCompleted
                          ? '#059669'
                          : preset.hex;
                      const cardBg = isCenter
                        ? isDark
                          ? 'rgba(21, 136, 199, 0.16)'
                          : '#E3F2FC'
                        : item.isCompleted
                          ? isDark
                            ? 'rgba(5, 150, 105, 0.16)'
                            : '#E7F8F0'
                          : isDark
                            ? preset.darkBg
                            : preset.lightBg;
                      const cardBorder = isCenter
                        ? (isDark ? 'rgba(92, 182, 219, 0.35)' : '#8CC5E8')
                        : item.isCompleted
                          ? (isDark ? 'rgba(5, 150, 105, 0.38)' : '#6EE7B7')
                          : preset.border;
                      const isBusy = busyIds.has(item.id);

                      return (
                        <div
                          key={item.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            openDayFocus(day.key);
                          }}
                          style={{
                            minWidth: 0,
                            overflow: 'hidden',
                            backgroundColor: cardBg,
                            border: `1.5px solid ${cardBorder}`,
                            borderRadius: '10px',
                            padding: '8px 9px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '3px',
                            cursor: 'pointer',
                            opacity: isBusy ? 0.65 : 1,
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '10.5px', fontWeight: '800', color: accentColor }}>
                              <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: accentColor, flexShrink: 0 }} />
                              <span>{formatTimeTo12h(item.startTime, isAr)}</span>
                            </span>
                            {!isCenter && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleToggleStudy(item.id);
                                }}
                                aria-label={isAr ? 'إنجاز' : 'Complete'}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  padding: 0,
                                  cursor: isBusy ? 'wait' : 'pointer',
                                  color: item.isCompleted ? '#059669' : 'var(--text-muted)',
                                  display: 'inline-flex',
                                }}
                              >
                                {item.isCompleted ? <CheckCircle2 size={14} /> : <Circle size={14} />}
                              </button>
                            )}
                          </div>

                          <div
                            title={item.title}
                            style={{
                              fontSize: '12px',
                              fontWeight: '800',
                              color: 'var(--text-primary)',
                              lineHeight: 1.35,
                              textDecoration: item.isCompleted ? 'line-through' : 'none',
                              opacity: item.isCompleted ? 0.65 : 1,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {item.title}
                          </div>

                          <div
                            style={{
                              fontSize: '10.5px',
                              fontWeight: '600',
                              color: 'var(--text-secondary)',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {isCenter ? (item.hall || item.subject) : item.subject}
                          </div>
                        </div>
                      );
                    })
                  )}

                  {/* Minimal Footer Add Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openCreateStudyModal(day.key);
                    }}
                    style={{
                      width: '100%',
                      marginTop: 'auto',
                      padding: '6px',
                      borderRadius: '8px',
                      border: isDark ? '1px dashed var(--border-medium)' : '1px dashed #9AC5E3',
                      backgroundColor: isDark ? 'transparent' : '#F2F8FD',
                      color: isDark ? 'var(--text-secondary)' : '#0E6BA8',
                      fontSize: '11px',
                      fontWeight: '800',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '3px',
                    }}
                  >
                    <Plus size={12} />
                    <span>{dayNotes.length > 0 ? `${isAr ? 'ملاحظات' : 'Notes'} (${dayNotes.length})` : (isAr ? 'إضافة' : 'Add')}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── VIEW MODE 2: EXPANDED DAY FOCUS ── */}
      {!isInitialLoading && viewMode === 'focus' && (
        <div
          style={{
            backgroundColor: 'var(--bg-surface-elevated)',
            borderRadius: '18px',
            border: selectedDayKey === todayKey ? '2px solid var(--primary)' : '1px solid var(--border-subtle)',
            padding: '22px',
            boxShadow: 'var(--shadow-sm)',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
            minWidth: 0,
          }}
        >
          {/* Day Focus Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              borderBottom: '1px solid var(--border-subtle)',
              paddingBottom: '16px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              <h2 style={{ fontSize: '18px', fontWeight: '900', color: 'var(--text-primary)', margin: 0 }}>
                {isAr ? selectedDayMeta.ar : selectedDayMeta.en}
              </h2>
              {selectedDayKey === todayKey && (
                <span
                  style={{
                    fontSize: '10.5px',
                    fontWeight: '900',
                    padding: '2px 8px',
                    borderRadius: '999px',
                    backgroundColor: 'var(--primary)',
                    color: '#FFFFFF',
                  }}
                >
                  {isAr ? 'اليوم' : 'Today'}
                </span>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => openCreateNoteModal(selectedDayKey)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '7px 12px',
                  borderRadius: '9px',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-primary)',
                  fontSize: '12px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                <StickyNote size={13} color="var(--primary)" />
                <span>{isAr ? 'ملحوظة' : 'Note'}</span>
              </button>

              <button
                type="button"
                onClick={() => openCreateStudyModal(selectedDayKey)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '7px 13px',
                  borderRadius: '9px',
                  backgroundColor: 'var(--primary)',
                  color: '#FFFFFF',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: '800',
                  cursor: 'pointer',
                }}
              >
                <Plus size={14} />
                <span>{isAr ? 'إضافة جلسة' : 'Add Session'}</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode('grid')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '7px 11px',
                  borderRadius: '9px',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'transparent',
                  color: 'var(--text-secondary)',
                  fontSize: '12px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                <span>{isAr ? 'الأسبوع' : 'Week'}</span>
              </button>
            </div>
          </div>

          {/* Expanded Session Cards */}
          {focusItems.length === 0 ? (
            <div
              style={{
                padding: '32px 20px',
                textAlign: 'center',
                backgroundColor: 'var(--bg-subtle)',
                borderRadius: '14px',
                color: 'var(--text-muted)',
              }}
            >
              <div style={{ fontSize: '14px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '12px' }}>
                {isAr ? 'لا توجد مواعيد اليوم.' : 'No sessions today.'}
              </div>
              <button
                type="button"
                onClick={() => openCreateStudyModal(selectedDayKey)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 15px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: 'var(--primary)',
                  color: '#FFFFFF',
                  fontSize: '12.5px',
                  fontWeight: '800',
                  cursor: 'pointer',
                }}
              >
                <Plus size={14} />
                <span>{isAr ? 'إضافة جلسة' : 'Add Session'}</span>
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {focusItems.map((item) => {
                const isCenter = item.type === 'center';
                const preset = getColorPreset(item.color);
                const accentColor = isCenter
                  ? '#1588C7'
                  : item.isCompleted
                    ? '#059669'
                    : preset.hex;
                const isBusy = busyIds.has(item.id);

                return (
                  <div
                    key={item.id}
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      border: `1px solid ${isCenter ? 'rgba(21, 136, 199, 0.28)' : item.isCompleted ? 'rgba(5, 150, 105, 0.35)' : preset.border}`,
                      borderRadius: '12px',
                      padding: '14px 16px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '12px',
                      minWidth: 0,
                      opacity: isBusy ? 0.65 : 1,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: '1 1 240px', minWidth: 0 }}>
                      <div
                        style={{
                          width: '38px',
                          height: '38px',
                          borderRadius: '10px',
                          backgroundColor: `${accentColor}1A`,
                          color: accentColor,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {isCenter ? <Building2 size={18} /> : <BookOpen size={18} />}
                      </div>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <h3
                          style={{
                            fontSize: '14.5px',
                            fontWeight: '800',
                            color: 'var(--text-primary)',
                            margin: 0,
                            textDecoration: item.isCompleted ? 'line-through' : 'none',
                            opacity: item.isCompleted ? 0.68 : 1,
                          }}
                        >
                          {item.title}
                        </h3>

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '10px',
                            marginTop: '4px',
                            fontSize: '12px',
                            color: 'var(--text-secondary)',
                            flexWrap: 'wrap',
                          }}
                        >
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: '700' }}>
                            <Clock size={12} color="var(--primary)" />
                            {formatTimeTo12h(item.startTime, isAr)} - {formatTimeTo12h(item.endTime, isAr)}
                          </span>
                          <span>•</span>
                          <span>{item.subject}</span>
                          {isCenter && item.hall && (
                            <>
                              <span>•</span>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                                <MapPin size={12} color="var(--primary)" />
                                {item.hall}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {!isCenter && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleStudy(item.id)}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '7px 12px',
                            borderRadius: '9px',
                            border: 'none',
                            backgroundColor: item.isCompleted ? '#059669' : 'var(--bg-subtle)',
                            color: item.isCompleted ? '#FFFFFF' : 'var(--text-primary)',
                            fontSize: '12px',
                            fontWeight: '800',
                            cursor: isBusy ? 'wait' : 'pointer',
                          }}
                        >
                          <Check size={13} />
                          <span>{item.isCompleted ? (isAr ? 'مكتملة' : 'Done') : (isAr ? 'تم' : 'Done')}</span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => openEditStudyModal(item, selectedDayKey)}
                          style={{
                            padding: '7px',
                            borderRadius: '8px',
                            border: '1px solid var(--border-subtle)',
                            backgroundColor: 'transparent',
                            color: 'var(--text-secondary)',
                            cursor: 'pointer',
                            display: 'inline-flex',
                          }}
                          title={isAr ? 'تعديل' : 'Edit'}
                          aria-label={isAr ? 'تعديل' : 'Edit'}
                        >
                          <Pencil size={13} />
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDeleteStudy(item.id)}
                          style={{
                            padding: '7px',
                            borderRadius: '8px',
                            border: '1px solid var(--border-subtle)',
                            backgroundColor: 'transparent',
                            color: '#DC2626',
                            cursor: isBusy ? 'wait' : 'pointer',
                            display: 'inline-flex',
                          }}
                          title={isAr ? 'حذف' : 'Delete'}
                          aria-label={isAr ? 'حذف' : 'Delete'}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Daily Notes Section */}
          <div
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderRadius: '14px',
              padding: '14px',
              border: '1px solid var(--border-subtle)',
              minWidth: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: focusNotes.length > 0 ? '10px' : '0', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                <StickyNote size={15} color="var(--primary)" />
                <h4 style={{ fontSize: '13.5px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
                  {isAr ? 'ملاحظات اليوم' : 'Day Notes'}
                </h4>
                {focusNotes.length > 0 && (
                  <span style={{ fontSize: '11px', fontWeight: '800', color: 'var(--primary)' }}>
                    ({focusNotes.length})
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => openCreateNoteModal(selectedDayKey)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--primary)',
                  fontSize: '12px',
                  fontWeight: '800',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <Plus size={13} />
                <span>{isAr ? 'إضافة' : 'Add'}</span>
              </button>
            </div>

            {focusNotes.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {focusNotes.map((note) => {
                  const prMeta = NOTE_PRIORITIES[note.priority] || NOTE_PRIORITIES.medium;
                  const isBusy = busyIds.has(note.id);
                  return (
                    <div
                      key={note.id}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: '10px',
                        backgroundColor: 'var(--bg-surface)',
                        borderRadius: '10px',
                        padding: '10px 12px',
                        border: '1px solid var(--border-subtle)',
                        minWidth: 0,
                        opacity: isBusy ? 0.65 : 1,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', flex: 1, minWidth: 0 }}>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleNote(selectedDayKey, note.id)}
                          aria-label={isAr ? 'تغيير حالة الإنجاز' : 'Toggle completion'}
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: isBusy ? 'wait' : 'pointer',
                            color: note.isDone ? '#059669' : 'var(--text-muted)',
                            padding: '1px 0 0',
                            flexShrink: 0,
                            display: 'inline-flex',
                          }}
                        >
                          {note.isDone ? <CheckCircle2 size={17} /> : <Circle size={17} />}
                        </button>

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <span
                            style={{
                              display: 'block',
                              fontSize: '12.5px',
                              fontWeight: '700',
                              lineHeight: 1.45,
                              color: 'var(--text-primary)',
                              textDecoration: note.isDone ? 'line-through' : 'none',
                              opacity: note.isDone ? 0.65 : 1,
                              overflowWrap: 'anywhere',
                              wordBreak: 'break-word',
                            }}
                          >
                            {note.text}
                          </span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
                            <span
                              style={{
                                fontSize: '10px',
                                fontWeight: '800',
                                padding: '1px 7px',
                                borderRadius: '999px',
                                backgroundColor: isDark ? prMeta.bgDark : prMeta.bgLight,
                                color: prMeta.color,
                                border: `1px solid ${prMeta.border}`,
                              }}
                            >
                              {isAr ? prMeta.labelAr : prMeta.labelEn}
                            </span>
                            {note.time && (
                              <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '3px', fontWeight: '700' }}>
                                <Clock size={11} />
                                {formatTimeTo12h(note.time, isAr)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => openEditNoteModal(note, selectedDayKey)}
                          title={isAr ? 'تعديل الملحوظة' : 'Edit note'}
                          aria-label={isAr ? 'تعديل الملحوظة' : 'Edit note'}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--text-muted)',
                            cursor: 'pointer',
                            padding: '4px',
                            display: 'inline-flex',
                          }}
                        >
                          <Pencil size={13} />
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDeleteNote(selectedDayKey, note.id)}
                          title={isAr ? 'حذف الملحوظة' : 'Delete note'}
                          aria-label={isAr ? 'حذف الملحوظة' : 'Delete note'}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#DC2626',
                            cursor: isBusy ? 'wait' : 'pointer',
                            padding: '4px',
                            display: 'inline-flex',
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── MODALS ── */}
      <StudySessionModal
        isOpen={studyModalOpen}
        isEditing={Boolean(editingSessionId)}
        formState={studyForm}
        onChange={setStudyForm}
        availableSubjects={availableSubjects}
        conflictError={studyConflictError}
        serverError={studyServerError}
        isSaving={isSavingStudy}
        isAr={isAr}
        onSubmit={handleSaveStudySession}
        onClose={closeStudyModal}
      />

      <ScheduleNoteModal
        isOpen={noteModalOpen}
        isEditing={Boolean(editingNote)}
        formState={noteForm}
        onChange={setNoteForm}
        serverError={noteServerError}
        isSaving={isSavingNote}
        isAr={isAr}
        isDark={isDark}
        onSubmit={handleSaveNote}
        onClose={closeNoteModal}
      />
    </div>
  );
};

export default StudentWeeklySchedule;
