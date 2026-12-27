import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { toPng } from 'html-to-image';
import {
  Plus,
  Search,
  X,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { teacherApi } from '../../services/teacherApi';
import { CertificateModal } from '../../features/student/certificates/CertificateModal';
import { OfficialCertificateDocument } from '../../features/student/certificates/OfficialCertificateDocument';
import {
  formatCertForOfficial,
  resolveLiveVerifyUrl,
  waitForQrImage,
  CertificatesTable,
  IssueCertificateModal,
  RevokeCertificateModal,
} from '../../features/teacher/certificates';

export const TeacherCertificatesView = () => {
  const { lang, isRtl } = useLanguage();
  const { isDark } = useTheme();
  const isAr = lang === 'ar';
  const cardBorder = isDark ? 'var(--border-subtle)' : '#C2DCF0';
  const headingColor = isDark ? 'var(--text-primary)' : '#06254E';
  const brandBlue = isDark ? 'var(--primary)' : '#0E6BA8';

  // Responsive breakpoint via matchMedia
  const [isMobile, setIsMobile] = useState(
    () => (typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false)
  );
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = (e) => setIsMobile(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Data state
  const [certificates, setCertificates] = useState([]);
  const [coursesList, setCoursesList] = useState([]);
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  // Server-backed filters & pagination
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterCourse, setFilterCourse] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all'); // 'all' | 'verified' | 'revoked'
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals & row PNG share
  const [previewCert, setPreviewCert] = useState(null);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [certToRevoke, setCertToRevoke] = useState(null);
  const [sharingRowId, setSharingRowId] = useState(null);
  const [sharingCert, setSharingCert] = useState(null);
  const [toast, setToast] = useState(null);

  const offscreenCertRef = useRef(null);
  const toastTimerRef = useRef(null);
  const listReqSeqRef = useRef(0);

  const showToast = useCallback((message, type = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => setToast(null), 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Load teacher's courses once
  useEffect(() => {
    let active = true;
    teacherApi.courses
      .list()
      .then((res) => {
        if (!active) return;
        setCoursesList(Array.isArray(res?.data) ? res.data : []);
      })
      .catch(() => {
        // Non-fatal: modal allows free-text course name fallback
      });
    return () => {
      active = false;
    };
  }, []);

  // Load certificates whenever filters, page, or reloadTick change
  useEffect(() => {
    const seq = ++listReqSeqRef.current;
    let active = true;

    const params = { page, per_page: pageSize };
    if (debouncedSearch) params.search = debouncedSearch;
    if (filterCourse !== 'all') params.course_id = filterCourse;
    if (filterStatus !== 'all') params.status = filterStatus;

    teacherApi.certificates
      .list(params)
      .then((res) => {
        if (!active || seq !== listReqSeqRef.current) return;
        const list = Array.isArray(res?.data) ? res.data : [];
        const meta = res?.meta || {};
        setCertificates(list);
        setPagination({
          current_page: Number(meta.current_page || 1),
          last_page: Number(meta.last_page || 1),
          total: Number(meta.total ?? list.length),
        });
        setLoadError('');
      })
      .catch((err) => {
        if (!active || seq !== listReqSeqRef.current) return;
        setLoadError(err?.message || (isAr ? 'تعذر تحميل سجل الشهادات.' : 'Failed to load certificates.'));
      })
      .finally(() => {
        if (active && seq === listReqSeqRef.current) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [debouncedSearch, filterCourse, filterStatus, page, pageSize, reloadTick, isAr]);

  const triggerReload = () => {
    setIsLoading(true);
    setLoadError('');
    setReloadTick((t) => t + 1);
  };

  // Dynamic course options built strictly from teacher's real courses + loaded certificates
  const courseFilterOptions = useMemo(() => {
    const map = new Map();
    coursesList.forEach((c) => {
      const id = String(c.uuid || c.id);
      const title = c.titleAr || c.title_ar || c.title;
      if (id && title) map.set(id, title);
    });
    certificates.forEach((cert) => {
      const key = cert.courseId ? String(cert.courseId) : cert.courseNameAr;
      if (key && cert.courseNameAr && !map.has(key)) {
        map.set(key, cert.courseNameAr);
      }
    });
    return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
  }, [coursesList, certificates]);

  // Issue single certificate
  const handleIssueSingle = async (payload) => {
    const res = await teacherApi.certificates.issue(payload);
    const issued = res?.data;
    setShowIssueModal(false);
    if (issued) {
      setPreviewCert(issued);
    }
    setPage(1);
    setReloadTick((t) => t + 1);
    showToast(
      isAr
        ? 'تم إصدار الشهادة وحفظها وتوثيقها برمز QR بنجاح.'
        : 'Certificate issued and cryptographically signed.'
    );
  };

  // Bulk issue certificates
  const handleIssueBulk = async (payload) => {
    const res = await teacherApi.certificates.bulkIssue(payload);
    const createdList = Array.isArray(res?.data) ? res.data : [];
    setShowIssueModal(false);
    setPage(1);
    setReloadTick((t) => t + 1);
    showToast(
      isAr
        ? `تم إصدار ${createdList.length} شهادة معتمدة بنجاح.`
        : `Successfully issued ${createdList.length} certificates.`
    );
  };

  // Revoke certificate
  const handleConfirmRevoke = async (certUuid, reason) => {
    const res = await teacherApi.certificates.revoke(certUuid, reason);
    const updated = res?.data;
    if (updated) {
      setCertificates((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    }
    setCertToRevoke(null);
    setReloadTick((t) => t + 1);
    showToast(
      isAr
        ? 'تم إلغاء الشهادة وتحديث حالة التحقق الرسمية بنجاح.'
        : 'Certificate revoked and verification registry updated.'
    );
  };

  // Share as crisp PNG image (waits reliably for QR data URL!)
  const handleShareRowImage = async (cert) => {
    if (sharingRowId || !cert || cert.status === 'revoked') return;
    setSharingRowId(cert.id);
    const formatted = formatCertForOfficial(cert);
    setSharingCert(formatted);

    try {
      await new Promise((r) => setTimeout(r, 60));
      if (!offscreenCertRef.current) {
        throw new Error('Export canvas not ready');
      }
      await waitForQrImage(offscreenCertRef.current, 900);

      const dataUrl = await toPng(offscreenCertRef.current, {
        pixelRatio: 2.2,
        cacheBust: true,
        backgroundColor: '#FFFFFF',
      });

      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const studentName = cert.studentNameAr || 'الطالب';
      const courseName = cert.courseNameAr || 'المقرر';
      const fileName = `شهادة-${studentName}.png`
        .replace(/[/\\?%*:|"<>]/g, '-')
        .replace(/\s+/g, '-');
      const file = new File([blob], fileName, { type: 'image/png' });
      const verifyUrl = resolveLiveVerifyUrl(cert);
      const message = isAr
        ? `شهادة تقدير معتمدة للطالب: *${studentName}*\nفي مقرر: *${courseName}*\nمنصة متفوّق التعليمية\nرابط التحقق: ${verifyUrl}`
        : `Official Verified Certificate for: *${studentName}*\nCourse: *${courseName}*\nMotafawweq Platform\nVerification: ${verifyUrl}`;

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: isAr ? `شهادة تقدير - ${studentName}` : `Certificate - ${studentName}`,
          text: message,
        });
      } else {
        const link = document.createElement('a');
        link.download = fileName;
        link.href = dataUrl;
        link.click();

        try {
          if (navigator.clipboard && window.ClipboardItem) {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          }
        } catch {
          // Clipboard image write unsupported in some browsers
        }

        window.open(
          `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`,
          '_blank',
          'noopener,noreferrer'
        );
        showToast(
          isAr
            ? 'تم حفظ صورة الشهادة ونسخها للحافظة وفتح رابط المشاركة.'
            : 'Certificate image saved, copied, and WhatsApp share opened.'
        );
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        showToast(
          isAr ? 'تعذر تجهيز صورة الشهادة للمشاركة.' : 'Failed to prepare certificate image.',
          'error'
        );
      }
    } finally {
      setSharingRowId(null);
      setSharingCert(null);
    }
  };

  const formattedPreviewCert = useMemo(() => formatCertForOfficial(previewCert), [previewCert]);
  const hasActiveFilters = Boolean(debouncedSearch || filterCourse !== 'all' || filterStatus !== 'all');

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setFilterCourse('all');
    setFilterStatus('all');
    setPage(1);
  };

  return (
    <div
      style={{
        maxWidth: '1240px',
        margin: '0 auto',
        padding: isMobile ? '16px 14px 60px' : '28px 24px 80px',
        fontFamily: 'var(--font-arabic)',
        direction: isRtl ? 'rtl' : 'ltr',
      }}
    >
      {/* Off-screen export node mounted strictly while sharing a row PNG */}
      {sharingCert && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            top: '-9999px',
            left: '-9999px',
            width: '960px',
            height: '662px',
            pointerEvents: 'none',
            zIndex: -100,
            overflow: 'hidden',
          }}
        >
          <OfficialCertificateDocument
            ref={offscreenCertRef}
            cert={sharingCert}
            lang={lang}
            isExport={true}
          />
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: isRtl ? '24px' : 'auto',
            left: isRtl ? 'auto' : '24px',
            zIndex: 10000,
            backgroundColor: toast.type === 'error' ? '#7F1D1D' : '#06254E',
            color: '#FFFFFF',
            padding: '12px 18px',
            borderRadius: '14px',
            boxShadow: '0 12px 30px rgba(0,0,0,0.3)',
            border: `1px solid ${toast.type === 'error' ? 'rgba(248, 113, 113, 0.5)' : 'rgba(56, 189, 248, 0.4)'}`,
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '13px',
            fontWeight: '700',
            maxWidth: '440px',
          }}
        >
          {toast.type === 'error' ? (
            <AlertCircle size={18} color="#FCA5A5" style={{ flexShrink: 0 }} />
          ) : (
            <CheckCircle2 size={18} color="#38BDF8" style={{ flexShrink: 0 }} />
          )}
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            style={{ background: 'none', border: 'none', color: '#CBD5E1', cursor: 'pointer', padding: '2px', marginInlineStart: '4px' }}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '18px',
        }}
      >
        <h1
          style={{
            fontSize: isMobile ? '20px' : '22px',
            fontWeight: '900',
            color: headingColor,
            margin: 0,
          }}
        >
          {isAr ? 'الشهادات' : 'Certificates'}
        </h1>

        <button
          type="button"
          onClick={() => setShowIssueModal(true)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '7px',
            padding: '9px 18px',
            borderRadius: '10px',
            backgroundColor: brandBlue,
            color: '#FFFFFF',
            border: 'none',
            fontSize: '13px',
            fontWeight: '800',
            cursor: 'pointer',
            width: isMobile ? '100%' : 'auto',
          }}
        >
          <Plus size={16} />
          <span>{isAr ? 'إصدار شهادة' : 'Issue'}</span>
        </button>
      </div>

      {/* Search, Course Filter & Status Filter */}
      <div
        style={{
          display: 'flex',
          alignItems: 'stretch',
          justifyContent: 'space-between',
          flexDirection: isMobile ? 'column' : 'row',
          gap: '10px',
          marginBottom: '16px',
          flexWrap: 'wrap',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: isDark ? 'var(--bg-surface)' : '#FFFFFF',
            border: `1px solid ${cardBorder}`,
            borderRadius: '11px',
            padding: '6px 12px',
            flex: '1 1 220px',
          }}
        >
          <Search size={15} color="var(--text-secondary)" />
          <input
            type="text"
            placeholder={isAr ? 'بحث...' : 'Search...'}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            style={{
              border: 'none',
              outline: 'none',
              background: 'transparent',
              color: headingColor,
              fontSize: '13px',
              fontFamily: 'inherit',
              width: '100%',
              padding: '4px 0',
            }}
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput('')}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '2px' }}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <select
          value={filterCourse}
          onChange={(e) => {
            setFilterCourse(e.target.value);
            setPage(1);
          }}
          style={{
            padding: '8px 12px',
            borderRadius: '11px',
            backgroundColor: isDark ? 'var(--bg-surface)' : '#FFFFFF',
            border: `1px solid ${cardBorder}`,
            color: headingColor,
            fontSize: '12.5px',
            fontWeight: '700',
            fontFamily: 'inherit',
            outline: 'none',
            cursor: 'pointer',
          }}
        >
          <option value="all">{isAr ? 'كل المقررات' : 'All Courses'}</option>
          {courseFilterOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <div
          style={{
            display: 'inline-flex',
            backgroundColor: isDark ? 'var(--bg-surface)' : '#EAF4FC',
            border: `1px solid ${cardBorder}`,
            borderRadius: '11px',
            padding: '3px',
            gap: '3px',
          }}
        >
          {[
            { id: 'all', label: isAr ? 'الكل' : 'All' },
            { id: 'verified', label: isAr ? 'معتمدة' : 'Verified' },
            { id: 'revoked', label: isAr ? 'ملغاة' : 'Revoked' },
          ].map((tab) => {
            const active = filterStatus === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilterStatus(tab.id);
                  setPage(1);
                }}
                style={{
                  flex: isMobile ? 1 : 'initial',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '6px 12px',
                  fontSize: '12px',
                  fontWeight: '800',
                  backgroundColor: active ? (isDark ? 'var(--primary)' : '#06254E') : 'transparent',
                  color: active ? '#FFFFFF' : headingColor,
                  cursor: 'pointer',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content: Loading / Error / Table */}
      {isLoading ? (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderRadius: '18px',
            border: '1px solid var(--border-subtle)',
            padding: '48px 20px',
            textAlign: 'center',
            color: 'var(--text-secondary)',
            fontSize: '13.5px',
            fontWeight: '700',
          }}
        >
          {isAr ? 'جاري تحميل سجل الشهادات المعتمدة...' : 'Loading certificates registry...'}
        </div>
      ) : loadError ? (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderRadius: '18px',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            padding: '36px 20px',
            textAlign: 'center',
          }}
        >
          <AlertCircle size={30} color="#EF4444" style={{ marginBottom: '8px' }} />
          <div style={{ fontSize: '14.5px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '12px' }}>
            {loadError}
          </div>
          <button
            type="button"
            onClick={triggerReload}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 18px',
              borderRadius: '11px',
              backgroundColor: 'var(--primary)',
              color: '#FFFFFF',
              border: 'none',
              fontSize: '13px',
              fontWeight: '800',
              cursor: 'pointer',
            }}
          >
            <RefreshCw size={14} />
            <span>{isAr ? 'إعادة المحاولة' : 'Retry'}</span>
          </button>
        </div>
      ) : (
        <CertificatesTable
          certificates={certificates}
          pagination={pagination}
          pageSize={pageSize}
          sharingRowId={sharingRowId}
          hasActiveFilters={hasActiveFilters}
          onPreview={setPreviewCert}
          onShareImage={handleShareRowImage}
          onRevoke={setCertToRevoke}
          onPageChange={(nextPage) => {
            setIsLoading(true);
            setPage(nextPage);
          }}
          onPageSizeChange={(nextSize) => {
            setIsLoading(true);
            setPageSize(nextSize);
            setPage(1);
          }}
          onResetFilters={handleResetFilters}
          onOpenIssue={() => setShowIssueModal(true)}
          lang={lang}
          isRtl={isRtl}
          isMobile={isMobile}
        />
      )}

      {/* Official Certificate Preview Modal */}
      {formattedPreviewCert && (
        <CertificateModal
          selectedCert={formattedPreviewCert}
          onClose={() => setPreviewCert(null)}
          lang={lang}
        />
      )}

      {/* Issue / Bulk Issue Modal */}
      {showIssueModal && (
        <IssueCertificateModal
          courses={coursesList}
          onIssueSingle={handleIssueSingle}
          onIssueBulk={handleIssueBulk}
          onClose={() => setShowIssueModal(false)}
          lang={lang}
          isRtl={isRtl}
          isMobile={isMobile}
        />
      )}

      {/* Revoke Certificate Confirmation Modal */}
      {certToRevoke && (
        <RevokeCertificateModal
          certificate={certToRevoke}
          onConfirm={handleConfirmRevoke}
          onClose={() => setCertToRevoke(null)}
          lang={lang}
          isRtl={isRtl}
        />
      )}
    </div>
  );
};

export default TeacherCertificatesView;
