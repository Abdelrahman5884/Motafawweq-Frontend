import React, { useMemo, useState } from 'react';
import {
  FileText,
  Plus,
  FileCheck,
  Trash2,
  Edit3,
  Layers,
  Calendar,
  MapPin,
  Users,
  Building2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { FilterToolbar, Pagination } from '../../../components/common';

export const HomeworkListView = ({
  homeworks,
  availableCourses = [],
  isLoading,
  loadError,
  searchQuery,
  onSearchChange,
  filterCourse = 'all',
  onFilterCourseChange,
  filterStatus,
  onFilterStatusChange,
  isAr,
  isDark,
  onRetry,
  onOpenCreate,
  onOpenEdit,
  onOpenDetail,
  onPromptDelete,
  headerTitle,
  extraFiltersNode = null,
  showTeacherMeta = false,
  emptyTitle,
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(9);
  const cardBorder = isDark ? 'var(--border-subtle)' : '#C2DCF0';
  const headingColor = isDark ? 'var(--text-primary)' : '#06254E';
  const brandBlue = isDark ? 'var(--primary)' : '#0E6BA8';

  const courseOptions = useMemo(() => {
    const names = new Set();
    availableCourses.forEach((c) => {
      const label = c.titleAr || c.title;
      if (label) names.add(label);
    });
    homeworks.forEach((hw) => {
      if (hw.courseTitleAr) names.add(hw.courseTitleAr);
    });
    return Array.from(names);
  }, [availableCourses, homeworks]);

  const filteredHomeworks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return homeworks.filter((hw) => {
      if (q) {
        const matchTitle = (hw.titleAr || '').toLowerCase().includes(q);
        const matchCourse = (hw.courseTitleAr || '').toLowerCase().includes(q);
        const matchLesson = (hw.lessonAr || '').toLowerCase().includes(q);
        const matchLocation = (hw.targetLocationAr || '').toLowerCase().includes(q);
        const matchGroup = (hw.studyGroupNameAr || '').toLowerCase().includes(q);
        const matchTeacher = (hw.teacherNameAr || '').toLowerCase().includes(q);
        if (!matchTitle && !matchCourse && !matchLesson && !matchLocation && !matchGroup && !matchTeacher) return false;
      }
      if (filterCourse !== 'all' && hw.courseTitleAr !== filterCourse) return false;
      if (filterStatus === 'pending' && Number(hw.pendingGrading || 0) === 0) return false;
      if (filterStatus === 'completed' && Number(hw.pendingGrading || 0) > 0) return false;
      return true;
    });
  }, [homeworks, searchQuery, filterCourse, filterStatus]);

  return (
    <div>
      {/* Top Header */}
      <div
        className="hw-header-row"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '16px',
        }}
      >
        <h1
          style={{
            fontSize: '22px',
            fontWeight: '900',
            color: headingColor,
            margin: 0,
            fontFamily: 'var(--font-heading), var(--font-arabic)',
          }}
        >
          {headerTitle || (isAr ? 'الواجبات' : 'Homework')}
        </h1>

        {onOpenCreate && (
        <button
          type="button"
          className="hw-header-btn"
          onClick={onOpenCreate}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            padding: '9px 18px',
            borderRadius: '10px',
            backgroundColor: brandBlue,
            color: '#FFFFFF',
            fontSize: '13px',
            fontWeight: '800',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          <Plus size={16} />
          <span>{isAr ? 'واجب جديد' : 'New Homework'}</span>
        </button>
        )}
      </div>

      {/* Unified Search & Filter Toolbar */}
      {!loadError && (
      <FilterToolbar
        lang={isAr ? 'ar' : 'en'}
        searchValue={searchQuery}
        onSearchChange={(val) => {
          onSearchChange(val);
          setCurrentPage(1);
        }}
        searchPlaceholder={isAr ? 'بحث في الواجبات...' : 'Search homework...'}
        tabs={[
          { id: 'all', label: isAr ? 'الكل' : 'All', count: homeworks.length },
          {
            id: 'pending',
            label: isAr ? 'للتصحيح' : 'To Grade',
            count: homeworks.filter((h) => Number(h.pendingGrading || 0) > 0).length,
          },
          {
            id: 'completed',
            label: isAr ? 'مكتمل' : 'Done',
            count: homeworks.filter((h) => Number(h.pendingGrading || 0) === 0).length,
          },
        ]}
        activeTab={filterStatus}
        onTabChange={(id) => {
          onFilterStatusChange(id);
          setCurrentPage(1);
        }}
        extra={
          extraFiltersNode !== null ? (
            extraFiltersNode
          ) : onFilterCourseChange ? (
            <select
              value={filterCourse}
              onChange={(e) => {
                onFilterCourseChange(e.target.value);
                setCurrentPage(1);
              }}
              style={{
                padding: '7px 12px',
                borderRadius: '10px',
                border: `1px solid ${cardBorder}`,
                backgroundColor: isDark ? 'var(--bg-subtle)' : '#F5FAFE',
                color: headingColor,
                fontSize: '12.5px',
                fontFamily: 'inherit',
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              <option value="all">{isAr ? 'كل المقررات' : 'All Courses'}</option>
              {courseOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          ) : null
        }
      />
      )}

      {/* Error State */}
      {loadError && !isLoading && (
        <div
          style={{
            backgroundColor: isDark ? 'rgba(239, 68, 68, 0.1)' : '#FEF2F2',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: 'var(--radius-xl)',
            padding: '20px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#EF4444', fontWeight: '700', fontSize: '13.5px' }}>
            <AlertCircle size={18} />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={onRetry}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 14px',
              borderRadius: '8px',
              backgroundColor: '#EF4444',
              color: '#FFFFFF',
              border: 'none',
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

      {/* Loading Skeletons */}
      {isLoading ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))',
            gap: '18px',
          }}
        >
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              style={{
                backgroundColor: 'var(--bg-surface-elevated)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-xl)',
                padding: '20px',
                minHeight: '220px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '14px',
              }}
            >
              <div style={{ height: '20px', width: '55%', borderRadius: '6px', backgroundColor: 'var(--bg-subtle)' }} />
              <div style={{ height: '18px', width: '85%', borderRadius: '6px', backgroundColor: 'var(--bg-subtle)' }} />
              <div style={{ height: '48px', width: '100%', borderRadius: '8px', backgroundColor: 'var(--bg-subtle)' }} />
              <div style={{ height: '38px', width: '100%', borderRadius: '8px', backgroundColor: 'var(--bg-subtle)' }} />
            </div>
          ))}
        </div>
      ) : loadError ? null : (
        /* Homeworks Cards Grid */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))',
            gap: '18px',
          }}
        >
          {filteredHomeworks.length === 0 ? (
            <div
              style={{
                gridColumn: '1 / -1',
                textAlign: 'center',
                padding: '48px 16px',
                backgroundColor: 'var(--bg-surface-elevated)',
                borderRadius: 'var(--radius-xl)',
                border: '1px dashed var(--border-subtle)',
                color: 'var(--text-muted)',
              }}
            >
              <FileText size={40} style={{ margin: '0 auto 12px', opacity: 0.35, display: 'block' }} />
              <p style={{ margin: '0 0 14px', fontSize: '15px', fontWeight: '700', color: headingColor }}>
                {homeworks.length === 0
                  ? emptyTitle || (isAr ? 'لا توجد واجبات بعد' : 'No homework yet')
                  : isAr
                    ? 'لا توجد نتائج مطابقة'
                    : 'No matching homework'}
              </p>
              {homeworks.length === 0 ? (
                onOpenCreate ? (
                <button
                  type="button"
                  onClick={onOpenCreate}
                  style={{
                    padding: '9px 18px',
                    borderRadius: '10px',
                    backgroundColor: brandBlue,
                    color: '#FFFFFF',
                    border: 'none',
                    fontSize: '13px',
                    fontWeight: '700',
                    cursor: 'pointer',
                  }}
                >
                  {isAr ? 'واجب جديد' : 'New Homework'}
                </button>
                ) : null
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange('');
                    onFilterCourseChange?.('all');
                    onFilterStatusChange('all');
                  }}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    backgroundColor: isDark ? 'var(--bg-subtle)' : '#EAF4FC',
                    color: headingColor,
                    border: `1px solid ${cardBorder}`,
                    fontSize: '12.5px',
                    fontWeight: '700',
                    cursor: 'pointer',
                  }}
                >
                  {isAr ? 'مسح الفلاتر' : 'Reset'}
                </button>
              )}
            </div>
          ) : (
            filteredHomeworks
              .slice(
                (Math.min(currentPage, Math.max(1, Math.ceil(filteredHomeworks.length / pageSize))) - 1) * pageSize,
                Math.min(currentPage, Math.max(1, Math.ceil(filteredHomeworks.length / pageSize))) * pageSize
              )
              .map((hw) => {
              const hasAttachment = Boolean(hw.attachmentUrl);
              return (
                <div
                  key={hw.id}
                  style={{
                    backgroundColor: isDark ? 'var(--bg-surface-elevated)' : '#FFFFFF',
                    border: `1px solid ${cardBorder}`,
                    borderRadius: '14px',
                    padding: '18px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                  }}
                >
                  <div>
                    {/* Top Row: Badges + Edit/Delete */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: '8px',
                        marginBottom: '12px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: '800',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            backgroundColor: isDark ? 'rgba(0, 102, 204, 0.15)' : 'rgba(0, 102, 204, 0.08)',
                            color: 'var(--primary)',
                            border: '1px solid rgba(0, 102, 204, 0.2)',
                          }}
                        >
                          {hw.courseTitleAr || (isAr ? 'المقرر الدراسي' : 'Course')}
                        </span>

                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: '700',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            backgroundColor: 'var(--bg-subtle)',
                            color: 'var(--text-secondary)',
                            border: '1px solid var(--border-subtle)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          {hasAttachment ? (
                            <FileCheck size={11} color="var(--primary)" />
                          ) : (
                            <FileText size={11} color="var(--primary)" />
                          )}
                          <span>
                            {hasAttachment
                              ? hw.fileType === 'image'
                                ? isAr
                                  ? 'صورة'
                                  : 'Image'
                                : isAr
                                  ? 'ملف PDF'
                                  : 'PDF File'
                              : isAr
                                ? 'واجب نصي'
                                : 'Text Task'}
                          </span>
                        </span>

                        {hw.isCenterHomework && (
                          <span
                            style={{
                              fontSize: '10.5px',
                              fontWeight: '800',
                              padding: '3px 8px',
                              borderRadius: '6px',
                              backgroundColor: 'rgba(124, 58, 237, 0.12)',
                              color: '#7C3AED',
                              border: '1px solid rgba(124, 58, 237, 0.25)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <Building2 size={11} />
                            <span>{hw.studyGroupNameAr || hw.centerName || (isAr ? 'مجموعة سنتر' : 'Center')}</span>
                          </span>
                        )}
                      </div>

                      {(onOpenEdit || onPromptDelete) && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                        {onOpenEdit && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenEdit(hw);
                          }}
                          title={isAr ? 'تعديل الواجب' : 'Edit Homework'}
                          style={{
                            padding: '5px 7px',
                            borderRadius: '6px',
                            backgroundColor: 'transparent',
                            border: '1px solid var(--border-subtle)',
                            color: 'var(--text-muted)',
                            cursor: 'pointer',
                            display: 'inline-flex',
                          }}
                        >
                          <Edit3 size={13} />
                        </button>
                        )}

                        {onPromptDelete && (
                        <button
                          type="button"
                          onClick={(e) => onPromptDelete(hw.id, hw.titleAr, e)}
                          title={isAr ? 'حذف الواجب' : 'Delete Homework'}
                          style={{
                            padding: '5px 7px',
                            borderRadius: '6px',
                            backgroundColor: 'transparent',
                            border: '1px solid var(--border-subtle)',
                            color: '#EF4444',
                            cursor: 'pointer',
                            display: 'inline-flex',
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                        )}
                      </div>
                      )}
                    </div>

                    {/* Title */}
                    <h2
                      style={{
                        fontSize: '15.5px',
                        fontWeight: '900',
                        color: headingColor,
                        margin: '0 0 8px',
                        lineHeight: 1.4,
                        fontFamily: 'var(--font-heading), var(--font-arabic)',
                      }}
                    >
                      {hw.titleAr}
                    </h2>

                    {/* Metadata */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', marginBottom: '16px' }}>
                      {showTeacherMeta && hw.teacherNameAr && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: '700', color: 'var(--primary)' }}>
                          <Users size={13} style={{ flexShrink: 0 }} />
                          <span>{isAr ? `المعلم: أ/ ${hw.teacherNameAr}` : `Teacher: ${hw.teacherNameAr}`}</span>
                        </div>
                      )}
                      {hw.lessonAr && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                          <Layers size={13} color="var(--primary)" style={{ flexShrink: 0 }} />
                          <span>{hw.lessonAr}</span>
                        </div>
                      )}

                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', color: 'var(--text-muted)', flexWrap: 'wrap' }}>
                        <Calendar size={12} style={{ flexShrink: 0 }} />
                        <span>
                          {hw.dueDate
                            ? `${isAr ? 'آخر موعد:' : 'Due:'} ${hw.dueDate} (${hw.dueTime || '23:59'})`
                            : isAr
                              ? 'مفتوح بدون موعد نهائي'
                              : 'Open deadline'}
                        </span>
                        {hw.targetLocationAr && (
                          <>
                            <span>•</span>
                            <MapPin size={12} style={{ flexShrink: 0 }} />
                            <span>{hw.targetLocationAr}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    {/* Stats Strip */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, 1fr)',
                        gap: '6px',
                        padding: '9px 8px',
                        borderRadius: '9px',
                        backgroundColor: isDark ? 'var(--bg-subtle)' : '#F1F7FC',
                        border: `1px solid ${cardBorder}`,
                        marginBottom: '12px',
                        textAlign: 'center',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '13.5px', fontWeight: '900', color: 'var(--success)' }}>
                          {Math.max(0, Number(hw.submittedCount || 0) - Number(hw.pendingGrading || 0))}
                        </div>
                        <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginTop: '1px' }}>
                          {isAr ? 'مصحح' : 'Graded'}
                        </div>
                      </div>

                      <div>
                        <div
                          style={{
                            fontSize: '13.5px',
                            fontWeight: '900',
                            color: Number(hw.pendingGrading || 0) > 0 ? '#D97706' : headingColor,
                          }}
                        >
                          {hw.pendingGrading || 0}
                        </div>
                        <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginTop: '1px' }}>
                          {isAr ? 'للتصحيح' : 'Pending'}
                        </div>
                      </div>

                      <div>
                        <div style={{ fontSize: '13.5px', fontWeight: '900', color: brandBlue }}>
                          {hw.maxGrade}
                        </div>
                        <div style={{ fontSize: '10.5px', color: 'var(--text-muted)', marginTop: '1px' }}>
                          {isAr ? 'الدرجة' : 'Max'}
                        </div>
                      </div>
                    </div>

                    {/* Action Button */}
                    <button
                      type="button"
                      onClick={() => onOpenDetail(hw.id)}
                      style={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        padding: '9px 14px',
                        borderRadius: '9px',
                        backgroundColor: brandBlue,
                        color: '#FFFFFF',
                        fontSize: '12.5px',
                        fontWeight: '800',
                        border: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      <Users size={14} />
                      <span>
                        {isAr
                          ? `التسليمات (${hw.submittedCount || 0})`
                          : `Submissions (${hw.submittedCount || 0})`}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
      {!isLoading && !loadError && filteredHomeworks.length > 0 && (
        <Pagination
          currentPage={Math.min(currentPage, Math.max(1, Math.ceil(filteredHomeworks.length / pageSize)))}
          totalPages={Math.max(1, Math.ceil(filteredHomeworks.length / pageSize))}
          totalItems={filteredHomeworks.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
          pageSizeOptions={[6, 9, 12, 24]}
          lang={isAr ? 'ar' : 'en'}
        />
      )}
    </div>
  );
};
