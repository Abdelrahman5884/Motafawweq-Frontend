import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { studentApi } from '../../services/studentApi';
import { Pagination } from '../../components/common';
import { AiCreditMeterCard } from '../../components/billing/AiCreditMeterCard';
import { StudentAiCourseModal } from '../../features/student/smart-lecture';
import {
  FolderCheck,
  FolderPlus,
  Folder,
  Edit3,
  PlayCircle,
  Search,
  Brain,
  FileText,
  Layers,
  HelpCircle,
  Clock,
  Trash2,
  Plus,
  Calendar,
  Loader2,
  AlertCircle,
  Image as ImageIcon,
  Award,
  ArrowLeft,
  ArrowRight,
  X,
} from 'lucide-react';

export const StudentConvertedLecturesView = () => {
  const navigate = useNavigate();
  const { lang, isRtl } = useLanguage();
  const { currentUser, aiCredits, syncUserProfile } = useAuth();
  const isAr = lang === 'ar';
  const userScope = currentUser?.id ? String(currentUser.id) : 'guest';
  const [liveCredits, setLiveCredits] = useState(aiCredits || null);

  const [lectures, setLectures] = useState([]);
  const [aiCourses, setAiCourses] = useState([]);
  const [activeCourseFilter, setActiveCourseFilter] = useState('all'); // 'all' | 'uncategorized' | course.id
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [deleteCourseConfirmId, setDeleteCourseConfirmId] = useState(null);
  const [movingLectureId, setMovingLectureId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(9);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      studentApi.convertedLectures.list().catch(() => null),
      studentApi.aiCourses.list().catch(() => null),
      studentApi.billing.getCredits().catch(() => null),
    ])
      .then(([lecRes, courseRes, creditsRes]) => {
        if (!mounted) return;
        setLectures(Array.isArray(lecRes?.data) ? lecRes.data : []);
        setAiCourses(Array.isArray(courseRes?.data) ? courseRes.data : []);
        if (creditsRes?.data) {
          setLiveCredits(creditsRes.data);
          syncUserProfile?.({ ai_credits: creditsRes.data });
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [syncUserProfile]);

  useEffect(() => {
    const onAssistantRefresh = (e) => {
      const scope = e?.detail?.scope;
      if (scope === 'student_ai_courses' || scope === 'all') {
        studentApi.aiCourses
          .list()
          .then((res) => {
            if (Array.isArray(res?.data)) setAiCourses(res.data);
          })
          .catch(() => {});
      }
    };
    window.addEventListener('motafawweq:assistant-refresh', onAssistantRefresh);
    return () => window.removeEventListener('motafawweq:assistant-refresh', onAssistantRefresh);
  }, []);

  // Load latest saved quiz attempt per converted lecture from localStorage
  const latestQuizByLecture = useMemo(() => {
    const map = {};
    lectures.forEach((l) => {
      if (!l?.id) return;
      try {
        const saved = localStorage.getItem(`mtfq_converted_quiz_results_${userScope}_${l.id}`);
        const parsed = saved ? JSON.parse(saved) : [];
        if (Array.isArray(parsed) && parsed.length > 0) {
          map[l.id] = { latest: parsed[0], count: parsed.length };
        }
      } catch {
        // ignore
      }
    });
    return map;
  }, [lectures, userScope]);

  const stats = useMemo(() => {
    let totalQuizzes = 0;
    let totalAttachments = 0;
    lectures.forEach((l) => {
      if (l.outputs?.includes('quiz') || Number(l.questionsCount || 0) > 0) totalQuizzes += 1;
      totalAttachments += Number(l.attachmentsCount || 0);
    });
    return {
      total: lectures.length,
      quizzes: totalQuizzes,
      attachments: totalAttachments,
    };
  }, [lectures]);

  const handleOpenInLesson = (lecture) => {
    if (lecture.lessonId) {
      navigate(`/student/lesson?id=${encodeURIComponent(lecture.lessonId)}`);
    } else {
      handleOpenInStudio(lecture);
    }
  };

  const handleOpenInStudio = (lecture) => {
    if (lecture?.id) {
      navigate(`/student/smart-lecture?lecture=${encodeURIComponent(lecture.id)}`);
    } else {
      navigate('/student/smart-lecture');
    }
  };

  const handleOpenQuiz = (lecture) => {
    if (lecture?.id) {
      navigate(`/student/quiz?convertedLecture=${encodeURIComponent(lecture.id)}`);
    }
  };

  const handleDeleteLecture = async (id) => {
    try {
      await studentApi.convertedLectures.delete(id);
      setLectures((prev) => prev.filter((l) => l.id !== id));
    } catch {
      // ignore
    } finally {
      setDeleteConfirmId(null);
    }
  };

  const handleSaveCourse = async (payload) => {
    if (payload.id) {
      const res = await studentApi.aiCourses.update(payload.id, {
        title_ar: payload.title_ar,
        subject_ar: payload.subject_ar,
        description_ar: payload.description_ar,
        color: payload.color,
      });
      if (res?.data) {
        setAiCourses((prev) => prev.map((c) => (c.id === res.data.id ? res.data : c)));
        setLectures((prev) =>
          prev.map((l) =>
            l.aiCourseId === res.data.id
              ? { ...l, aiCourseTitleAr: res.data.titleAr, aiCourseColor: res.data.color }
              : l
          )
        );
      }
    } else {
      const res = await studentApi.aiCourses.create({
        title_ar: payload.title_ar,
        subject_ar: payload.subject_ar,
        description_ar: payload.description_ar,
        color: payload.color,
      });
      if (res?.data) {
        setAiCourses((prev) => [res.data, ...prev]);
        setActiveCourseFilter(res.data.id);
        setCurrentPage(1);
      }
    }
  };

  const handleDeleteCourse = async (courseId) => {
    try {
      await studentApi.aiCourses.delete(courseId);
      setAiCourses((prev) => prev.filter((c) => c.id !== courseId));
      setLectures((prev) =>
        prev.map((l) =>
          l.aiCourseId === courseId
            ? { ...l, aiCourseId: null, aiCourseTitleAr: null, aiCourseColor: null }
            : l
        )
      );
      if (activeCourseFilter === courseId) {
        setActiveCourseFilter('all');
      }
    } catch {
      // ignore
    } finally {
      setDeleteCourseConfirmId(null);
    }
  };

  const handleAssignLectureCourse = async (lectureId, targetCourseId) => {
    setMovingLectureId(lectureId);
    try {
      const res = await studentApi.convertedLectures.assignCourse(lectureId, targetCourseId || null);
      if (res?.data) {
        setLectures((prev) => prev.map((l) => (l.id === lectureId ? { ...l, ...res.data } : l)));
      }
    } catch {
      // ignore
    } finally {
      setMovingLectureId(null);
    }
  };

  const courseCounts = useMemo(() => {
    const counts = { uncategorized: 0 };
    lectures.forEach((l) => {
      if (l.aiCourseId) {
        counts[l.aiCourseId] = (counts[l.aiCourseId] || 0) + 1;
      } else {
        counts.uncategorized += 1;
      }
    });
    return counts;
  }, [lectures]);

  const activeCourseObj = useMemo(
    () => aiCourses.find((c) => c.id === activeCourseFilter) || null,
    [aiCourses, activeCourseFilter]
  );

  const filteredLectures = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return lectures.filter((item) => {
      if (activeCourseFilter === 'uncategorized' && item.aiCourseId) return false;
      if (activeCourseFilter !== 'all' && activeCourseFilter !== 'uncategorized' && item.aiCourseId !== activeCourseFilter) {
        return false;
      }
      if (!query) return true;
      const title = item.titleAr || item.titleEn || '';
      const subject = item.subjectAr || '';
      const courseName = item.aiCourseTitleAr || '';
      const topics = (item.keyTopics || []).join(' ');
      return (
        title.toLowerCase().includes(query) ||
        subject.toLowerCase().includes(query) ||
        courseName.toLowerCase().includes(query) ||
        topics.toLowerCase().includes(query)
      );
    });
  }, [lectures, searchQuery, activeCourseFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredLectures.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedLectures = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredLectures.slice(start, start + pageSize);
  }, [filteredLectures, safePage, pageSize]);

  return (
    <div
      style={{
        maxWidth: '1180px',
        margin: '0 auto',
        padding: '24px 20px 80px',
        fontFamily: isRtl ? 'var(--font-arabic, sans-serif)' : 'inherit',
        direction: isRtl ? 'rtl' : 'ltr',
      }}
    >
      {/* Live AI Credits Meter */}
      {(liveCredits || aiCredits) && (
        <div style={{ marginBottom: '18px' }}>
          <AiCreditMeterCard compact credits={liveCredits || aiCredits} lang={lang} isRtl={isRtl} role="student" />
        </div>
      )}

      {/* Modern Hero Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(6, 37, 78, 0.04) 0%, rgba(2, 132, 199, 0.07) 100%)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '22px',
          padding: '24px 26px',
          marginBottom: '22px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '18px',
        }}
      >
        <div style={{ minWidth: 0, flex: '1 1 320px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, #06254E 0%, #0284C7 100%)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                boxShadow: '0 6px 16px rgba(2, 132, 199, 0.25)',
              }}
            >
              <FolderCheck size={22} />
            </div>
            <div>
              <h1
                style={{
                  fontSize: '20px',
                  fontWeight: '900',
                  color: 'var(--text-primary)',
                  margin: 0,
                  letterSpacing: '-0.01em',
                }}
              >
                {isAr ? 'محاضراتي المحوّلة' : 'My Lectures'}
              </h1>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 14px',
              borderRadius: '12px',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              fontSize: '12px',
              fontWeight: '800',
              color: 'var(--text-secondary)',
            }}
          >
            <span style={{ color: 'var(--primary)', fontSize: '15px', fontWeight: '900' }}>{stats.total}</span>
            <span>{isAr ? 'محاضرة' : 'Lectures'}</span>
            <span style={{ opacity: 0.35 }}>|</span>
            <span style={{ color: '#059669', fontSize: '15px', fontWeight: '900' }}>{stats.quizzes}</span>
            <span>{isAr ? 'كويز' : 'Quizzes'}</span>
            <span style={{ opacity: 0.35 }}>|</span>
            <span style={{ color: '#D97706', fontSize: '15px', fontWeight: '900' }}>{stats.attachments}</span>
            <span>{isAr ? 'مرفق' : 'Files'}</span>
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingCourse(null);
              setCourseModalOpen(true);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '10px 16px',
              borderRadius: '13px',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--primary)',
              border: '1.5px solid var(--primary)',
              fontSize: '13px',
              fontWeight: '800',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            <FolderPlus size={16} />
            <span>{isAr ? 'مقرر جديد' : 'New Course'}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              navigate(
                activeCourseObj
                  ? `/student/smart-lecture?course=${encodeURIComponent(activeCourseObj.id)}`
                  : '/student/smart-lecture'
              )
            }
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '11px 18px',
              borderRadius: '13px',
              background: 'linear-gradient(135deg, #06254E 0%, #0284C7 100%)',
              color: '#FFFFFF',
              border: 'none',
              fontSize: '13px',
              fontWeight: '800',
              cursor: 'pointer',
              boxShadow: '0 6px 16px rgba(2, 132, 199, 0.25)',
              whiteSpace: 'nowrap',
            }}
          >
            <Plus size={16} />
            <span>
              {activeCourseObj
                ? isAr
                  ? `إضافة في ${activeCourseObj.titleAr}`
                  : `Add to ${activeCourseObj.titleAr}`
                : isAr
                  ? 'محاضرة جديدة'
                  : 'New Lecture'}
            </span>
          </button>
        </div>
      </div>

      {/* Personal AI Courses / Subjects Organization Strip */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '18px',
          padding: '16px 18px',
          marginBottom: '18px',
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
            <span style={{ fontSize: '14px', fontWeight: '900', color: 'var(--text-primary)' }}>
              {isAr ? 'مقرراتي وموادي الدراسية' : 'My Courses & Subjects'}
            </span>
            <span
              style={{
                fontSize: '11.5px',
                fontWeight: '800',
                padding: '2px 8px',
                borderRadius: '999px',
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              {aiCourses.length}
            </span>
          </div>

          {activeCourseObj && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => {
                  setEditingCourse(activeCourseObj);
                  setCourseModalOpen(true);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '5px 10px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-primary)',
                  fontSize: '11.5px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                <Edit3 size={12} />
                <span>{isAr ? 'تعديل المقرر' : 'Edit'}</span>
              </button>
              <button
                type="button"
                onClick={() => setDeleteCourseConfirmId(activeCourseObj.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '5px 10px',
                  borderRadius: '8px',
                  border: '1px solid rgba(239, 68, 68, 0.28)',
                  backgroundColor: 'rgba(239, 68, 68, 0.08)',
                  color: '#DC2626',
                  fontSize: '11.5px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                <Trash2 size={12} />
                <span>{isAr ? 'حذف المقرر' : 'Delete'}</span>
              </button>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => {
              setActiveCourseFilter('all');
              setCurrentPage(1);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 13px',
              borderRadius: '10px',
              border: `1.5px solid ${activeCourseFilter === 'all' ? 'var(--primary)' : 'var(--border-subtle)'}`,
              backgroundColor: activeCourseFilter === 'all' ? 'var(--primary-surface)' : 'var(--bg-subtle)',
              color: activeCourseFilter === 'all' ? 'var(--primary)' : 'var(--text-primary)',
              fontSize: '12.5px',
              fontWeight: '800',
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            <span>{isAr ? 'جميع المحاضرات' : 'All Lectures'}</span>
            <span
              style={{
                fontSize: '11px',
                fontWeight: '800',
                padding: '1px 7px',
                borderRadius: '999px',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-secondary)',
              }}
            >
              {lectures.length}
            </span>
          </button>

          {aiCourses.map((course) => {
            const active = activeCourseFilter === course.id;
            const accent = course.color || '#0284C7';
            const count = courseCounts[course.id] || 0;
            return (
              <button
                key={course.id}
                type="button"
                onClick={() => {
                  setActiveCourseFilter(course.id);
                  setCurrentPage(1);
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
                    padding: '1px 7px',
                    borderRadius: '999px',
                    backgroundColor: active ? `${accent}22` : 'var(--bg-surface)',
                    color: active ? accent : 'var(--text-muted)',
                  }}
                >
                  {count}
                </span>
              </button>
            );
          })}

          {courseCounts.uncategorized > 0 && aiCourses.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setActiveCourseFilter('uncategorized');
                setCurrentPage(1);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 13px',
                borderRadius: '10px',
                border: `1.5px solid ${activeCourseFilter === 'uncategorized' ? 'var(--primary)' : 'var(--border-subtle)'}`,
                backgroundColor: activeCourseFilter === 'uncategorized' ? 'var(--primary-surface)' : 'var(--bg-subtle)',
                color: activeCourseFilter === 'uncategorized' ? 'var(--primary)' : 'var(--text-secondary)',
                fontSize: '12.5px',
                fontWeight: '700',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              <span>{isAr ? 'بدون مقرر' : 'Uncategorized'}</span>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: '800',
                  padding: '1px 7px',
                  borderRadius: '999px',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-muted)',
                }}
              >
                {courseCounts.uncategorized}
              </span>
            </button>
          )}
        </div>

        {deleteCourseConfirmId && (
          <div
            style={{
              marginTop: '12px',
              padding: '10px 14px',
              borderRadius: '11px',
              backgroundColor: 'rgba(239, 68, 68, 0.08)',
              border: '1px solid rgba(239, 68, 68, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
              fontSize: '12.5px',
              fontWeight: '700',
              color: 'var(--text-primary)',
            }}
          >
            <span>
              {isAr
                ? 'هل تريد حذف هذا المقرر؟ ستبقى محاضراتك محفوظة ولن تُحذف.'
                : 'Delete this course? Your converted lectures will remain safely saved.'}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setDeleteCourseConfirmId(null)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-medium)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                  fontSize: '12px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => handleDeleteCourse(deleteCourseConfirmId)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#DC2626',
                  color: '#FFFFFF',
                  fontSize: '12px',
                  fontWeight: '800',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Search Bar */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '14px',
          padding: '11px 16px',
          marginBottom: '22px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          boxShadow: 'var(--shadow-xs)',
        }}
      >
        <Search size={17} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
        <input
          type="text"
          placeholder={isAr ? 'ابحث بعنوان المحاضرة أو المادة أو المحور...' : 'Search by lecture title, subject, or topic...'}
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setCurrentPage(1);
          }}
          style={{
            border: 'none',
            background: 'transparent',
            outline: 'none',
            color: 'var(--text-primary)',
            fontSize: '13.5px',
            width: '100%',
            fontFamily: 'inherit',
          }}
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCurrentPage(1);
            }}
            style={{
              border: 'none',
              background: 'var(--bg-subtle)',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              width: '24px',
              height: '24px',
              borderRadius: '7px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <X size={13} />
          </button>
        )}
      </div>

      {/* Loading Skeleton */}
      {loading ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
            gap: '18px',
          }}
        >
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              style={{
                height: '210px',
                borderRadius: '20px',
                backgroundColor: 'var(--bg-subtle)',
                border: '1px solid var(--border-subtle)',
                opacity: 0.7,
              }}
            />
          ))}
        </div>
      ) : filteredLectures.length > 0 ? (
        <>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
            gap: '18px',
          }}
        >
          {paginatedLectures.map((lecture) => {
            const hasQuiz = lecture.outputs?.includes('quiz') || Number(lecture.questionsCount || 0) > 0;
            const hasGraph = lecture.outputs?.includes('graph');
            const hasTranscript = lecture.outputs?.includes('transcript');
            const hasTopics = lecture.outputs?.includes('topics');
            const isProcessing = lecture.overallStatus === 'processing' || lecture.overallStatus === 'queued';
            const isFailed = lecture.overallStatus === 'failed';
            const tagLabel =
              [lecture.subjectAr, lecture.gradeAr].filter(Boolean).join(' • ') ||
              (isAr ? 'محاضرة تفاعلية' : 'Interactive Lecture');
            const quizRecord = latestQuizByLecture[lecture.id];

            return (
              <div
                key={lecture.id}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '20px',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: 'var(--shadow-xs)',
                  position: 'relative',
                }}
              >
                {/* Top subtle accent stripe */}
                <div
                  style={{
                    height: '4px',
                    width: '100%',
                    background: isFailed
                      ? '#EF4444'
                      : isProcessing
                        ? '#F59E0B'
                        : 'linear-gradient(90deg, #06254E 0%, #0284C7 100%)',
                  }}
                />

                <div style={{ padding: '18px 20px 16px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                  {/* Top Meta Row */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      marginBottom: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      {lecture.aiCourseTitleAr && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            fontSize: '11.5px',
                            fontWeight: '800',
                            padding: '3.5px 10px',
                            borderRadius: '8px',
                            backgroundColor: `${lecture.aiCourseColor || '#0284C7'}1A`,
                            color: lecture.aiCourseColor || 'var(--primary)',
                            border: `1px solid ${lecture.aiCourseColor || '#0284C7'}33`,
                          }}
                        >
                          <Folder size={11} />
                          <span>{lecture.aiCourseTitleAr}</span>
                        </span>
                      )}
                      {(!lecture.aiCourseTitleAr || tagLabel !== lecture.aiCourseTitleAr) && (
                        <span
                          style={{
                            fontSize: '11.5px',
                            fontWeight: '800',
                            padding: '3.5px 10px',
                            borderRadius: '8px',
                            backgroundColor: 'var(--primary-surface)',
                            color: 'var(--primary)',
                          }}
                        >
                          {tagLabel}
                        </span>
                      )}
                      {isProcessing && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '11px',
                            fontWeight: '700',
                            padding: '3px 8px',
                            borderRadius: '8px',
                            backgroundColor: 'rgba(245, 158, 11, 0.12)',
                            color: '#D97706',
                          }}
                        >
                          <Loader2 size={11} className="spin" />
                          <span>{lecture.overallProgress || 15}%</span>
                        </span>
                      )}
                      {isFailed && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '11px',
                            fontWeight: '700',
                            padding: '3px 8px',
                            borderRadius: '8px',
                            backgroundColor: 'rgba(239, 68, 68, 0.1)',
                            color: '#DC2626',
                          }}
                        >
                          <AlertCircle size={11} />
                          <span>{isAr ? 'فشل التحليل' : 'Failed'}</span>
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setDeleteConfirmId(lecture.id)}
                      title={isAr ? 'حذف المحاضرة' : 'Delete'}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        padding: '5px',
                        borderRadius: '8px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  {/* Clean Title (NO raw file name!) */}
                  <h3
                    onClick={() => handleOpenInStudio(lecture)}
                    style={{
                      fontSize: '17px',
                      fontWeight: '900',
                      color: 'var(--text-primary)',
                      margin: '0 0 8px 0',
                      lineHeight: 1.4,
                      cursor: 'pointer',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {lecture.titleAr || lecture.titleEn || (isAr ? 'محاضرة بدون عنوان' : 'Untitled Lecture')}
                  </h3>

                  {/* Quick Course Assignment Picker */}
                  {aiCourses.length > 0 && (
                    <div style={{ marginBottom: '10px' }}>
                      <select
                        value={lecture.aiCourseId || ''}
                        disabled={movingLectureId === lecture.id}
                        onChange={(e) => handleAssignLectureCourse(lecture.id, e.target.value)}
                        aria-label={isAr ? 'تنظيم داخل مقرر' : 'Assign to course'}
                        style={{
                          width: '100%',
                          padding: '5px 9px',
                          borderRadius: '8px',
                          border: '1px solid var(--border-subtle)',
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-secondary)',
                          fontSize: '11.5px',
                          fontWeight: '700',
                          fontFamily: 'inherit',
                          cursor: movingLectureId === lecture.id ? 'wait' : 'pointer',
                        }}
                      >
                        <option value="">{isAr ? 'بدون مقرر (عام)' : 'No Course (General)'}</option>
                        {aiCourses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.titleAr}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Clean Date + Duration Row */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      fontSize: '12px',
                      color: 'var(--text-secondary)',
                      fontWeight: '600',
                      marginBottom: '14px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Calendar size={12.5} color="var(--text-muted)" />
                      <span>{lecture.dateAr || (isAr ? 'اليوم' : 'Today')}</span>
                    </span>
                    {lecture.duration && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={12.5} color="var(--text-muted)" />
                        <span dir="ltr">{lecture.duration}</span>
                      </span>
                    )}
                    {quizRecord?.latest && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          color: Number(quizRecord.latest.scorePercent) >= 60 ? '#059669' : '#D97706',
                          fontWeight: '800',
                        }}
                      >
                        <Award size={12.5} />
                        <span>
                          {isAr
                            ? `آخر كويز: ${quizRecord.latest.scorePercent}%`
                            : `Last Quiz: ${quizRecord.latest.scorePercent}%`}
                        </span>
                      </span>
                    )}
                  </div>

                  {/* Feature Pills */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: 'auto', marginBottom: '16px' }}>
                    {hasGraph && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontSize: '11.5px',
                          padding: '4px 9px',
                          borderRadius: '8px',
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-secondary)',
                          border: '1px solid var(--border-subtle)',
                          fontWeight: '700',
                        }}
                      >
                        <Brain size={12.5} color="var(--primary)" />
                        <span>{isAr ? 'خريطة مفاهيم' : 'Concept Map'}</span>
                      </span>
                    )}
                    {hasTranscript && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontSize: '11.5px',
                          padding: '4px 9px',
                          borderRadius: '8px',
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-secondary)',
                          border: '1px solid var(--border-subtle)',
                          fontWeight: '700',
                        }}
                      >
                        <FileText size={12.5} color="var(--primary)" />
                        <span>{isAr ? 'الشرح المكتوب' : 'Transcript'}</span>
                      </span>
                    )}
                    {hasTopics && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontSize: '11.5px',
                          padding: '4px 9px',
                          borderRadius: '8px',
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-secondary)',
                          border: '1px solid var(--border-subtle)',
                          fontWeight: '700',
                        }}
                      >
                        <Layers size={12.5} color="var(--primary)" />
                        <span>{isAr ? 'محاور الدرس' : 'Topics'}</span>
                      </span>
                    )}
                    {hasQuiz && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontSize: '11.5px',
                          padding: '4px 9px',
                          borderRadius: '8px',
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-secondary)',
                          border: '1px solid var(--border-subtle)',
                          fontWeight: '700',
                        }}
                      >
                        <HelpCircle size={12.5} color="var(--primary)" />
                        <span>
                          {lecture.questionsCount > 0
                            ? isAr
                              ? `كويز (${lecture.questionsCount} أسئلة)`
                              : `Quiz (${lecture.questionsCount})`
                            : isAr
                              ? 'كويز تدريبي'
                              : 'Practice Quiz'}
                        </span>
                      </span>
                    )}
                    {Number(lecture.attachmentsCount || 0) > 0 && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          fontSize: '11.5px',
                          padding: '4px 9px',
                          borderRadius: '8px',
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-secondary)',
                          border: '1px solid var(--border-subtle)',
                          fontWeight: '700',
                        }}
                      >
                        <ImageIcon size={12.5} color="#059669" />
                        <span>
                          {isAr
                            ? `مرفقات (${lecture.attachmentsCount})`
                            : `Files (${lecture.attachmentsCount})`}
                        </span>
                      </span>
                    )}
                  </div>

                  {/* Card Footer Actions */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      paddingTop: '13px',
                      borderTop: '1px solid var(--border-subtle)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenInStudio(lecture)}
                      style={{
                        flex: 1,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '7px',
                        padding: '10px 14px',
                        borderRadius: '11px',
                        backgroundColor: 'var(--primary)',
                        color: '#FFFFFF',
                        border: 'none',
                        fontSize: '12.5px',
                        fontWeight: '800',
                        cursor: 'pointer',
                      }}
                    >
                      <span>{isAr ? 'فتح المحاضرة' : 'Open Lecture'}</span>
                      {isRtl ? <ArrowLeft size={14} /> : <ArrowRight size={14} />}
                    </button>

                    {Number(lecture.questionsCount || 0) > 0 && (
                      <button
                        type="button"
                        onClick={() => handleOpenQuiz(lecture)}
                        title={isAr ? 'حل الكويز التدريبي' : 'Start Practice Quiz'}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '5px',
                          padding: '10px 13px',
                          borderRadius: '11px',
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--primary)',
                          border: '1px solid var(--border-subtle)',
                          fontSize: '12px',
                          fontWeight: '800',
                          cursor: 'pointer',
                        }}
                      >
                        <HelpCircle size={14} />
                        <span>{isAr ? 'كويز' : 'Quiz'}</span>
                      </button>
                    )}

                    {lecture.lessonId && (
                      <button
                        type="button"
                        onClick={() => handleOpenInLesson(lecture)}
                        title={isAr ? 'فتح في حصصي' : 'Open in My Lessons'}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '10px 11px',
                          borderRadius: '11px',
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-secondary)',
                          border: '1px solid var(--border-subtle)',
                          cursor: 'pointer',
                        }}
                      >
                        <PlayCircle size={15} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Delete Confirmation Overlay */}
                {deleteConfirmId === lecture.id && (
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      backgroundColor: 'rgba(15, 23, 42, 0.82)',
                      backdropFilter: 'blur(4px)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '20px',
                      textAlign: 'center',
                      zIndex: 10,
                    }}
                  >
                    <div style={{ fontSize: '14px', fontWeight: '800', color: '#FFFFFF', marginBottom: '14px' }}>
                      {isAr ? 'هل تريد حذف هذه المحاضرة من مكتبتك؟' : 'Delete this lecture from your library?'}
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        type="button"
                        onClick={() => handleDeleteLecture(lecture.id)}
                        style={{
                          padding: '8px 18px',
                          borderRadius: '10px',
                          backgroundColor: '#EF4444',
                          color: '#FFFFFF',
                          border: 'none',
                          fontSize: '12.5px',
                          fontWeight: '800',
                          cursor: 'pointer',
                        }}
                      >
                        {isAr ? 'نعم، احذف' : 'Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmId(null)}
                        style={{
                          padding: '8px 18px',
                          borderRadius: '10px',
                          backgroundColor: 'rgba(255,255,255,0.16)',
                          color: '#FFFFFF',
                          border: '1px solid rgba(255,255,255,0.2)',
                          fontSize: '12.5px',
                          fontWeight: '700',
                          cursor: 'pointer',
                        }}
                      >
                        {isAr ? 'إلغاء' : 'Cancel'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <Pagination
          currentPage={safePage}
          totalItems={filteredLectures.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
          lang={lang}
          style={{ marginTop: '22px' }}
        />
        </>
      ) : (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px dashed var(--border-subtle)',
            borderRadius: '20px',
            padding: '52px 20px',
            textAlign: 'center',
            boxShadow: 'var(--shadow-xs)',
          }}
        >
          <div
            style={{
              width: '54px',
              height: '54px',
              borderRadius: '16px',
              backgroundColor: 'var(--primary-surface)',
              color: 'var(--primary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '14px',
            }}
          >
            <FolderCheck size={26} />
          </div>
          <h3 style={{ fontSize: '16.5px', fontWeight: '900', color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
            {isAr ? 'لا توجد محاضرات محفوظة بعد' : 'No Saved Lectures Yet'}
          </h3>
          <p
            style={{
              fontSize: '13px',
              color: 'var(--text-secondary)',
              maxWidth: '420px',
              margin: '0 auto 20px auto',
              lineHeight: 1.6,
            }}
          >
            {searchQuery
              ? isAr
                ? 'لا توجد نتائج تطابق بحثك الحالي، جرّب كلمة بحث أخرى.'
                : 'No lectures match your search.'
              : isAr
                ? 'أضف أول محاضرة لتنظيمها إلى خريطة مفاهيم، شرح مكتوب، وكويزات تدريبية محفوظة هنا.'
                : 'Add your first lecture to organize it into concept maps, notes, and quizzes.'}
          </p>
          <button
            type="button"
            onClick={() =>
              navigate(
                activeCourseObj
                  ? `/student/smart-lecture?course=${encodeURIComponent(activeCourseObj.id)}`
                  : '/student/smart-lecture'
              )
            }
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 22px',
              borderRadius: '12px',
              backgroundColor: 'var(--primary)',
              color: '#FFFFFF',
              border: 'none',
              fontSize: '13px',
              fontWeight: '800',
              cursor: 'pointer',
            }}
          >
            <Plus size={16} />
            <span>
              {activeCourseObj
                ? isAr
                  ? `إضافة محاضرة في ${activeCourseObj.titleAr}`
                  : `Add Lecture to ${activeCourseObj.titleAr}`
                : isAr
                  ? 'إضافة محاضرة الآن'
                  : 'Add Lecture Now'}
            </span>
          </button>
        </div>
      )}

      <StudentAiCourseModal
        isOpen={courseModalOpen}
        initialCourse={editingCourse}
        lang={lang}
        onClose={() => {
          setCourseModalOpen(false);
          setEditingCourse(null);
        }}
        onSave={handleSaveCourse}
      />
    </div>
  );
};

export default StudentConvertedLecturesView;
