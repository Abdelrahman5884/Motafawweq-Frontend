/**
 * Motafawweq — Canonical Reusable Pagination Component
 * Use this component across the entire platform wherever pagination is needed.
 *
 * Usage:
 *   import { Pagination } from '../../components/common';
 *   <Pagination
 *     currentPage={page}
 *     totalItems={items.length}
 *     pageSize={pageSize}
 *     onPageChange={setPage}
 *     onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
 *     lang={lang}
 *   />
 */
import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';

function buildPageRange(currentPage, totalPages) {
  if (totalPages <= 9) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages = [];
  if (currentPage <= 5) {
    for (let i = 1; i <= 7; i += 1) pages.push(i);
    pages.push('ellipsis-right');
    pages.push(totalPages);
  } else if (currentPage >= totalPages - 4) {
    pages.push(1);
    pages.push('ellipsis-left');
    for (let i = totalPages - 6; i <= totalPages; i += 1) pages.push(i);
  } else {
    pages.push(1);
    pages.push('ellipsis-left');
    for (let i = currentPage - 2; i <= currentPage + 2; i += 1) pages.push(i);
    pages.push('ellipsis-right');
    pages.push(totalPages);
  }
  return pages;
}

export const Pagination = ({
  currentPage = 1,
  totalItems = 0,
  pageSize = 9,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [6, 9, 12, 24, 50],
  lang = 'ar',
  style = {},
}) => {
  const isAr = lang === 'ar';
  const safeTotal = Math.max(0, Number(totalItems) || 0);
  const safeSize = Math.max(1, Number(pageSize) || 9);
  const totalPages = Math.max(1, Math.ceil(safeTotal / safeSize));
  const safePage = Math.min(Math.max(1, Number(currentPage) || 1), totalPages);

  const pageItems = useMemo(() => buildPageRange(safePage, totalPages), [safePage, totalPages]);

  if (safeTotal === 0) return null;

  const startItem = (safePage - 1) * safeSize + 1;
  const endItem = Math.min(safePage * safeSize, safeTotal);
  const canPrev = safePage > 1;
  const canNext = safePage < totalPages;

  const PrevIcon = isAr ? ChevronRight : ChevronLeft;
  const NextIcon = isAr ? ChevronLeft : ChevronRight;

  const normalizedOptions = pageSizeOptions.includes(safeSize)
    ? pageSizeOptions
    : [...pageSizeOptions, safeSize].sort((a, b) => a - b);

  const btnBase = {
    minWidth: '36px',
    height: '36px',
    padding: '0 10px',
    borderRadius: '9px',
    border: '1px solid var(--border-subtle)',
    backgroundColor: 'var(--bg-surface)',
    color: 'var(--text-primary)',
    fontSize: '13px',
    fontWeight: '700',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '4px',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
    fontFamily: 'inherit',
    userSelect: 'none',
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        paddingTop: '14px',
        borderTop: '1px solid var(--border-subtle)',
        direction: isAr ? 'rtl' : 'ltr',
        fontFamily: isAr ? 'var(--font-arabic, sans-serif)' : 'inherit',
        ...style,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        {/* Page Controls */}
        <nav
          aria-label={isAr ? 'التنقل بين الصفحات' : 'Pagination'}
          style={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '6px',
          }}
        >
          {/* Back / Previous */}
          <button
            type="button"
            disabled={!canPrev}
            onClick={() => canPrev && onPageChange?.(safePage - 1)}
            style={{
              ...btnBase,
              padding: '0 12px',
              opacity: canPrev ? 1 : 0.45,
              cursor: canPrev ? 'pointer' : 'not-allowed',
              color: canPrev ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            <PrevIcon size={15} />
            <span>{isAr ? 'السابق' : 'Back'}</span>
          </button>

          {/* Page Numbers */}
          {pageItems.map((item) => {
            if (typeof item === 'string') {
              return (
                <span
                  key={item}
                  aria-hidden="true"
                  style={{
                    ...btnBase,
                    cursor: 'default',
                    color: 'var(--text-muted)',
                    backgroundColor: 'transparent',
                  }}
                >
                  <MoreHorizontal size={15} />
                </span>
              );
            }

            const isActive = item === safePage;
            return (
              <button
                key={item}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => !isActive && onPageChange?.(item)}
                style={{
                  ...btnBase,
                  backgroundColor: isActive ? 'var(--text-primary)' : 'var(--bg-surface)',
                  color: isActive ? 'var(--bg-surface)' : 'var(--text-primary)',
                  borderColor: isActive ? 'var(--text-primary)' : 'var(--border-subtle)',
                  fontWeight: isActive ? '900' : '700',
                  cursor: isActive ? 'default' : 'pointer',
                }}
              >
                {item}
              </button>
            );
          })}

          {/* Next */}
          <button
            type="button"
            disabled={!canNext}
            onClick={() => canNext && onPageChange?.(safePage + 1)}
            style={{
              ...btnBase,
              padding: '0 12px',
              opacity: canNext ? 1 : 0.45,
              cursor: canNext ? 'pointer' : 'not-allowed',
              color: canNext ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            <span>{isAr ? 'التالي' : 'Next'}</span>
            <NextIcon size={15} />
          </button>
        </nav>

        {/* Result per page selector */}
        {typeof onPageSizeChange === 'function' && (
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '13px',
              fontWeight: '700',
              color: 'var(--text-secondary)',
            }}
          >
            <span>{isAr ? 'النتائج في الصفحة' : 'Result per page'}</span>
            <select
              value={safeSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              style={{
                height: '36px',
                padding: '0 12px',
                borderRadius: '9px',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                fontSize: '13px',
                fontWeight: '800',
                cursor: 'pointer',
                outline: 'none',
                fontFamily: 'inherit',
              }}
            >
              {normalizedOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {/* Range counter (e.g. 1-9 من 24 / 1-50 of 1,250) */}
      <div
        style={{
          fontSize: '12.5px',
          fontWeight: '700',
          color: 'var(--text-secondary)',
        }}
      >
        {isAr
          ? `${startItem}-${endItem} من ${safeTotal.toLocaleString('en-US')}`
          : `${startItem}-${endItem} of ${safeTotal.toLocaleString('en-US')}`}
      </div>
    </div>
  );
};

export default Pagination;
