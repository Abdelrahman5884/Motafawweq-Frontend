import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Star,
  MapPin,
  Users,
  BookOpen,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  Video,
  Layers,
  X,
  GraduationCap,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { publicPlatformApi } from '../../services/adminApi';
import { Avatar, FilterToolbar, Pagination } from '../../components/common';

export const MarketplacePage = () => {
  const routerNavigate = useNavigate();
  const { isAuthenticated, currentRole } = useAuth();
  const { lang, isRtl } = useLanguage();
  const isAr = lang === 'ar';

  const [teachers, setTeachers] = useState([]);
  const [availableGrades, setAvailableGrades] = useState([]);
  const [stats, setStats] = useState({ totalTeachers: 0, totalCourses: 0, totalStudents: 0 });
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, per_page: 12, total: 0 });

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedGrade, setSelectedGrade] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [reloadTick, setReloadTick] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [previewTeacher, setPreviewTeacher] = useState(null);

  const reqSeqRef = useRef(0);

  // Debounce search input cleanly
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Fetch real database-backed marketplace data
  useEffect(() => {
    const seq = ++reqSeqRef.current;
    let active = true;

    const params = {
      page,
      per_page: pageSize,
    };
    if (debouncedSearch) params.search = debouncedSearch;
    if (selectedGrade !== 'all') params.grade = selectedGrade;

    publicPlatformApi
      .marketplace(params)
      .then((res) => {
        if (!active || seq !== reqSeqRef.current) return;
        const payload = res?.data || {};
        setTeachers(Array.isArray(payload.items) ? payload.items : []);
        setAvailableGrades(Array.isArray(payload.filters?.grades) ? payload.filters.grades : []);
        setStats(payload.stats || { totalTeachers: 0, totalCourses: 0, totalStudents: 0 });
        setMeta(
          payload.meta ||
            res?.meta || {
              current_page: page,
              last_page: 1,
              per_page: pageSize,
              total: Array.isArray(payload.items) ? payload.items.length : 0,
            }
        );
        setError('');
      })
      .catch((err) => {
        if (!active || seq !== reqSeqRef.current) return;
        setError(
          err?.message ||
            (isAr
              ? 'تعذر تحميل قائمة المعلمين والمقررات حالياً. يرجى المحاولة مرة أخرى.'
              : 'Unable to load tutors and courses right now. Please try again.')
        );
      })
      .finally(() => {
        if (active && seq === reqSeqRef.current) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [debouncedSearch, selectedGrade, page, pageSize, reloadTick, isAr]);

  const handleRetry = () => {
    setLoading(true);
    setError('');
    setReloadTick((n) => n + 1);
  };

  const handleResetFilters = () => {
    setLoading(true);
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedGrade('all');
    setPage(1);
  };

  const handleExploreCourses = () => {
    setPreviewTeacher(null);
    if (isAuthenticated && currentRole === 'student') {
      routerNavigate('/student/courses');
    } else if (isAuthenticated) {
      routerNavigate('/login?role=student&redirect=/student/courses');
    } else {
      routerNavigate('/register');
    }
  };

  const hasActiveFilters = Boolean(debouncedSearch) || selectedGrade !== 'all';

  return (
    <div
      style={{
        maxWidth: 'var(--max-content-width, 1240px)',
        margin: '0 auto',
        padding: '44px 24px 96px',
        direction: isRtl ? 'rtl' : 'ltr',
        fontFamily: isRtl ? 'var(--font-arabic, "Cairo", sans-serif)' : 'var(--font-heading, "Outfit", sans-serif)',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '28px',
        }}
      >
        <div>
          <h1
            style={{
              fontSize: 'clamp(24px, 3.2vw, 32px)',
              fontWeight: '900',
              color: 'var(--text-primary)',
              margin: '0 0 8px',
            }}
          >
            {isAr ? 'دليل المعلمين والمقررات المعتمدة' : 'Verified Tutors & Courses Directory'}
          </h1>
          <p style={{ fontSize: '14.5px', color: 'var(--text-secondary)', margin: 0, maxWidth: '680px', lineHeight: 1.6 }}>
            {isAr
              ? 'تصفح المعلمين المسجلين على المنصة، استعرض مقرراتهم المنشورة ومجموعاتهم الدراسية، وانضم مباشرة لحساب الطالب.'
              : 'Browse active teachers on Motafawweq, inspect their published courses and cohorts, and enroll directly from your student portal.'}
          </p>
        </div>

        {/* Live Platform Totals */}
        {!loading && !error && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 13px',
                borderRadius: '12px',
                backgroundColor: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                fontSize: '12.5px',
                fontWeight: '800',
                color: 'var(--text-primary)',
              }}
            >
              <GraduationCap size={15} color="var(--primary)" />
              <span>
                {stats.totalTeachers} {isAr ? 'معلم' : 'Tutors'}
              </span>
            </span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 13px',
                borderRadius: '12px',
                backgroundColor: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                fontSize: '12.5px',
                fontWeight: '800',
                color: 'var(--text-primary)',
              }}
            >
              <BookOpen size={15} color="var(--primary)" />
              <span>
                {stats.totalCourses} {isAr ? 'مقرر منشور' : 'Courses'}
              </span>
            </span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 13px',
                borderRadius: '12px',
                backgroundColor: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                fontSize: '12.5px',
                fontWeight: '800',
                color: 'var(--text-primary)',
              }}
            >
              <Users size={15} color="#10B981" />
              <span>
                {stats.totalStudents.toLocaleString()} {isAr ? 'طالب مسجل' : 'Students'}
              </span>
            </span>
          </div>
        )}
      </div>

      {/* Unified Filter & Search Toolbar */}
      <FilterToolbar
        searchValue={searchInput}
        onSearchChange={(val) => {
          setSearchInput(val);
          if (val.trim() !== debouncedSearch) {
            setPage(1);
            setLoading(true);
          }
        }}
        searchPlaceholder={
          isAr
            ? 'ابحث باسم المعلم، المادة، المقرر، أو السنتر...'
            : 'Search by tutor name, subject, course, or center...'
        }
        lang={lang}
        extra={
          availableGrades.length > 0 ? (
            <select
              value={selectedGrade}
              onChange={(e) => {
                setSelectedGrade(e.target.value);
                setPage(1);
                setLoading(true);
              }}
              aria-label={isAr ? 'الصف الدراسي' : 'Grade'}
              style={{
                padding: '8px 12px',
                borderRadius: '11px',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-primary)',
                fontSize: '12.5px',
                fontWeight: '700',
                fontFamily: 'inherit',
                cursor: 'pointer',
              }}
            >
              <option value="all">{isAr ? 'كل الصفوف الدراسية' : 'All Grades'}</option>
              {availableGrades.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          ) : null
        }
      />

      {/* Content Area */}
      {loading ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
            gap: '22px',
          }}
        >
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              style={{
                height: '290px',
                borderRadius: '20px',
                backgroundColor: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                opacity: 0.65,
              }}
            />
          ))}
        </div>
      ) : error ? (
        <div
          style={{
            backgroundColor: 'var(--bg-surface-elevated)',
            border: '1px solid rgba(239, 68, 68, 0.28)',
            borderRadius: '20px',
            padding: '44px 24px',
            textAlign: 'center',
          }}
        >
          <AlertCircle size={36} color="#EF4444" style={{ margin: '0 auto 12px' }} />
          <div style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '12px' }}>
            {error}
          </div>
          <button
            type="button"
            onClick={handleRetry}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 18px',
              borderRadius: '11px',
              border: 'none',
              backgroundColor: 'var(--primary)',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: '800',
              cursor: 'pointer',
            }}
          >
            <RefreshCw size={14} />
            <span>{isAr ? 'إعادة المحاولة' : 'Try Again'}</span>
          </button>
        </div>
      ) : teachers.length === 0 ? (
        <div
          style={{
            backgroundColor: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '20px',
            padding: '52px 24px',
            textAlign: 'center',
          }}
        >
          <GraduationCap size={40} color="var(--primary)" style={{ margin: '0 auto 12px', opacity: 0.65 }} />
          <h2 style={{ fontSize: '17px', fontWeight: '800', color: 'var(--text-primary)', margin: '0 0 8px' }}>
            {hasActiveFilters
              ? isAr
                ? 'لا يوجد معلمون مطابقون لخيارات البحث الحالية'
                : 'No tutors match your current filters'
              : isAr
                ? 'لا يوجد معلمون منشورون في السوق بعد'
                : 'No teachers listed in the directory yet'}
          </h2>
          <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', margin: '0 auto 18px', maxWidth: '460px' }}>
            {hasActiveFilters
              ? isAr
                ? 'جرب تغيير كلمات البحث أو مسح الفلاتر لعرض جميع المعلمين المتاحين.'
                : 'Try adjusting your search keywords or resetting filters to view all available tutors.'
              : isAr
                ? 'بمجرد تسجيل المعلمين وتفعيل حساباتهم ونشر مقرراتهم ستظهر هنا تلقائياً ببيانات حقيقية.'
                : 'Once teachers register, verify their accounts, and publish courses, they will appear here automatically.'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={handleResetFilters}
              style={{
                padding: '9px 18px',
                borderRadius: '11px',
                border: '1px solid var(--border-medium)',
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--primary)',
                fontSize: '13px',
                fontWeight: '800',
                cursor: 'pointer',
              }}
            >
              {isAr ? 'إعادة ضبط الفلاتر' : 'Reset Filters'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => routerNavigate('/register')}
              style={{
                padding: '10px 20px',
                borderRadius: '11px',
                border: 'none',
                backgroundColor: 'var(--primary)',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: '800',
                cursor: 'pointer',
              }}
            >
              {isAr ? 'سجّل كمعلم الآن' : 'Register as a Teacher'}
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Real Teachers Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
              gap: '22px',
              marginBottom: '26px',
            }}
          >
            {teachers.map((tch) => {
              const displayName = isAr ? tch.nameAr : tch.nameEn || tch.nameAr;
              const displaySubject = isAr
                ? tch.subjectAr || 'مواد دراسية متنوعة'
                : tch.subjectEn || tch.subjectAr || 'General Subjects';
              const locationLabel =
                tch.locations?.length > 0
                  ? tch.locations.slice(0, 2).join(' • ')
                  : isAr
                    ? 'أونلاين عبر المنصة'
                    : 'Online via Motafawweq';

              return (
                <div
                  key={tch.id}
                  style={{
                    backgroundColor: 'var(--bg-surface-elevated)',
                    border: tch.featured ? '1.5px solid var(--primary)' : '1px solid var(--border-subtle)',
                    borderRadius: '20px',
                    padding: '22px',
                    boxShadow: 'var(--shadow-sm)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '16px',
                  }}
                >
                  <div>
                    {/* Avatar & Identity */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
                      <Avatar src={tch.avatar} name={displayName} size={56} />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <h2
                            style={{
                              fontSize: '16px',
                              fontWeight: '800',
                              color: 'var(--text-primary)',
                              margin: 0,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {displayName}
                          </h2>
                          {tch.isVerified && (
                            <CheckCircle2
                              size={16}
                              color="var(--primary)"
                              title={isAr ? 'معلم موثق' : 'Verified Educator'}
                            />
                          )}
                        </div>
                        <div style={{ fontSize: '12.5px', color: 'var(--primary)', fontWeight: '700', marginTop: '2px' }}>
                          {displaySubject}
                        </div>
                        {tch.gradeAr && (
                          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                            {tch.gradeAr}
                            {tch.grades?.length > 1 ? ` (+${tch.grades.length - 1})` : ''}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Title / Bio snippet if present */}
                    {(tch.titleAr || tch.bioAr) && (
                      <p
                        style={{
                          margin: '0 0 14px',
                          fontSize: '12.5px',
                          color: 'var(--text-secondary)',
                          lineHeight: 1.55,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {isAr ? tch.titleAr || tch.bioAr : tch.titleEn || tch.bioEn || tch.titleAr || tch.bioAr}
                      </p>
                    )}

                    {/* Real Metrics */}
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '7px',
                        fontSize: '12.5px',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {tch.rating !== null && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Star size={14} color="#F59E0B" fill="#F59E0B" />
                          <span style={{ fontWeight: '800', color: 'var(--text-primary)' }}>{tch.rating}</span>
                          <span>
                            ({tch.reviewsCount} {isAr ? 'تقييم' : 'reviews'})
                          </span>
                        </div>
                      )}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Users size={14} color="var(--text-muted)" />
                        <span>
                          {tch.studentsCount.toLocaleString()} {isAr ? 'طالب مسجل' : 'enrolled students'}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <BookOpen size={14} color="var(--text-muted)" />
                        <span>
                          {tch.coursesCount} {isAr ? 'مقرر' : 'courses'} • {tch.lessonsCount}{' '}
                          {isAr ? 'حصة' : 'lessons'} • {tch.groupsCount} {isAr ? 'مجموعة' : 'groups'}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <MapPin size={14} color="var(--text-muted)" />
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {locationLabel}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Price & Action */}
                  <div
                    style={{
                      paddingTop: '14px',
                      borderTop: '1px solid var(--border-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', fontWeight: '600' }}>
                        {tch.minPriceEgp === null
                          ? isAr
                            ? 'المقررات'
                            : 'Courses'
                          : tch.minPriceEgp === 0
                            ? isAr
                              ? 'التكلفة'
                              : 'Pricing'
                            : isAr
                              ? 'تبدأ من'
                              : 'Starting from'}
                      </div>
                      <div style={{ fontSize: '16.5px', fontWeight: '900', color: 'var(--text-primary)' }}>
                        {tch.minPriceEgp === null
                          ? isAr
                            ? 'قريباً'
                            : 'Coming soon'
                          : tch.minPriceEgp === 0
                            ? isAr
                              ? 'مجاني'
                              : 'Free'
                            : `${Number(tch.minPriceEgp).toLocaleString()} ${isAr ? 'ج.م' : 'EGP'}`}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPreviewTeacher(tch)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '9px 15px',
                        borderRadius: '11px',
                        backgroundColor: 'var(--primary)',
                        color: '#FFFFFF',
                        border: 'none',
                        fontSize: '12.5px',
                        fontWeight: '800',
                        cursor: 'pointer',
                      }}
                    >
                      <span>{isAr ? 'عرض التفاصيل' : 'View Details'}</span>
                      <ArrowRight size={13} style={{ transform: isRtl ? 'rotate(180deg)' : 'none' }} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Unified Server-Backed Pagination */}
          <Pagination
            currentPage={Number(meta.current_page || page)}
            totalPages={Math.max(1, Number(meta.last_page || 1))}
            totalItems={Number(meta.total ?? teachers.length)}
            pageSize={pageSize}
            onPageChange={(nextPage) => {
              setLoading(true);
              setPage(nextPage);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onPageSizeChange={(nextSize) => {
              setLoading(true);
              setPageSize(nextSize);
              setPage(1);
            }}
            pageSizeOptions={[12, 24, 48]}
            lang={lang}
          />
        </>
      )}

      {/* Teacher Details Modal (Real Courses & Active Cohorts) */}
      {previewTeacher && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewTeacher(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1200,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '620px',
              maxHeight: '86vh',
              overflowY: 'auto',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '22px',
              padding: '26px',
              boxShadow: '0 24px 60px rgba(15, 23, 42, 0.25)',
              direction: isRtl ? 'rtl' : 'ltr',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Avatar
                  src={previewTeacher.avatar}
                  name={isAr ? previewTeacher.nameAr : previewTeacher.nameEn || previewTeacher.nameAr}
                  size={54}
                />
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '900', color: 'var(--text-primary)' }}>
                      {isAr ? previewTeacher.nameAr : previewTeacher.nameEn || previewTeacher.nameAr}
                    </h2>
                    {previewTeacher.isVerified && <CheckCircle2 size={16} color="var(--primary)" />}
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--primary)', fontWeight: '700' }}>
                    {isAr ? previewTeacher.subjectAr || 'معلم بالمنصة' : previewTeacher.subjectEn || previewTeacher.subjectAr || 'Platform Tutor'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPreviewTeacher(null)}
                aria-label={isAr ? 'إغلاق' : 'Close'}
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-secondary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <X size={16} />
              </button>
            </div>

            {(previewTeacher.bioAr || previewTeacher.bioEn) && (
              <p style={{ margin: '0 0 18px', fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                {isAr ? previewTeacher.bioAr : previewTeacher.bioEn || previewTeacher.bioAr}
              </p>
            )}

            {/* Published Courses */}
            <div style={{ marginBottom: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '13.5px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '10px' }}>
                <Layers size={15} color="var(--primary)" />
                <span>
                  {isAr ? `المقررات المنشورة (${previewTeacher.coursesCount})` : `Published Courses (${previewTeacher.coursesCount})`}
                </span>
              </div>

              {previewTeacher.courses?.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {previewTeacher.courses.map((c) => (
                    <div
                      key={c.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        padding: '11px 14px',
                        borderRadius: '12px',
                        backgroundColor: 'var(--bg-subtle)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '13.5px', fontWeight: '800', color: 'var(--text-primary)' }}>
                          {isAr ? c.titleAr : c.titleEn || c.titleAr}
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {c.gradeAr && <span>{c.gradeAr}</span>}
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <Video size={12} /> {c.lessonsCount} {isAr ? 'حصة' : 'lessons'}
                          </span>
                        </div>
                      </div>
                      <span style={{ fontSize: '13px', fontWeight: '900', color: 'var(--primary)', whiteSpace: 'nowrap' }}>
                        {c.price <= 0 ? (isAr ? 'مجاني' : 'Free') : `${Number(c.price).toLocaleString()} ${isAr ? 'ج.م' : 'EGP'}`}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', padding: '10px 12px', borderRadius: '10px', backgroundColor: 'var(--bg-subtle)' }}>
                  {isAr ? 'لا توجد مقررات منشورة حالياً لهذا المعلم.' : 'No published courses yet for this tutor.'}
                </div>
              )}
            </div>

            {/* Active Groups */}
            {previewTeacher.groups?.length > 0 && (
              <div style={{ marginBottom: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '13.5px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '10px' }}>
                  <Calendar size={15} color="#10B981" />
                  <span>
                    {isAr ? `المجموعات النشطة (${previewTeacher.groupsCount})` : `Active Study Groups (${previewTeacher.groupsCount})`}
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {previewTeacher.groups.map((g) => (
                    <div
                      key={g.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        padding: '10px 14px',
                        borderRadius: '12px',
                        backgroundColor: 'var(--bg-subtle)',
                        border: '1px solid var(--border-subtle)',
                        fontSize: '12.5px',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: '800', color: 'var(--text-primary)' }}>{g.nameAr}</div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: '11.5px' }}>
                          {[g.centerName, g.scheduleAr].filter(Boolean).join(' • ')}
                        </div>
                      </div>
                      {g.priceEgp > 0 && (
                        <span style={{ fontWeight: '800', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                          {Number(g.priceEgp).toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '12px', borderTop: '1px solid var(--border-subtle)' }}>
              <button
                type="button"
                onClick={() => setPreviewTeacher(null)}
                style={{
                  padding: '10px 16px',
                  borderRadius: '11px',
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'transparent',
                  color: 'var(--text-secondary)',
                  fontSize: '13px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                {isAr ? 'إغلاق' : 'Close'}
              </button>
              <button
                type="button"
                onClick={handleExploreCourses}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '10px 18px',
                  borderRadius: '11px',
                  border: 'none',
                  backgroundColor: 'var(--primary)',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: '800',
                  cursor: 'pointer',
                }}
              >
                <span>
                  {isAuthenticated && currentRole === 'student'
                    ? isAr
                      ? 'الانتقال لكتالوج المقررات والاشتراك'
                      : 'Go to Student Course Catalog'
                    : isAr
                      ? 'إنشاء حساب طالب للاشتراك'
                      : 'Sign Up as Student to Enroll'}
                </span>
                <ArrowRight size={14} style={{ transform: isRtl ? 'rotate(180deg)' : 'none' }} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
