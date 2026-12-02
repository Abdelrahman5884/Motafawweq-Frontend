import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { studentApi } from '../../services/studentApi';
import { Pagination } from '../../components/common';
import {
  FolderCheck,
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
  const { currentUser } = useAuth();
  const isAr = lang === 'ar';
  const userScope = currentUser?.id ? String(currentUser.id) : 'guest';

  const [lectures, setLectures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(9);

  useEffect(() => {
    let mounted = true;
    studentApi.convertedLectures
      .list()
      .then((res) => {
        if (!mounted) return;
        setLectures(Array.isArray(res?.data) ? res.data : []);
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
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

  const filteredLectures = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return lectures;
    return lectures.filter((item) => {
      const title = item.titleAr || item.titleEn || '';
      const subject = item.subjectAr || '';
      const topics = (item.keyTopics || []).join(' ');
      return (
        title.toLowerCase().includes(query) ||
        subject.toLowerCase().includes(query) ||
        topics.toLowerCase().includes(query)
      );
    });
  }, [lectures, searchQuery]);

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
                  fontSize: '22px',
                  fontWeight: '900',
                  color: 'var(--text-primary)',
                  margin: 0,
                  letterSpacing: '-0.01em',
                }}
              >
                {isAr ? 'مكتبة محاضراتي التفاعلية' : 'My Interactive Lectures'}
              </h1>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '3px 0 0 0', lineHeight: 1.5 }}>
                {isAr
                  ? 'كل محاضراتك وملخصاتك وخرائط المفاهيم وكويزاتك محفوظة ومنظمة في مكان واحد.'
                  : 'All your lectures, concept maps, summaries, and practice quizzes organized in one place.'}
              </p>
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
            onClick={() => navigate('/student/smart-lecture')}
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
            <span>{isAr ? 'إضافة محاضرة جديدة' : 'Add New Lecture'}</span>
          </button>
        </div>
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
            onClick={() => navigate('/student/smart-lecture')}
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
            <span>{isAr ? 'إضافة محاضرة الآن' : 'Add Lecture Now'}</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default StudentConvertedLecturesView;
