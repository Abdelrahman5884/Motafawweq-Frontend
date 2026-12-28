import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Star,
  MapPin,
  Users,
  BookOpen,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  Video,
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
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  const [teachers, setTeachers] = useState([]);
  const [availableGrades, setAvailableGrades] = useState([]);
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

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const seq = ++reqSeqRef.current;
    let active = true;

    const params = { page, per_page: pageSize };
    if (debouncedSearch) params.search = debouncedSearch;
    if (selectedGrade !== 'all') params.grade = selectedGrade;

    publicPlatformApi
      .marketplace(params)
      .then((res) => {
        if (!active || seq !== reqSeqRef.current) return;
        const payload = res?.data || {};
        setTeachers(Array.isArray(payload.items) ? payload.items : []);
        setAvailableGrades(Array.isArray(payload.filters?.grades) ? payload.filters.grades : []);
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
              ? 'تعذر تحميل قائمة المعلمين حالياً. يرجى المحاولة مرة أخرى.'
              : 'Unable to load teachers right now. Please try again.')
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
        maxWidth: '1160px',
        margin: '0 auto',
        padding: 'clamp(32px, 4.5vw, 52px) 20px 80px',
        direction: isRtl ? 'rtl' : 'ltr',
      }}
    >
      {/* Clean Header */}
      <div style={{ marginBottom: '24px' }}>
        <h1
          style={{
            fontSize: 'clamp(24px, 3.2vw, 32px)',
            fontWeight: '900',
            color: 'var(--text-primary)',
            margin: '0 0 8px',
          }}
        >
          {isAr ? 'المعلمون والمقررات' : 'Teachers & Courses'}
        </h1>
        <p style={{ fontSize: '14.5px', color: 'var(--text-secondary)', margin: 0, maxWidth: '580px', lineHeight: 1.6 }}>
          {isAr
            ? 'ابحث عن معلمك أو مادتك، شوف الكورسات المتاحة واشترك مباشرة.'
            : 'Find your teacher or subject, view published courses, and enroll directly.'}
        </p>
      </div>

      {/* Unified Search & Grade Filter */}
      <FilterToolbar
        searchValue={searchInput}
        onSearchChange={(val) => {
          setSearchInput(val);
          if (val.trim() !== debouncedSearch) {
            setPage(1);
            setLoading(true);
          }
        }}
        searchPlaceholder={isAr ? 'ابحث باسم المعلم أو المادة...' : 'Search by teacher or subject...'}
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
              <option value="all">{isAr ? 'كل الصفوف' : 'All Grades'}</option>
              {availableGrades.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          ) : null
        }
      />

      {/* Content */}
      {loading ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
            gap: '18px',
          }}
        >
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              style={{
                height: '220px',
                borderRadius: '16px',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                opacity: 0.6,
              }}
            />
          ))}
        </div>
      ) : error ? (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '16px',
            padding: '40px 24px',
            textAlign: 'center',
          }}
        >
          <AlertCircle size={32} color="var(--error)" style={{ margin: '0 auto 10px' }} />
          <div style={{ fontSize: '14.5px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '14px' }}>
            {error}
          </div>
          <button
            type="button"
            onClick={handleRetry}
            className="btn btn-primary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 18px',
              borderRadius: '10px',
              fontSize: '13px',
              fontWeight: '700',
            }}
          >
            <RefreshCw size={14} />
            <span>{isAr ? 'إعادة المحاولة' : 'Try Again'}</span>
          </button>
        </div>
      ) : teachers.length === 0 ? (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '16px',
            padding: '48px 24px',
            textAlign: 'center',
          }}
        >
          <GraduationCap size={36} color="var(--primary)" style={{ margin: '0 auto 10px', opacity: 0.7 }} />
          <h2 style={{ fontSize: '16.5px', fontWeight: '800', color: 'var(--text-primary)', margin: '0 0 8px' }}>
            {hasActiveFilters
              ? isAr
                ? 'مفيش نتائج مطابقة للبحث ده'
                : 'No teachers match your search'
              : isAr
                ? 'لا يوجد معلمون منشورون بعد'
                : 'No teachers published yet'}
          </h2>
          <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', margin: '0 auto 18px', maxWidth: '420px' }}>
            {hasActiveFilters
              ? isAr
                ? 'جرب تغيّر كلمة البحث أو تعرض كل الصفوف.'
                : 'Try changing your search or clearing the filter.'
              : isAr
                ? 'بمجرد إضافة المعلمين لمقرراتهم هتظهر هنا تلقائياً.'
                : 'Published teachers and their courses will appear here automatically.'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={handleResetFilters}
              style={{
                padding: '9px 18px',
                borderRadius: '10px',
                border: '1px solid var(--border-medium)',
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--primary)',
                fontSize: '13px',
                fontWeight: '700',
                cursor: 'pointer',
              }}
            >
              {isAr ? 'عرض الكل' : 'Show All'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => routerNavigate('/register')}
              className="btn btn-primary"
              style={{
                padding: '10px 20px',
                borderRadius: '10px',
                fontSize: '13px',
                fontWeight: '700',
              }}
            >
              {isAr ? 'سجّل كمعلم الآن' : 'Register as a Teacher'}
            </button>
          )}
        </div>
      ) : (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 290px), 1fr))',
              gap: '18px',
              marginBottom: '26px',
            }}
          >
            {teachers.map((tch) => {
              const displayName = isAr ? tch.nameAr : tch.nameEn || tch.nameAr;
              const displaySubject = isAr
                ? tch.subjectAr || 'معلم'
                : tch.subjectEn || tch.subjectAr || 'Teacher';
              const locationLabel = tch.locations?.length > 0 ? tch.locations[0] : null;

              return (
                <div
                  key={tch.id}
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    border: tch.featured ? '1.5px solid var(--primary)' : '1px solid var(--border-subtle)',
                    borderRadius: '16px',
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '16px',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
                      <Avatar src={tch.avatar} name={displayName} size={50} />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                          <h2
                            style={{
                              fontSize: '15.5px',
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
                          {tch.isVerified && <CheckCircle2 size={15} color="var(--primary)" style={{ flexShrink: 0 }} />}
                        </div>
                        <div style={{ fontSize: '12.5px', color: 'var(--primary)', fontWeight: '700', marginTop: '2px' }}>
                          {displaySubject}
                          {tch.gradeAr ? ` · ${tch.gradeAr}` : ''}
                        </div>
                      </div>
                    </div>

                    {/* Compact Meta Row */}
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: '12px',
                        fontSize: '12.5px',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        <BookOpen size={14} color="var(--text-muted)" />
                        {tch.coursesCount} {isAr ? 'مقرر' : 'courses'}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        <Users size={14} color="var(--text-muted)" />
                        {tch.studentsCount.toLocaleString()} {isAr ? 'طالب' : 'students'}
                      </span>
                      {tch.rating !== null && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: '700', color: 'var(--text-primary)' }}>
                          <Star size={13} color="#F59E0B" fill="#F59E0B" />
                          {tch.rating}
                        </span>
                      )}
                      {locationLabel && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <MapPin size={13} color="var(--text-muted)" />
                          {locationLabel}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Price & Action */}
                  <div
                    style={{
                      paddingTop: '12px',
                      borderTop: '1px solid var(--border-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    <div style={{ fontSize: '15px', fontWeight: '900', color: 'var(--text-primary)' }}>
                      {tch.minPriceEgp === null
                        ? isAr
                          ? 'قريباً'
                          : 'Soon'
                        : tch.minPriceEgp === 0
                          ? isAr
                            ? 'مجاني'
                            : 'Free'
                          : `${Number(tch.minPriceEgp).toLocaleString()} ${isAr ? 'ج.م' : 'EGP'}`}
                    </div>

                    <button
                      type="button"
                      onClick={() => setPreviewTeacher(tch)}
                      className="btn btn-primary"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 14px',
                        borderRadius: '10px',
                        fontSize: '12.5px',
                        fontWeight: '700',
                      }}
                    >
                      <span>{isAr ? 'التفاصيل' : 'Details'}</span>
                      <ArrowIcon size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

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

      {/* Teacher Details Modal */}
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
              maxWidth: '580px',
              maxHeight: '85vh',
              overflowY: 'auto',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '18px',
              padding: '24px',
              boxShadow: 'var(--shadow-lg)',
              direction: isRtl ? 'rtl' : 'ltr',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <Avatar
                  src={previewTeacher.avatar}
                  name={isAr ? previewTeacher.nameAr : previewTeacher.nameEn || previewTeacher.nameAr}
                  size={50}
                />
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <h2 style={{ margin: 0, fontSize: '17px', fontWeight: '900', color: 'var(--text-primary)' }}>
                      {isAr ? previewTeacher.nameAr : previewTeacher.nameEn || previewTeacher.nameAr}
                    </h2>
                    {previewTeacher.isVerified && <CheckCircle2 size={15} color="var(--primary)" />}
                  </div>
                  <div style={{ fontSize: '12.5px', color: 'var(--primary)', fontWeight: '700' }}>
                    {isAr ? previewTeacher.subjectAr || 'معلم' : previewTeacher.subjectEn || previewTeacher.subjectAr || 'Teacher'}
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
              <p style={{ margin: '0 0 16px', fontSize: '13.5px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {isAr ? previewTeacher.bioAr : previewTeacher.bioEn || previewTeacher.bioAr}
              </p>
            )}

            {/* Published Courses */}
            <div style={{ marginBottom: '16px' }}>
              <div style={{ fontSize: '13.5px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '8px' }}>
                {isAr ? `المقررات (${previewTeacher.coursesCount})` : `Courses (${previewTeacher.coursesCount})`}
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
                        padding: '10px 13px',
                        borderRadius: '10px',
                        backgroundColor: 'var(--bg-subtle)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '13.5px', fontWeight: '700', color: 'var(--text-primary)' }}>
                          {isAr ? c.titleAr : c.titleEn || c.titleAr}
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {c.gradeAr && <span>{c.gradeAr}</span>}
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <Video size={12} /> {c.lessonsCount} {isAr ? 'حصة' : 'lessons'}
                          </span>
                        </div>
                      </div>
                      <span style={{ fontSize: '13px', fontWeight: '800', color: 'var(--primary)', whiteSpace: 'nowrap' }}>
                        {c.price <= 0 ? (isAr ? 'مجاني' : 'Free') : `${Number(c.price).toLocaleString()} ${isAr ? 'ج.م' : 'EGP'}`}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', padding: '10px 12px', borderRadius: '10px', backgroundColor: 'var(--bg-subtle)' }}>
                  {isAr ? 'لا توجد مقررات منشورة حالياً.' : 'No published courses yet.'}
                </div>
              )}
            </div>

            {/* Active Groups */}
            {previewTeacher.groups?.length > 0 && (
              <div style={{ marginBottom: '18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13.5px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '8px' }}>
                  <Calendar size={14} color="var(--primary)" />
                  <span>{isAr ? `المجموعات (${previewTeacher.groupsCount})` : `Groups (${previewTeacher.groupsCount})`}</span>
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
                        padding: '10px 13px',
                        borderRadius: '10px',
                        backgroundColor: 'var(--bg-subtle)',
                        border: '1px solid var(--border-subtle)',
                        fontSize: '12.5px',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: '700', color: 'var(--text-primary)' }}>{g.nameAr}</div>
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
                  padding: '9px 15px',
                  borderRadius: '10px',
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
                className="btn btn-primary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '9px 16px',
                  borderRadius: '10px',
                  fontSize: '13px',
                  fontWeight: '700',
                }}
              >
                <span>
                  {isAuthenticated && currentRole === 'student'
                    ? isAr
                      ? 'الانتقال للمقررات'
                      : 'Go to Courses'
                    : isAr
                      ? 'سجّل كطالب للاشتراك'
                      : 'Sign Up to Enroll'}
                </span>
                <ArrowIcon size={14} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
