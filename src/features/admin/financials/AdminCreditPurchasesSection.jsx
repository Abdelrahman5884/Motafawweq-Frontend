import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Zap,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  Eye,
  Copy,
  Users,
  GraduationCap,
  ExternalLink,
  X,
  FileText,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { adminApi } from '../../../services/adminApi';

const ROLE_META = {
  student: { ar: 'طالب', en: 'Student', color: '#0284C7', bg: 'rgba(2, 132, 199, 0.1)', Icon: Users },
  teacher: { ar: 'معلم', en: 'Teacher', color: '#7C3AED', bg: 'rgba(124, 58, 237, 0.1)', Icon: GraduationCap },
};

const REJECTION_PRESETS_AR = [
  'صورة إيصال التحويل غير واضحة أو ناقصة',
  'كود العملية غير مطابق أو غير موجود',
  'المبلغ المحوّل أقل من سعر حزمة الكريدت المطلوبة',
  'لم يصل التحويل إلى حساب المنصة بعد',
];

export const AdminCreditPurchasesSection = ({
  lang = 'ar',
  refreshTick = 0,
  onStatusChanged,
  showToast,
}) => {
  const isAr = lang === 'ar';
  const cur = isAr ? 'ج.م' : 'EGP';
  const seqRef = useRef(0);

  const [statusFilter, setStatusFilter] = useState('pending_review');
  const [roleFilter, setRoleFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({
    pendingCount: 0,
    pendingAmountEgp: 0,
    approvedCount: 0,
    approvedCreditsTotal: 0,
    rejectedCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [busyUuid, setBusyUuid] = useState(null);
  const [copiedId, setCopiedId] = useState('');

  const [previewReq, setPreviewReq] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadPurchases = useCallback(async () => {
    const seq = ++seqRef.current;
    setLoading(true);
    try {
      const res = await adminApi.financials.creditPurchases.list({
        status: statusFilter,
        role: roleFilter === 'all' ? '' : roleFilter,
        search: search.trim(),
        per_page: 50,
      });
      if (seq !== seqRef.current) return;
      setItems(Array.isArray(res?.data) ? res.data : []);
      if (res?.meta?.summary) {
        setSummary(res.meta.summary);
      }
    } catch (err) {
      if (seq === seqRef.current) {
        showToast?.(err?.message || (isAr ? 'تعذر تحميل طلبات شحن الكريدت' : 'Failed to load credit purchases'), 'error');
      }
    } finally {
      if (seq === seqRef.current) setLoading(false);
    }
  }, [statusFilter, roleFilter, search, isAr, showToast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadPurchases();
    }, search ? 240 : 0);
    return () => window.clearTimeout(timer);
  }, [loadPurchases, refreshTick, search]);

  const handleApprove = async (req) => {
    const ok = window.confirm(
      isAr
        ? `تأكيد اعتماد شحن ${req.creditsAmount} كريدت إضافي لـ «${req.userName}» بمبلغ ${req.amountEgp} ج.م وإضافتها لرصيده فوراً؟`
        : `Approve ${req.creditsAmount} extra AI credits for "${req.userName}" (${req.amountEgp} EGP)?`
    );
    if (!ok) return;

    setBusyUuid(req.id);
    try {
      await adminApi.financials.creditPurchases.approve(req.id);
      showToast?.(
        isAr
          ? `تم اعتماد الشحن وإضافة ${req.creditsAmount} كريدت لـ «${req.userName}» بنجاح`
          : 'Credit purchase approved and added'
      );
      await loadPurchases();
      onStatusChanged?.();
    } catch (err) {
      showToast?.(err?.message || (isAr ? 'تعذر اعتماد طلب الشحن' : 'Failed to approve purchase'), 'error');
    } finally {
      setBusyUuid(null);
    }
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!rejectTarget || rejectReason.trim().length < 3) return;

    setBusyUuid(rejectTarget.id);
    try {
      await adminApi.financials.creditPurchases.reject(rejectTarget.id, rejectReason.trim());
      showToast?.(isAr ? `تم رفض طلب «${rejectTarget.userName}» وإبلاغه بالسبب` : 'Credit purchase rejected');
      setRejectTarget(null);
      setRejectReason('');
      await loadPurchases();
      onStatusChanged?.();
    } catch (err) {
      showToast?.(err?.message || (isAr ? 'تعذر رفض الطلب' : 'Failed to reject request'), 'error');
    } finally {
      setBusyUuid(null);
    }
  };

  const handleCopy = (code, id) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(''), 1800);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Summary KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: '14px' }}>
        {[
          {
            label: isAr ? 'طلبات شحن بانتظار المراجعة' : 'Pending Top-Ups',
            value: summary.pendingCount,
            sub: `${Number(summary.pendingAmountEgp || 0).toLocaleString()} ${cur}`,
            color: '#D97706',
            bg: 'rgba(245, 158, 11, 0.1)',
            Icon: Clock,
          },
          {
            label: isAr ? 'عمليات شحن معتمدة' : 'Approved Top-Ups',
            value: summary.approvedCount,
            sub: isAr
              ? `${Number(summary.approvedCreditsTotal || 0).toLocaleString()} كريدت مضاف`
              : `${Number(summary.approvedCreditsTotal || 0).toLocaleString()} credits added`,
            color: '#059669',
            bg: 'rgba(5, 150, 105, 0.1)',
            Icon: CheckCircle2,
          },
          {
            label: isAr ? 'طلبات مرفوضة' : 'Rejected',
            value: summary.rejectedCount,
            sub: isAr ? 'بأسباب مسجلة للمستخدم' : 'With logged reasons',
            color: '#DC2626',
            bg: 'rgba(220, 38, 38, 0.08)',
            Icon: XCircle,
          },
        ].map((kpi, idx) => {
          const KIcon = kpi.Icon;
          return (
            <div
              key={idx}
              style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '18px',
                padding: '16px 18px',
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
              }}
            >
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '13px',
                  backgroundColor: kpi.bg,
                  color: kpi.color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <KIcon size={20} />
              </div>
              <div>
                <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-secondary)' }}>{kpi.label}</div>
                <div style={{ fontSize: '22px', fontWeight: '900', color: 'var(--text-primary)', lineHeight: 1.2 }}>{kpi.value}</div>
                <div style={{ fontSize: '11.5px', fontWeight: '700', color: kpi.color }}>{kpi.sub}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filters Toolbar */}
      <div
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '18px',
          padding: '14px 18px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          {[
            { id: 'pending_review', ar: `قيد المراجعة (${summary.pendingCount})`, en: `Pending (${summary.pendingCount})` },
            { id: 'approved', ar: 'معتمدة', en: 'Approved' },
            { id: 'rejected', ar: 'مرفوضة', en: 'Rejected' },
            { id: 'all', ar: 'الكل', en: 'All' },
          ].map((st) => {
            const active = statusFilter === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                style={{
                  padding: '7px 14px',
                  borderRadius: '10px',
                  border: active ? '1.5px solid var(--primary)' : '1px solid var(--border-subtle)',
                  backgroundColor: active ? 'var(--primary-surface)' : 'var(--bg-subtle)',
                  color: active ? 'var(--primary)' : 'var(--text-secondary)',
                  fontSize: '12.5px',
                  fontWeight: '800',
                  cursor: 'pointer',
                }}
              >
                {isAr ? st.ar : st.en}
              </button>
            );
          })}

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            style={{
              padding: '7px 12px',
              borderRadius: '10px',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-primary)',
              fontSize: '12.5px',
              fontWeight: '700',
              cursor: 'pointer',
            }}
          >
            <option value="all">{isAr ? 'طلاب ومعلمون' : 'All Roles'}</option>
            <option value="student">{isAr ? 'الطلاب' : 'Students'}</option>
            <option value="teacher">{isAr ? 'المعلمون' : 'Teachers'}</option>
          </select>
        </div>

        <div style={{ position: 'relative', minWidth: '240px', flex: '0 1 300px' }}>
          <Search size={15} style={{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', insetInlineStart: '11px', color: 'var(--text-muted)' }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isAr ? 'بحث بالاسم أو كود العملية أو الفاتورة...' : 'Search name, ref, invoice...'}
            style={{
              width: '100%',
              padding: '8px 12px',
              paddingInlineStart: '34px',
              borderRadius: '10px',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--text-primary)',
              fontSize: '12.5px',
              fontFamily: 'inherit',
              boxSizing: 'border-box',
              outline: 'none',
            }}
          />
        </div>
      </div>

      {/* Items List */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {[1, 2].map((n) => (
            <div key={n} style={{ height: '120px', borderRadius: '18px', backgroundColor: 'var(--bg-subtle)' }} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            border: '1px dashed var(--border-subtle)',
            borderRadius: '20px',
            padding: '44px 20px',
            textAlign: 'center',
            color: 'var(--text-secondary)',
          }}
        >
          <Zap size={38} color="var(--primary)" style={{ opacity: 0.65, marginBottom: '10px' }} />
          <div style={{ fontSize: '15.5px', fontWeight: '900', color: 'var(--text-primary)', marginBottom: '4px' }}>
            {statusFilter === 'pending_review'
              ? isAr ? 'لا توجد طلبات شحن كريدت معلّقة حالياً' : 'No Pending Credit Top-Up Requests'
              : isAr ? 'لا توجد طلبات مطابقة' : 'No Matching Requests'}
          </div>
          <div style={{ fontSize: '12.5px' }}>
            {isAr
              ? 'طلبات شراء باقات الكريدت الإضافية (150 كريدت بـ 69 ج.م أو 600 كريدت بـ 249 ج.م) من الطلاب والمعلمين ستظهر هنا.'
              : 'Extra credit top-up requests (150 cr / 69 EGP & 600 cr / 249 EGP) from students & teachers will appear here.'}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {items.map((req) => {
            const roleMeta = ROLE_META[req.role] || ROLE_META.student;
            const RoleIcon = roleMeta.Icon;
            const isPending = req.status === 'pending_review';
            const isRejected = req.status === 'rejected';
            const isBusy = busyUuid === req.id;
            const isPdf = String(req.receiptMimeType || '').toLowerCase().includes('pdf');

            return (
              <div
                key={req.id}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  border: isPending ? '1.5px solid rgba(245, 158, 11, 0.45)' : '1px solid var(--border-subtle)',
                  borderRadius: '20px',
                  padding: '18px 20px',
                  boxShadow: 'var(--shadow-xs)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                  opacity: isBusy ? 0.6 : 1,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '4px 10px',
                        borderRadius: '999px',
                        backgroundColor: roleMeta.bg,
                        color: roleMeta.color,
                        fontSize: '11.5px',
                        fontWeight: '800',
                      }}
                    >
                      <RoleIcon size={13} />
                      <span>{isAr ? roleMeta.ar : roleMeta.en}</span>
                    </span>
                    <div>
                      <div style={{ fontSize: '15px', fontWeight: '900', color: 'var(--text-primary)' }}>{req.userName}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                        {req.userEmail} {req.userPhone ? `• ${req.userPhone}` : ''}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        padding: '5px 12px',
                        borderRadius: '10px',
                        backgroundColor: 'var(--primary-surface)',
                        color: 'var(--primary)',
                        fontSize: '13px',
                        fontWeight: '900',
                      }}
                    >
                      ⚡ +{req.creditsAmount} {isAr ? 'كريدت' : 'cr'} • {Number(req.amountEgp).toLocaleString()} {cur}
                    </span>
                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: '999px',
                        fontSize: '11.5px',
                        fontWeight: '800',
                        backgroundColor: isPending
                          ? 'rgba(245, 158, 11, 0.14)'
                          : isRejected
                            ? 'rgba(220, 38, 38, 0.12)'
                            : 'rgba(5, 150, 105, 0.12)',
                        color: isPending ? '#B45309' : isRejected ? '#DC2626' : '#059669',
                      }}
                    >
                      {isPending
                        ? isAr ? 'قيد المراجعة' : 'Pending'
                        : isRejected
                          ? isAr ? 'مرفوض' : 'Rejected'
                          : isAr ? 'معتمد' : 'Approved'}
                    </span>
                  </div>
                </div>

                {/* Details Row */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', fontSize: '12.5px', color: 'var(--text-secondary)' }}>
                  <span><strong>{isAr ? 'الحزمة:' : 'Pack:'}</strong> {isAr ? req.packNameAr : req.packNameEn}</span>
                  <span><strong>{isAr ? 'طريقة الدفع:' : 'Method:'}</strong> {req.paymentMethodLabelAr || req.paymentMethod}</span>
                  {req.transactionReference && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <strong>{isAr ? 'كود العملية:' : 'Ref:'}</strong>
                      <code style={{ backgroundColor: 'var(--bg-subtle)', padding: '2px 6px', borderRadius: '6px' }}>{req.transactionReference}</code>
                      <button
                        type="button"
                        onClick={() => handleCopy(req.transactionReference, req.id)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary)', padding: 0 }}
                        title={isAr ? 'نسخ' : 'Copy'}
                      >
                        {copiedId === req.id ? <CheckCircle2 size={13} /> : <Copy size={13} />}
                      </button>
                    </span>
                  )}
                  {req.submittedDate && <span><strong>{isAr ? 'التاريخ:' : 'Date:'}</strong> {req.submittedDate}</span>}
                </div>

                {isRejected && req.rejectionReason && (
                  <div style={{ fontSize: '12px', color: '#B91C1C', backgroundColor: 'rgba(220, 38, 38, 0.06)', padding: '8px 12px', borderRadius: '10px' }}>
                    <strong>{isAr ? 'سبب الرفض:' : 'Reason:'}</strong> {req.rejectionReason}
                  </div>
                )}

                {/* Actions Row */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', paddingTop: '6px', borderTop: '1px solid var(--border-subtle)' }}>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {req.hasReceipt && req.receiptUrl && (
                      <button
                        type="button"
                        onClick={() => setPreviewReq(req)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '7px 13px',
                          borderRadius: '10px',
                          border: '1px solid var(--border-subtle)',
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-primary)',
                          fontSize: '12px',
                          fontWeight: '800',
                          cursor: 'pointer',
                        }}
                      >
                        {isPdf ? <FileText size={14} /> : <Eye size={14} />}
                        <span>{isAr ? 'معاينة الإيصال' : 'View Receipt'}</span>
                      </button>
                    )}
                  </div>

                  {isPending && (
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setRejectTarget(req);
                          setRejectReason('');
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '8px 14px',
                          borderRadius: '10px',
                          border: '1px solid rgba(220, 38, 38, 0.35)',
                          backgroundColor: 'rgba(220, 38, 38, 0.08)',
                          color: '#DC2626',
                          fontSize: '12.5px',
                          fontWeight: '800',
                          cursor: 'pointer',
                        }}
                      >
                        <XCircle size={15} />
                        <span>{isAr ? 'رفض' : 'Reject'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleApprove(req)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '8px 16px',
                          borderRadius: '10px',
                          border: 'none',
                          backgroundColor: '#059669',
                          color: '#FFFFFF',
                          fontSize: '12.5px',
                          fontWeight: '900',
                          cursor: 'pointer',
                        }}
                      >
                        {isBusy ? <Loader2 size={15} className="spin" /> : <CheckCircle2 size={15} />}
                        <span>{isAr ? `اعتماد وشحن +${req.creditsAmount} كريدت` : `Approve +${req.creditsAmount} cr`}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Receipt Preview Modal */}
      {previewReq && (
        <div
          onClick={() => setPreviewReq(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(6, 37, 78, 0.78)',
            zIndex: 10002,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderRadius: '20px',
              maxWidth: '640px',
              width: '100%',
              padding: '20px',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <strong style={{ fontSize: '15px' }}>{previewReq.userName} — {previewReq.packNameAr}</strong>
              <div style={{ display: 'flex', gap: '8px' }}>
                <a href={previewReq.receiptUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: '800' }}>
                  <ExternalLink size={14} />
                  <span>{isAr ? 'فتح في تبويب جديد' : 'Open'}</span>
                </a>
                <button type="button" onClick={() => setPreviewReq(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
                  <X size={18} />
                </button>
              </div>
            </div>
            {String(previewReq.receiptMimeType || '').toLowerCase().includes('pdf') ? (
              <div style={{ textAlign: 'center', padding: '32px' }}>
                <FileText size={48} color="var(--primary)" />
                <p>{isAr ? 'ملف PDF — اضغط «فتح في تبويب جديد» للتحميل والمعاينة.' : 'PDF Receipt — click Open to download.'}</p>
              </div>
            ) : (
              <img src={previewReq.receiptUrl} alt="Receipt" style={{ width: '100%', borderRadius: '12px', maxHeight: '70vh', objectFit: 'contain' }} />
            )}
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div
          onClick={() => setRejectTarget(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(6, 37, 78, 0.72)',
            zIndex: 10002,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleConfirmReject}
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderRadius: '20px',
              maxWidth: '480px',
              width: '100%',
              padding: '22px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#DC2626', fontWeight: '900', fontSize: '16px' }}>
              <AlertTriangle size={20} />
              <span>{isAr ? `رفض طلب شحن «${rejectTarget.userName}»` : `Reject "${rejectTarget.userName}"`}</span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {REJECTION_PRESETS_AR.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setRejectReason(preset)}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-subtle)',
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--text-secondary)',
                    fontSize: '11.5px',
                    fontWeight: '700',
                    cursor: 'pointer',
                  }}
                >
                  {preset}
                </button>
              ))}
            </div>

            <textarea
              required
              minLength={3}
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder={isAr ? 'اكتب سبب الرفض بوضوح ليصل للمستخدم...' : 'Enter rejection reason...'}
              style={{
                width: '100%',
                padding: '10px 12px',
                borderRadius: '12px',
                border: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-subtle)',
                color: 'var(--text-primary)',
                fontSize: '13px',
                fontFamily: 'inherit',
                boxSizing: 'border-box',
              }}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button type="button" onClick={() => setRejectTarget(null)} style={{ padding: '8px 14px', borderRadius: '10px', border: '1px solid var(--border-subtle)', background: 'transparent', cursor: 'pointer' }}>
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={rejectReason.trim().length < 3 || busyUuid === rejectTarget.id}
                style={{ padding: '8px 16px', borderRadius: '10px', border: 'none', backgroundColor: '#DC2626', color: '#FFFFFF', fontWeight: '800', cursor: 'pointer' }}
              >
                {isAr ? 'تأكيد الرفض' : 'Confirm Reject'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminCreditPurchasesSection;
