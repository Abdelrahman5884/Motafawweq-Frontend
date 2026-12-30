import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Search, X } from 'lucide-react';
import { SBadge, SCard } from '../../../components/student/ui';
import { Pagination } from '../../../components/common';

const PAGE_SIZE_OPTIONS = [10, 15, 25, 50];

export const CenterAuditLogSection = ({
  auditLogs = [],
  auditLogsMeta = null,
  loading = false,
  onRefreshAuditLogs,
  lang = 'ar',
  isRtl = true,
}) => {
  const isAr = lang === 'ar';
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('all');
  const [page, setPage] = useState(() => Number(auditLogsMeta?.currentPage || 1));
  const [perPage, setPerPage] = useState(() => Number(auditLogsMeta?.perPage || 15));
  const [refreshing, setRefreshing] = useState(false);

  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const fetchPage = useCallback(
    async (targetPage, targetPerPage, targetLevel, targetSearch) => {
      if (!onRefreshAuditLogs) return;
      setRefreshing(true);
      try {
        await onRefreshAuditLogs({
          page: targetPage,
          perPage: targetPerPage,
          level: targetLevel,
          search: targetSearch,
        });
      } finally {
        if (mountedRef.current) {
          setRefreshing(false);
        }
      }
    },
    [onRefreshAuditLogs]
  );

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) {
        fetchPage(page, perPage, levelFilter, debouncedSearch);
      }
    });
    return () => {
      active = false;
    };
  }, [page, perPage, levelFilter, debouncedSearch, fetchPage]);

  const currentPage = Number(auditLogsMeta?.currentPage || page || 1);
  const totalItems = Number(auditLogsMeta?.total ?? auditLogs.length);
  const lastPage = Math.max(1, Number(auditLogsMeta?.lastPage || Math.ceil(totalItems / perPage) || 1));

  const visibleLogs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q || q === debouncedSearch.toLowerCase()) return auditLogs;
    return auditLogs.filter(
      (log) =>
        (log.actionAr || '').toLowerCase().includes(q) ||
        (log.detailsAr || '').toLowerCase().includes(q) ||
        (log.userAr || '').toLowerCase().includes(q) ||
        (log.event || '').toLowerCase().includes(q)
    );
  }, [auditLogs, searchTerm, debouncedSearch]);

  const isBusy = loading || refreshing;

  const handleGoToPage = (nextPage) => {
    const clamped = Math.max(1, Math.min(lastPage, nextPage));
    if (clamped === page || isBusy) return;
    setPage(clamped);
  };

  const handleLevelChange = (nextLevel) => {
    setLevelFilter(nextLevel);
    setPage(1);
  };

  const handlePerPageChange = (nextSize) => {
    setPerPage(Number(nextSize) || 15);
    setPage(1);
  };

  const handleClearSearch = () => {
    setSearchTerm('');
    setDebouncedSearch('');
    setPage(1);
  };

  return (
    <SCard
      padding={0}
      style={{
        border: '1px solid var(--border-subtle)',
        boxShadow: 'var(--shadow-xs)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          padding: '16px 20px',
          borderBottom: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <h3 style={{ fontSize: '15.5px', fontWeight: '800', color: 'var(--text-primary)', margin: 0 }}>
            {isAr ? 'سجل العمليات' : 'Audit Log'}
          </h3>
          <SBadge variant="default" size="xs">
            {totalItems.toLocaleString()}
          </SBadge>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              className="co-input"
              placeholder={isAr ? 'بحث...' : 'Search...'}
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              style={{
                height: '36px',
                paddingInlineStart: '34px',
                paddingInlineEnd: searchTerm ? '30px' : '12px',
                width: '200px',
                fontSize: '12.5px',
              }}
            />
            <Search
              size={14}
              color="var(--text-muted)"
              style={{
                position: 'absolute',
                insetInlineStart: '11px',
                top: '50%',
                transform: 'translateY(-50%)',
                pointerEvents: 'none',
              }}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={handleClearSearch}
                aria-label={isAr ? 'مسح' : 'Clear'}
                style={{
                  position: 'absolute',
                  insetInlineEnd: '8px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '2px',
                  display: 'inline-flex',
                  alignItems: 'center',
                }}
              >
                <X size={13} />
              </button>
            )}
          </div>

          <select
            aria-label={isAr ? 'المستوى' : 'Severity'}
            className="co-input"
            value={levelFilter}
            onChange={(e) => handleLevelChange(e.target.value)}
            style={{ height: '36px', width: 'auto', paddingBlock: 0, fontSize: '12.5px', fontWeight: '700' }}
          >
            <option value="all">{isAr ? 'الكل' : 'All'}</option>
            <option value="info">{isAr ? 'عادي' : 'Info'}</option>
            <option value="warning">{isAr ? 'تنبيه' : 'Warning'}</option>
            <option value="critical">{isAr ? 'حرج' : 'Critical'}</option>
          </select>
        </div>
      </div>

      {visibleLogs.length === 0 && !isBusy ? (
        <div style={{ padding: '40px 24px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13px' }}>
          <Activity size={26} color="var(--primary)" style={{ margin: '0 auto 8px', display: 'block', opacity: 0.65 }} />
          <div style={{ fontWeight: '700', color: 'var(--text-primary)' }}>
            {isAr ? 'لا توجد عمليات مسجلة' : 'No audit logs found'}
          </div>
          {(searchTerm || levelFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setDebouncedSearch('');
                setLevelFilter('all');
                setPage(1);
              }}
              style={{
                marginTop: '8px',
                background: 'none',
                border: 'none',
                color: 'var(--primary)',
                fontSize: '12px',
                fontWeight: '800',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              {isAr ? 'عرض الكل' : 'Show all'}
            </button>
          )}
        </div>
      ) : (
        <div style={{ overflowX: 'auto', opacity: isBusy ? 0.6 : 1, transition: 'opacity 0.15s ease' }}>
          <table className="co-table" style={{ minWidth: '640px', textAlign: isRtl ? 'right' : 'left' }}>
            <thead>
              <tr>
                <th>{isAr ? 'الوقت' : 'Time'}</th>
                <th>{isAr ? 'العملية' : 'Action'}</th>
                <th>{isAr ? 'المنفذ' : 'Actor'}</th>
                <th>{isAr ? 'التفاصيل' : 'Details'}</th>
              </tr>
            </thead>
            <tbody>
              {visibleLogs.map((log) => {
                const isCritical = log.level === 'critical' || log.level === 'error';
                const isWarning = log.level === 'warning';
                const badgeVariant = isCritical ? 'danger' : isWarning ? 'warning' : 'primary';

                return (
                  <tr key={log.id}>
                    <td style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap', fontSize: '12px' }}>
                      {log.timestamp}
                    </td>
                    <td>
                      <SBadge variant={badgeVariant} size="xs">
                        {log.actionAr}
                      </SBadge>
                    </td>
                    <td style={{ fontWeight: '700', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                      {log.userAr}
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '12.5px' }}>{log.detailsAr}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {totalItems > 0 && (
        <div style={{ padding: '0 20px 14px' }}>
          <Pagination
            currentPage={currentPage}
            totalItems={totalItems}
            pageSize={perPage}
            onPageChange={handleGoToPage}
            onPageSizeChange={handlePerPageChange}
            pageSizeOptions={PAGE_SIZE_OPTIONS}
            lang={lang}
          />
        </div>
      )}
    </SCard>
  );
};
