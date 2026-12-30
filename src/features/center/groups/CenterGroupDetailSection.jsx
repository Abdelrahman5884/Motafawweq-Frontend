import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Copy,
  CreditCard,
  FileText,
  History,
  Keyboard,
  LayoutGrid,
  List,
  Pencil,
  Phone,
  Play,
  Plus,
  QrCode,
  RefreshCw,
  RotateCcw,
  Scan,
  Search,
  Square,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { Avatar } from '../../../components/common/Avatar';
import { CameraBarcodeScanner } from '../../../components/common/CameraBarcodeScanner';
import { CenterSubscriptionGate } from '../../../components/center/CenterSubscriptionGate';
import { SBadge, SButton, SCard } from '../../../components/student/ui';
import {
  formatDurationLabel,
  formatExactDateTime,
  formatExactTime,
  formatSessionDateNumeric,
  formatSessionDateShort,
  formatTimeTo12h,
  playScannerBeep,
} from './centerGroupsUtils';
import { CenterGroupExamResultsSection } from './CenterGroupExamResultsSection';

export const CenterGroupDetailSection = ({
  activeGroup,
  groups = [],
  rooms = [],
  activeGroupStudents = [],
  pendingStudentsList = [],
  activeSession = null,
  sessionsList = [],
  sessionStats = null,
  onSelectSessionDate,
  loadingRoster = false,
  isMobile = false,
  onBackToGroups,
  onSelectGroup,
  onEditCohort,
  onDeleteCohort,
  onRegenerateJoinCode,
  onOpenAddStudent,
  onOpenStudentCard,
  onToggleAttendance,
  onScanCode,
  onAcceptPending,
  onRejectPending,
  onRemoveStudent,
  onUpdateSessionPayment,
  onStartSession,
  onEndSession,
  showToast,
  lang = 'ar',
  isRtl = true,
}) => {
  const navigate = useNavigate();
  const isAr = lang === 'ar';

  const [activeDetailTab, setActiveDetailTab] = useState('roster'); // 'roster' | 'history' | 'exams'
  const [historyFilter, setHistoryFilter] = useState('recorded'); // 'recorded' | 'all'
  const [studentSearchTerm, setStudentSearchTerm] = useState('');
  const [studentStatusFilter, setStudentStatusFilter] = useState('ALL'); // 'ALL' | 'present' | 'absent' | 'unpaid'
  const [studentsViewMode, setStudentsViewMode] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'cards' : 'table'
  );

  const [scannerMode, setScannerMode] = useState('manual'); // 'manual' | 'camera'
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [scanCodeInput, setScanCodeInput] = useState('');
  const [scanFeedback, setScanFeedback] = useState(null);
  const [scanningBusy, setScanningBusy] = useState(false);
  const [copiedCodeId, setCopiedCodeId] = useState(null);
  const [busyStudentId, setBusyStudentId] = useState(null);
  const [sessionActionBusy, setSessionActionBusy] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [confirmRemoveId, setConfirmRemoveId] = useState(null);
  const [regeneratingCode, setRegeneratingCode] = useState(false);
  const [editingFeeStudentId, setEditingFeeStudentId] = useState(null);
  const [editingFeeAmount, setEditingFeeAmount] = useState('');

  const scannerInputRef = useRef(null);
  const fileSnapRef = useRef(null);
  const feedbackTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const isSessionLive = activeSession?.sessionStatus === 'open' && Boolean(activeSession?.startedAt);

  useEffect(() => {
    if (!isSessionLive) return undefined;
    const interval = setInterval(() => {
      setNowTick(Date.now());
    }, 30000);
    return () => clearInterval(interval);
  }, [isSessionLive]);

  const handleStartCurrentSession = async (explicitDate = null) => {
    if (!activeGroup || !onStartSession || sessionActionBusy) return;
    setSessionActionBusy(true);
    try {
      await onStartSession(activeGroup.id, explicitDate || activeSession?.date || null);
      setNowTick(Date.now());
    } finally {
      setSessionActionBusy(false);
    }
  };

  const handleEndCurrentSession = async (explicitDate = null) => {
    if (!activeGroup || !onEndSession || sessionActionBusy) return;
    setSessionActionBusy(true);
    try {
      await onEndSession(activeGroup.id, explicitDate || activeSession?.date || null);
    } finally {
      setSessionActionBusy(false);
    }
  };

  const handleOpenSessionFromHistory = (dateStr) => {
    if (!dateStr) return;
    onSelectSessionDate?.(dateStr);
    setActiveDetailTab('roster');
  };

  const handleCopyCode = (code, id) => {
    if (!code) return;
    navigator.clipboard?.writeText(code);
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 1800);
  };

  const processScannedCode = async (rawText) => {
    if (!activeGroup || !rawText || scanningBusy) return;
    const raw = String(rawText).trim();
    if (!raw) return;

    setScanningBusy(true);
    try {
      const res = await onScanCode(activeGroup.id, raw);
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);

      if (res?.success) {
        playScannerBeep();
        const studentObj = res.student || res.record || { nameAr: 'الطالب' };
        setScanFeedback({
          success: true,
          message:
            res.message ||
            `تم مسح الباركود بنجاح! تم تسجيل حضور «${studentObj.nameAr || 'الطالب'}»`,
        });
        setScanCodeInput('');
        scannerInputRef.current?.focus();
      } else {
        setScanFeedback({
          success: false,
          message:
            res?.message ||
            `تم قراءة الكود [${raw.slice(0, 32)}] ولكن لم يتم العثور على طالب مطابق في هذه المجموعة.`,
        });
      }

      feedbackTimerRef.current = setTimeout(() => {
        setScanFeedback(null);
      }, 4500);
    } finally {
      setScanningBusy(false);
    }
  };

  const handleSnapshotChosen = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !activeGroup) return;

    try {
      const decoder = new Html5Qrcode('center-snap-decoder-box', {
        formatsToSupport: [
          Html5QrcodeSupportedFormats.QR_CODE,
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.UPC_A,
        ],
        verbose: false,
      });
      const decodedText = await decoder.scanFile(file, true);
      if (decodedText) {
        await processScannedCode(decodedText);
      } else {
        showToast?.('لم يتم العثور على باركود واضح في الصورة.', 'warning');
      }
    } catch {
      showToast?.('تعذر قراءة الباركود من هذه الصورة. يرجى توضيح الإضاءة والمحاولة مجدداً.', 'warning');
    } finally {
      if (e.target) e.target.value = '';
    }
  };

  const handleScanSubmit = (e) => {
    e?.preventDefault();
    if (!scanCodeInput.trim()) return;
    processScannedCode(scanCodeInput.trim());
  };

  const handleToggleStudentAttendance = async (stdId) => {
    if (!activeGroup || busyStudentId) return;
    setBusyStudentId(stdId);
    try {
      await onToggleAttendance(activeGroup.id, stdId);
    } finally {
      setBusyStudentId(null);
    }
  };

  const handleTogglePayment = async (std) => {
    if (!activeGroup || !onUpdateSessionPayment || busyStudentId) return;
    const enrollmentId = std.enrollmentId || std.id;
    const currentPayStatus = std.sessionPaymentStatus || 'unpaid';
    const isCurrentlyPaid = currentPayStatus === 'paid';
    const nextStatus = isCurrentlyPaid ? 'unpaid' : 'paid';
    const defaultFee = Number(activeGroup.priceEgp) || 0;

    setBusyStudentId(enrollmentId);
    try {
      await onUpdateSessionPayment(activeGroup.id, enrollmentId, {
        payment_status: nextStatus,
        paid_amount_egp: nextStatus === 'paid' ? defaultFee : 0,
      });
    } finally {
      setBusyStudentId(null);
    }
  };

  const handleStartCustomFeeEdit = (std) => {
    const enrollmentId = std.enrollmentId || std.id;
    const existingAmt = Number(std.sessionPaidAmountEgp ?? 0);
    const defaultFee = Number(activeGroup?.priceEgp ?? 0);
    setEditingFeeStudentId(enrollmentId);
    setEditingFeeAmount(String(existingAmt > 0 ? existingAmt : defaultFee || ''));
  };

  const handleSaveCustomFee = async (e, std) => {
    e?.preventDefault();
    if (!activeGroup || !onUpdateSessionPayment || busyStudentId) return;
    const enrollmentId = std.enrollmentId || std.id;
    const parsedAmount = Math.max(0, Number.parseFloat(editingFeeAmount || '0') || 0);
    setBusyStudentId(enrollmentId);
    try {
      await onUpdateSessionPayment(activeGroup.id, enrollmentId, {
        paid_amount_egp: parsedAmount,
      });
      setEditingFeeStudentId(null);
      setEditingFeeAmount('');
    } finally {
      setBusyStudentId(null);
    }
  };

  const activeGroupRoom = rooms.find(
    (r) =>
      String(r.id) === String(activeGroup.roomId) ||
      r.nameAr === activeGroup.hallName ||
      String(r.id) === String(activeGroup.hallName)
  ) || {
    nameAr: activeGroup.hallName || (isAr ? 'القاعة الرئيسية' : 'Main Hall'),
    capacity: activeGroup.maxStudents || 50,
  };

  const presentCount = activeGroupStudents.filter((s) => s.todayStatus === 'present').length;
  const absentCount = activeGroupStudents.filter((s) => s.todayStatus !== 'present').length;
  const paidCount = activeGroupStudents.filter((s) => s.sessionPaymentStatus === 'paid').length;
  const unpaidCount = activeGroupStudents.filter((s) => s.sessionPaymentStatus !== 'paid').length;
  const collectedAmountEgp =
    sessionStats?.collectedAmountEgp !== undefined && sessionStats?.collectedAmountEgp !== null
      ? Number(sessionStats.collectedAmountEgp)
      : activeGroupStudents.reduce((acc, s) => acc + Number(s.sessionPaidAmountEgp || 0), 0);
  const groupAttendanceRate =
    activeGroupStudents.length > 0
      ? Math.round((presentCount / activeGroupStudents.length) * 100)
      : 0;

  const prevSessionDate = activeSession?.previousSessionDate || sessionStats?.prevSessionDate || null;
  const nextSessionDate = activeSession?.nextSessionDate || null;
  const latestTimelineDate = sessionsList[0]?.date || activeSession?.latestScheduledDate || null;
  const isViewingOlderSession = Boolean(
    activeSession?.date && latestTimelineDate && activeSession.date !== latestTimelineDate
  );
  const todayInTimeline = sessionsList.some((s) => s.isToday);
  const canOpenExtraToday = Boolean(
    activeSession &&
      !activeSession.todayIsScheduled &&
      !todayInTimeline &&
      activeSession.todayDate
  );

  const activeSessionLabel = activeSession
    ? `${isAr ? activeSession.dayAr : activeSession.dayEn} ${formatSessionDateShort(activeSession.date, isAr)}`
    : isAr
      ? 'حصة اليوم'
      : "Today's Session";

  const activeSessionStatus = activeSession?.sessionStatus || 'not_started';
  const liveElapsedMinutes =
    isSessionLive && activeSession?.startedAt
      ? Math.max(0, Math.floor((nowTick - new Date(activeSession.startedAt).getTime()) / 60000))
      : null;

  const recordedSessions = sessionsList.filter((s) => s.hasRecords || Boolean(s.startedAt));
  const displayedHistorySessions =
    historyFilter === 'recorded' && recordedSessions.length > 0 ? recordedSessions : sessionsList;

  const formatRecentHistoryTitle = (std) => {
    const history = Array.isArray(std.recentSessions) ? std.recentSessions : [];
    if (history.length === 0) {
      return isAr ? 'لا توجد حصص سابقة مسجلة' : 'No previous sessions recorded';
    }
    return history
      .map((item) => {
        const statusText =
          item.status === 'present'
            ? isAr ? 'حاضر' : 'Present'
            : item.status === 'late'
              ? isAr ? 'متأخر' : 'Late'
              : item.status === 'absent'
                ? isAr ? 'غائب' : 'Absent'
                : isAr ? 'غير مسجل' : 'Not recorded';
        const feeText =
          item.paymentStatus === 'paid'
            ? isAr ? `مسدد (${Number(item.paidAmountEgp || 0)} ج.م)` : `Paid (${Number(item.paidAmountEgp || 0)} EGP)`
            : item.paymentStatus === 'partial'
              ? isAr ? `جزئي (${Number(item.paidAmountEgp || 0)} ج.م)` : `Partial (${Number(item.paidAmountEgp || 0)} EGP)`
              : item.paymentStatus === 'unpaid'
                ? isAr ? 'لم يسدد' : 'Unpaid'
                : '';
        const dayLabel = isAr ? item.dayAr : item.dayEn;
        return `${dayLabel} ${formatSessionDateNumeric(item.date)}: ${statusText}${feeText ? ` · ${feeText}` : ''}`;
      })
      .join('\n');
  };

  const renderPrevSessionBadge = (std) => {
    const status = std.prevSessionStatus || 'none';
    const payStatus = std.prevSessionPaymentStatus || 'none';
    const historyTitle = formatRecentHistoryTitle(std);

    const statusConfig =
      status === 'present'
        ? {
            label: isAr ? 'حاضر' : 'Present',
            bg: 'rgba(22, 163, 74, 0.12)',
            color: 'var(--success, #16A34A)',
          }
        : status === 'late'
          ? {
              label: isAr ? 'متأخر' : 'Late',
              bg: 'rgba(245, 158, 11, 0.14)',
              color: '#b45309',
            }
          : status === 'absent'
            ? {
                label: isAr ? 'غائب' : 'Absent',
                bg: 'rgba(220, 38, 38, 0.1)',
                color: 'var(--danger, #DC2626)',
              }
            : {
                label: '—',
                bg: 'var(--bg-app)',
                color: 'var(--text-muted)',
              };

    const feeSub =
      payStatus === 'paid'
        ? { label: isAr ? 'مسدد' : 'Paid', color: 'var(--success, #16A34A)' }
        : payStatus === 'partial'
          ? {
              label: isAr
                ? `جزئي ${Number(std.prevSessionPaidAmountEgp || 0)}`
                : `Part ${Number(std.prevSessionPaidAmountEgp || 0)}`,
              color: 'var(--primary)',
            }
          : payStatus === 'unpaid'
            ? { label: isAr ? 'لم يسدد' : 'Unpaid', color: '#b45309' }
            : null;

    return (
      <button
        type="button"
        disabled={!prevSessionDate || !onSelectSessionDate}
        onClick={() => prevSessionDate && onSelectSessionDate?.(prevSessionDate)}
        title={historyTitle}
        style={{
          display: 'inline-flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: '2px',
          background: 'transparent',
          border: 'none',
          padding: 0,
          cursor: prevSessionDate ? 'pointer' : 'default',
          fontFamily: 'inherit',
          textAlign: 'inherit',
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            padding: '3px 8px',
            borderRadius: '999px',
            backgroundColor: statusConfig.bg,
            color: statusConfig.color,
            fontSize: '11px',
            fontWeight: '800',
          }}
        >
          {statusConfig.label}
        </span>
        {feeSub && (
          <span style={{ fontSize: '10px', fontWeight: '700', color: feeSub.color, paddingInlineStart: '4px' }}>
            {feeSub.label}
          </span>
        )}
      </button>
    );
  };

  const renderSessionFeeControl = (std, isBusy) => {
    const stdId = std.enrollmentId || std.id;
    const payStatus = std.sessionPaymentStatus || 'unpaid';
    const paidAmt = Number(std.sessionPaidAmountEgp ?? 0);
    const isPaid = payStatus === 'paid';
    const isPartial = payStatus === 'partial';

    if (editingFeeStudentId === stdId) {
      return (
        <form
          onSubmit={(e) => handleSaveCustomFee(e, std)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
        >
          <input
            type="number"
            min="0"
            step="1"
            autoFocus
            value={editingFeeAmount}
            onChange={(e) => setEditingFeeAmount(e.target.value)}
            aria-label={isAr ? 'مبلغ المصاريف' : 'Fee amount'}
            style={{
              width: '72px',
              height: '28px',
              padding: '0 7px',
              borderRadius: '7px',
              border: '1.5px solid var(--primary)',
              backgroundColor: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              fontSize: '12px',
              fontWeight: '800',
              fontFamily: 'inherit',
            }}
          />
          <button
            type="submit"
            disabled={isBusy}
            title={isAr ? 'حفظ المبلغ' : 'Save amount'}
            style={{
              width: '26px',
              height: '26px',
              borderRadius: '7px',
              border: 'none',
              backgroundColor: 'var(--success, #16A34A)',
              color: '#fff',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <Check size={13} />
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingFeeStudentId(null);
              setEditingFeeAmount('');
            }}
            title={isAr ? 'إلغاء' : 'Cancel'}
            style={{
              width: '26px',
              height: '26px',
              borderRadius: '7px',
              border: '1px solid var(--border-subtle)',
              backgroundColor: 'var(--bg-app)',
              color: 'var(--text-secondary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={13} />
          </button>
        </form>
      );
    }

    const bg = isPaid
      ? 'rgba(16, 185, 129, 0.12)'
      : isPartial
        ? 'rgba(21, 136, 199, 0.12)'
        : 'rgba(245, 158, 11, 0.14)';
    const color = isPaid
      ? 'var(--success, #10B981)'
      : isPartial
        ? 'var(--primary)'
        : '#b45309';
    const borderColor = isPaid
      ? 'rgba(16, 185, 129, 0.3)'
      : isPartial
        ? 'rgba(21, 136, 199, 0.32)'
        : 'rgba(245, 158, 11, 0.35)';

    const label = isPaid
      ? paidAmt > 0
        ? `${isAr ? 'مسدد' : 'Paid'} · ${paidAmt.toLocaleString()}`
        : isAr ? 'مسدد' : 'Paid'
      : isPartial
        ? `${isAr ? 'جزئي' : 'Partial'} · ${paidAmt.toLocaleString()}`
        : isAr ? 'غير مسدد' : 'Unpaid';

    return (
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => handleTogglePayment(std)}
          title={isAr ? 'اضغط لتبديل سداد مصاريف الحصة' : 'Toggle session fee payment'}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '5px 10px',
            borderRadius: '999px',
            backgroundColor: bg,
            color,
            border: `1px solid ${borderColor}`,
            fontSize: '11px',
            fontWeight: '800',
            fontFamily: 'inherit',
            cursor: isBusy ? 'wait' : 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          <CreditCard size={12} />
          <span>{label}</span>
        </button>

        <button
          type="button"
          disabled={isBusy}
          onClick={() => handleStartCustomFeeEdit(std)}
          title={isAr ? 'تحديد مبلغ مخصص للحصة' : 'Set custom session amount'}
          className="cg-icon-btn"
          style={{ width: '24px', height: '24px', borderRadius: '6px' }}
        >
          <Pencil size={11} />
        </button>
      </div>
    );
  };

  const filteredStudents = activeGroupStudents.filter((std) => {
    const q = studentSearchTerm.trim().toLowerCase();
    const matchQuery =
      !q ||
      (std.nameAr || '').toLowerCase().includes(q) ||
      (std.name || '').toLowerCase().includes(q) ||
      (std.phone || '').includes(q) ||
      (std.studentCode || '').toLowerCase().includes(q) ||
      (std.passcode || '').toLowerCase().includes(q) ||
      (std.barcode || '').toLowerCase().includes(q);

    if (studentStatusFilter === 'present') return matchQuery && std.todayStatus === 'present';
    if (studentStatusFilter === 'absent') return matchQuery && std.todayStatus !== 'present';
    if (studentStatusFilter === 'unpaid') return matchQuery && std.sessionPaymentStatus !== 'paid';
    return matchQuery;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* ── 1. Top Navigation & Actions Bar ── */}
      <div className="cg-toolbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <SButton
            variant="ghost"
            size="sm"
            icon={isRtl ? <ArrowRight size={15} /> : <ArrowLeft size={15} />}
            onClick={onBackToGroups}
          >
            {isAr ? 'المجموعات' : 'Groups'}
          </SButton>

          {groups.length > 1 && (
            <select
              aria-label={isAr ? 'الانتقال لمجموعة أخرى' : 'Switch cohort'}
              className="cg-select"
              value={activeGroup.id}
              onChange={(e) => onSelectGroup?.(e.target.value)}
              style={{ maxWidth: '250px' }}
            >
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.nameAr}
                </option>
              ))}
            </select>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <SButton
            variant="ghost"
            size="sm"
            icon={<Pencil size={14} />}
            onClick={(e) => onEditCohort?.(activeGroup, e)}
          >
            {isAr ? 'تعديل' : 'Edit'}
          </SButton>

          <SButton
            variant="ghost"
            size="sm"
            icon={<Trash2 size={14} color="var(--danger, #EF4444)" />}
            onClick={() => onDeleteCohort?.(activeGroup)}
            style={{ color: 'var(--danger, #EF4444)' }}
          >
            {isAr ? 'حذف' : 'Delete'}
          </SButton>

          <SButton
            variant="primary"
            size="sm"
            icon={<UserPlus size={15} />}
            onClick={onOpenAddStudent}
          >
            {isAr ? 'إضافة طالب' : 'Add Student'}
          </SButton>
        </div>
      </div>

      {/* ── 2. Group Overview Card ── */}
      <SCard padding={22}>
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
            marginBottom: '16px',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px', flexWrap: 'wrap' }}>
              {activeGroup.subjectAr && (
                <SBadge variant="primary" size="xs">
                  {activeGroup.subjectAr}
                </SBadge>
              )}

              {activeGroup.gradeAr && (
                <SBadge variant="default" size="xs">
                  {activeGroup.gradeAr}
                </SBadge>
              )}

              <SBadge variant="default" size="xs">
                <Building2 size={11} />
                <span>
                  {activeGroupRoom.nameAr} ({activeGroupRoom.capacity} {isAr ? 'مقعد' : 'seats'})
                </span>
              </SBadge>

              {activeGroup.joinCode && (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(activeGroup.joinCode, 'hero-code')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '11px',
                      padding: '3px 9px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--bg-app)',
                      color: copiedCodeId === 'hero-code' ? 'var(--success, #10B981)' : 'var(--text-secondary)',
                      border: '1px solid var(--border-subtle)',
                      fontFamily: 'monospace',
                      fontWeight: '800',
                      cursor: 'pointer',
                    }}
                  >
                    <span>{activeGroup.joinCode}</span>
                    {copiedCodeId === 'hero-code' ? <Check size={12} /> : <Copy size={12} />}
                  </button>

                  {onRegenerateJoinCode && (
                    <button
                      type="button"
                      disabled={regeneratingCode}
                      onClick={async () => {
                        setRegeneratingCode(true);
                        try {
                          await onRegenerateJoinCode(activeGroup.id);
                        } finally {
                          setRegeneratingCode(false);
                        }
                      }}
                      title={isAr ? 'توليد كود انضمام جديد' : 'Regenerate Join Code'}
                      className="cg-icon-btn"
                      style={{ width: '26px', height: '26px' }}
                    >
                      <RefreshCw size={12} className={regeneratingCode ? 'animate-spin' : ''} />
                    </button>
                  )}
                </div>
              )}
            </div>

            <h1 style={{ fontSize: '20.5px', fontWeight: '900', color: 'var(--text-primary)', margin: '0 0 6px' }}>
              {activeGroup.nameAr}
            </h1>

            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
              <span>
                {isAr ? 'المعلم:' : 'Teacher:'}{' '}
                <strong style={{ color: 'var(--text-primary)' }}>
                  {activeGroup.teacherNameAr || (isAr ? 'غير محدد' : 'Unassigned')}
                </strong>
              </span>
              <span>
                {isAr ? 'الاشتراك:' : 'Fee:'}{' '}
                <strong style={{ color: 'var(--success, #10B981)' }}>
                  {Number(activeGroup.priceEgp ?? 0).toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                </strong>
              </span>
            </div>
          </div>

          {/* Mini Stats Strip */}
          <div style={{ display: 'flex', alignItems: 'stretch', gap: '10px', flexWrap: 'wrap', minWidth: '290px' }}>
            <div
              style={{
                flex: '1 1 100px',
                padding: '11px 14px',
                backgroundColor: 'var(--bg-app)',
                borderRadius: '12px',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)' }}>
                  {isAr ? 'الطلاب' : 'Students'}
                </span>
                <Users size={13} color="var(--primary)" />
              </div>
              <div style={{ fontSize: '19px', fontWeight: '900', color: 'var(--text-primary)' }}>
                {activeGroupStudents.length}{' '}
                <span style={{ fontSize: '11.5px', fontWeight: '700', color: 'var(--text-muted)' }}>
                  / {activeGroup.maxStudents || activeGroupRoom.capacity || 50}
                </span>
              </div>
            </div>

            <div
              style={{
                flex: '1 1 100px',
                padding: '11px 14px',
                backgroundColor: 'var(--bg-app)',
                borderRadius: '12px',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)' }}>
                  {isAr ? 'حاضر' : 'Present'}
                </span>
                <UserCheck size={13} color="var(--success, #10B981)" />
              </div>
              <div style={{ fontSize: '19px', fontWeight: '900', color: 'var(--text-primary)', display: 'flex', alignItems: 'baseline', gap: '5px' }}>
                <span>{presentCount}</span>
                <span style={{ fontSize: '11px', fontWeight: '800', color: 'var(--success, #10B981)' }}>
                  ({groupAttendanceRate}%)
                </span>
              </div>
            </div>

            <div
              style={{
                flex: '1 1 100px',
                padding: '11px 14px',
                backgroundColor: 'var(--bg-app)',
                borderRadius: '12px',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)' }}>
                  {isAr ? 'غائب' : 'Absent'}
                </span>
                <span
                  style={{
                    width: '7px',
                    height: '7px',
                    borderRadius: '50%',
                    backgroundColor: absentCount > 0 ? 'var(--danger, #EF4444)' : 'var(--border-medium)',
                  }}
                />
              </div>
              <div style={{ fontSize: '19px', fontWeight: '900', color: 'var(--text-primary)' }}>
                {absentCount}
              </div>
            </div>

            <div
              style={{
                flex: '1 1 115px',
                padding: '11px 14px',
                backgroundColor: 'var(--bg-app)',
                borderRadius: '12px',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-secondary)' }}>
                  {isAr ? 'مصاريف الحصة' : 'Session Fees'}
                </span>
                <Wallet size={13} color="var(--success, #10B981)" />
              </div>
              <div style={{ fontSize: '17px', fontWeight: '900', color: 'var(--text-primary)', display: 'flex', alignItems: 'baseline', gap: '4px' }}>
                <span>{collectedAmountEgp.toLocaleString()}</span>
                <span style={{ fontSize: '10.5px', fontWeight: '700', color: 'var(--text-muted)' }}>
                  {isAr ? 'ج.م' : 'EGP'} ({paidCount}/{activeGroupStudents.length})
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Weekly Slots */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            flexWrap: 'wrap',
            paddingTop: '14px',
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <span style={{ fontSize: '12px', fontWeight: '800', color: 'var(--text-secondary)' }}>
            {isAr ? 'المواعيد:' : 'Schedule:'}
          </span>
          {(activeGroup.scheduleSlots || activeGroup.slots || []).map((slot, sIdx) => (
            <span
              key={slot.id || sIdx}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '5px 11px',
                backgroundColor: 'var(--primary-surface)',
                color: 'var(--primary)',
                borderRadius: '8px',
                fontSize: '12px',
                fontWeight: '800',
              }}
            >
              <Clock size={12} />
              <span>
                {slot.dayAr || slot.day}: {formatTimeTo12h(slot.startTime, isAr)} -{' '}
                {formatTimeTo12h(slot.endTime, isAr)}
              </span>
              <span style={{ opacity: 0.78, fontSize: '11px' }}>
                ({slot.hall || activeGroupRoom.nameAr})
              </span>
            </span>
          ))}
        </div>
      </SCard>

      {/* ── 2B. Group Workspace Tab Switcher: Roster & Attendance vs Exam Results ── */}
      <div
        role="tablist"
        aria-label={isAr ? 'أقسام المجموعة' : 'Group sections'}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeDetailTab === 'roster'}
          onClick={() => setActiveDetailTab('roster')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            padding: '10px 18px',
            borderRadius: '11px',
            border: `1.5px solid ${activeDetailTab === 'roster' ? 'var(--primary)' : 'var(--border-subtle)'}`,
            backgroundColor: activeDetailTab === 'roster' ? 'var(--primary-surface)' : 'var(--bg-surface)',
            color: activeDetailTab === 'roster' ? 'var(--primary)' : 'var(--text-secondary)',
            fontSize: '13px',
            fontWeight: '800',
            cursor: 'pointer',
          }}
        >
          <Users size={15} />
          <span>{isAr ? `الطلاب (${activeGroupStudents.length})` : `Students (${activeGroupStudents.length})`}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeDetailTab === 'history'}
          onClick={() => setActiveDetailTab('history')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            padding: '10px 18px',
            borderRadius: '11px',
            border: `1.5px solid ${activeDetailTab === 'history' ? 'var(--primary)' : 'var(--border-subtle)'}`,
            backgroundColor: activeDetailTab === 'history' ? 'var(--primary-surface)' : 'var(--bg-surface)',
            color: activeDetailTab === 'history' ? 'var(--primary)' : 'var(--text-secondary)',
            fontSize: '13px',
            fontWeight: '800',
            cursor: 'pointer',
          }}
        >
          <History size={15} />
          <span>
            {isAr
              ? `سجل الحصص (${recordedSessions.length})`
              : `Sessions (${recordedSessions.length})`}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeDetailTab === 'exams'}
          onClick={() => setActiveDetailTab('exams')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            padding: '10px 18px',
            borderRadius: '11px',
            border: `1.5px solid ${activeDetailTab === 'exams' ? 'var(--primary)' : 'var(--border-subtle)'}`,
            backgroundColor: activeDetailTab === 'exams' ? 'var(--primary-surface)' : 'var(--bg-surface)',
            color: activeDetailTab === 'exams' ? 'var(--primary)' : 'var(--text-secondary)',
            fontSize: '13px',
            fontWeight: '800',
            cursor: 'pointer',
          }}
        >
          <ClipboardList size={15} />
          <span>{isAr ? 'الامتحانات' : 'Exams'}</span>
        </button>

        <button
          type="button"
          onClick={() => navigate(`/center/homework?groupId=${encodeURIComponent(activeGroup.id)}`)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            padding: '10px 18px',
            borderRadius: '11px',
            border: '1.5px solid var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-secondary)',
            fontSize: '13px',
            fontWeight: '800',
            cursor: 'pointer',
          }}
        >
          <FileText size={15} />
          <span>{isAr ? 'الواجبات' : 'Homework'}</span>
        </button>
      </div>

      {activeDetailTab === 'exams' ? (
        <CenterGroupExamResultsSection
          groupId={activeGroup.id}
          lang={lang}
          showToast={showToast}
        />
      ) : activeDetailTab === 'history' ? (
        <SCard padding={22}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              marginBottom: '16px',
            }}
          >
            <h3 style={{ fontSize: '16px', fontWeight: '900', color: 'var(--text-primary)', margin: 0 }}>
              {isAr ? 'سجل الحصص السابقة' : 'Previous Sessions Log'}
            </h3>

            <div className="cg-seg-group">
              <button
                type="button"
                className={`cg-seg-btn ${historyFilter === 'recorded' ? 'active' : ''}`}
                onClick={() => setHistoryFilter('recorded')}
              >
                {isAr ? `المسجلة (${recordedSessions.length})` : `Recorded (${recordedSessions.length})`}
              </button>
              <button
                type="button"
                className={`cg-seg-btn ${historyFilter === 'all' ? 'active' : ''}`}
                onClick={() => setHistoryFilter('all')}
              >
                {isAr ? `كل المواعيد (${sessionsList.length})` : `All Dates (${sessionsList.length})`}
              </button>
            </div>
          </div>

          {displayedHistorySessions.length === 0 ? (
            <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13px', fontWeight: '700' }}>
              {isAr ? 'لا توجد حصص مسجلة بعد.' : 'No sessions recorded yet.'}
            </div>
          ) : isMobile ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {displayedHistorySessions.map((sess) => {
                const isSelected = activeSession?.date === sess.date;
                const status = sess.sessionStatus || 'not_started';
                return (
                  <div
                    key={sess.date}
                    style={{
                      padding: '14px',
                      borderRadius: '14px',
                      backgroundColor: isSelected ? 'var(--primary-surface)' : 'var(--bg-app)',
                      border: `1px solid ${isSelected ? 'var(--primary)' : 'var(--border-subtle)'}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <div>
                        <div style={{ fontSize: '14px', fontWeight: '900', color: 'var(--text-primary)' }}>
                          {isAr ? sess.dayAr : sess.dayEn} {formatSessionDateShort(sess.date, isAr)}
                        </div>
                        {sess.startTime && (
                          <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                            {formatTimeTo12h(sess.startTime, isAr)} - {formatTimeTo12h(sess.endTime, isAr)}
                          </div>
                        )}
                      </div>
                      <SBadge
                        variant={status === 'open' ? 'success' : status === 'closed' ? 'primary' : 'default'}
                        size="xs"
                      >
                        {status === 'open'
                          ? isAr ? 'جارية الآن' : 'Live'
                          : status === 'closed'
                            ? isAr ? 'منتهية' : 'Ended'
                            : isAr ? 'لم تبدأ' : 'Not started'}
                      </SBadge>
                    </div>

                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <div>
                        {isAr ? 'البدء:' : 'Started:'}{' '}
                        <strong style={{ color: 'var(--text-primary)' }}>
                          {sess.startedAt ? formatExactDateTime(sess.startedAt, isAr) : '—'}
                        </strong>
                      </div>
                      {sess.endedAt && (
                        <div>
                          {isAr ? 'الانتهاء:' : 'Ended:'}{' '}
                          <strong style={{ color: 'var(--text-primary)' }}>
                            {formatExactTime(sess.endedAt, isAr)}
                            {sess.durationMinutes !== null ? ` (${formatDurationLabel(sess.durationMinutes, isAr)})` : ''}
                          </strong>
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                      <div style={{ fontSize: '12px', fontWeight: '800', display: 'flex', gap: '10px' }}>
                        <span style={{ color: 'var(--success, #16A34A)' }}>
                          {isAr ? `${sess.presentCount} حاضر` : `${sess.presentCount} present`}
                        </span>
                        <span style={{ color: 'var(--danger, #DC2626)' }}>
                          {isAr ? `${sess.absentCount} غائب` : `${sess.absentCount} absent`}
                        </span>
                        <span style={{ color: 'var(--primary)' }}>
                          {Number(sess.collectedAmountEgp || 0).toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                        </span>
                      </div>

                      <SButton
                        variant="primary"
                        size="sm"
                        onClick={() => handleOpenSessionFromHistory(sess.date)}
                      >
                        {isAr ? 'عرض الحصة' : 'View'}
                      </SButton>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ overflowX: 'auto', borderRadius: '12px', border: '1px solid var(--border-subtle)' }}>
              <table className="cg-table" style={{ textAlign: isRtl ? 'right' : 'left' }}>
                <thead>
                  <tr>
                    <th>{isAr ? 'الحصة' : 'Session'}</th>
                    <th>{isAr ? 'وقت البدء' : 'Started At'}</th>
                    <th>{isAr ? 'الانتهاء / المدة' : 'Ended / Duration'}</th>
                    <th>{isAr ? 'الحضور والغياب' : 'Attendance'}</th>
                    <th>{isAr ? 'المصاريف' : 'Fees'}</th>
                    <th>{isAr ? 'الحالة' : 'Status'}</th>
                    <th>{isAr ? 'عرض' : 'Open'}</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedHistorySessions.map((sess) => {
                    const isSelected = activeSession?.date === sess.date;
                    const status = sess.sessionStatus || 'not_started';

                    return (
                      <tr
                        key={sess.date}
                        style={isSelected ? { backgroundColor: 'var(--primary-surface)' } : undefined}
                      >
                        <td>
                          <div style={{ fontWeight: '800', color: 'var(--text-primary)' }}>
                            {isAr ? sess.dayAr : sess.dayEn} {formatSessionDateShort(sess.date, isAr)}
                            {sess.isToday && (
                              <span style={{ marginInlineStart: '6px', fontSize: '11px', color: 'var(--primary)' }}>
                                ({isAr ? 'اليوم' : 'Today'})
                              </span>
                            )}
                          </div>
                          {sess.startTime && (
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                              {formatTimeTo12h(sess.startTime, isAr)} - {formatTimeTo12h(sess.endTime, isAr)}
                              {sess.hall ? ` · ${sess.hall}` : ''}
                            </div>
                          )}
                        </td>

                        <td style={{ fontSize: '12px', fontWeight: '700', color: sess.startedAt ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                          {sess.startedAt ? formatExactDateTime(sess.startedAt, isAr) : '—'}
                        </td>

                        <td style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                          {status === 'open' ? (
                            <span style={{ color: 'var(--success, #16A34A)', fontWeight: '800', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                              <span className="cg-session-live-dot" />
                              {isAr ? 'جارية الآن' : 'In progress'}
                            </span>
                          ) : sess.endedAt ? (
                            <div>
                              <div style={{ fontWeight: '700', color: 'var(--text-primary)' }}>
                                {formatExactTime(sess.endedAt, isAr)}
                              </div>
                              {sess.durationMinutes !== null && (
                                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                                  {formatDurationLabel(sess.durationMinutes, isAr)}
                                </div>
                              )}
                            </div>
                          ) : (
                            '—'
                          )}
                        </td>

                        <td style={{ fontSize: '12px', fontWeight: '800' }}>
                          {sess.hasRecords ? (
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{ color: 'var(--success, #16A34A)' }}>
                                {sess.presentCount} {isAr ? 'حاضر' : 'P'}
                              </span>
                              <span style={{ color: 'var(--danger, #DC2626)' }}>
                                {sess.absentCount} {isAr ? 'غائب' : 'A'}
                              </span>
                            </div>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>—</span>
                          )}
                        </td>

                        <td style={{ fontSize: '12px', fontWeight: '800', color: 'var(--primary)' }}>
                          {sess.hasRecords ? (
                            <>
                              {Number(sess.collectedAmountEgp || 0).toLocaleString()} {isAr ? 'ج.م' : 'EGP'}{' '}
                              <span style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: '700' }}>
                                ({sess.paidCount}/{activeGroupStudents.length || sess.presentCount + sess.absentCount})
                              </span>
                            </>
                          ) : (
                            <span style={{ color: 'var(--text-muted)' }}>—</span>
                          )}
                        </td>

                        <td>
                          <SBadge
                            variant={status === 'open' ? 'success' : status === 'closed' ? 'primary' : 'default'}
                            size="xs"
                          >
                            {status === 'open'
                              ? isAr ? 'جارية' : 'Live'
                              : status === 'closed'
                                ? isAr ? 'منتهية' : 'Ended'
                                : isAr ? 'لم تبدأ' : 'Pending'}
                          </SBadge>
                        </td>

                        <td>
                          <SButton
                            variant={isSelected ? 'primary' : 'ghost'}
                            size="sm"
                            onClick={() => handleOpenSessionFromHistory(sess.date)}
                          >
                            {isAr ? 'عرض الحصة' : 'Open'}
                          </SButton>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </SCard>
      ) : (
        <>
      {/* ── 2C. Scheduled Session Navigator + Start / End Session Controls ── */}
      <div className="cg-session-bar">
        {/* Live Session Lifecycle Row: Start / Running Timestamp / End */}
        <div className={`cg-session-lifecycle-row ${isSessionLive ? 'is-live' : ''}`}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            {activeSessionStatus === 'open' && activeSession?.startedAt ? (
              <>
                <span className="cg-session-live-dot" />
                <div style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-primary)' }}>
                  <span>{isAr ? 'الحصة جارية الآن' : 'Session in progress'}</span>
                  <span style={{ color: 'var(--success, #16A34A)', marginInlineStart: '8px' }}>
                    • {isAr ? 'بدأت:' : 'Started:'} {formatExactDateTime(activeSession.startedAt, isAr)}
                  </span>
                  {liveElapsedMinutes !== null && (
                    <span style={{ color: 'var(--text-secondary)', fontSize: '12px', marginInlineStart: '6px' }}>
                      ({isAr ? `منذ ${formatDurationLabel(liveElapsedMinutes, true)}` : `${formatDurationLabel(liveElapsedMinutes, false)} elapsed`})
                    </span>
                  )}
                </div>
              </>
            ) : activeSessionStatus === 'closed' ? (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '12.5px', fontWeight: '800', color: 'var(--text-primary)' }}>
                <CheckCircle2 size={16} color="var(--primary)" />
                <span>{isAr ? 'انتهت الحصة' : 'Session ended'}</span>
                {activeSession?.startedAt && (
                  <span style={{ color: 'var(--text-secondary)' }}>
                    • {isAr ? 'بدأت:' : 'Started:'} {formatExactDateTime(activeSession.startedAt, isAr)}
                  </span>
                )}
                {activeSession?.endedAt && (
                  <span style={{ color: 'var(--text-secondary)' }}>
                    • {isAr ? 'انتهت:' : 'Ended:'} {formatExactTime(activeSession.endedAt, isAr)}
                  </span>
                )}
                {activeSession?.durationMinutes !== null && activeSession?.durationMinutes !== undefined && (
                  <SBadge variant="default" size="xs">
                    {formatDurationLabel(activeSession.durationMinutes, isAr)}
                  </SBadge>
                )}
              </div>
            ) : (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: '800', color: 'var(--text-secondary)' }}>
                <Clock size={15} color="var(--primary)" />
                <span>
                  {isAr
                    ? `حصة ${activeSessionLabel} لم تبدأ بعد`
                    : `${activeSessionLabel} has not started yet`}
                </span>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {activeSessionStatus === 'open' ? (
              <SButton
                variant="ghost"
                size="sm"
                disabled={sessionActionBusy || loadingRoster}
                icon={<Square size={13} color="var(--danger, #DC2626)" />}
                onClick={() => handleEndCurrentSession()}
                style={{ color: 'var(--danger, #DC2626)', borderColor: 'rgba(220, 38, 38, 0.35)' }}
              >
                {sessionActionBusy
                  ? isAr ? 'جاري...' : 'Ending...'
                  : isAr ? 'إنهاء الحصة' : 'End Session'}
              </SButton>
            ) : activeSessionStatus === 'closed' ? (
              <SButton
                variant="ghost"
                size="sm"
                disabled={sessionActionBusy || loadingRoster}
                icon={<RotateCcw size={13} />}
                onClick={() => handleStartCurrentSession()}
              >
                {isAr ? 'إعادة فتح' : 'Reopen'}
              </SButton>
            ) : (
              <SButton
                variant="primary"
                size="sm"
                disabled={sessionActionBusy || loadingRoster}
                icon={<Play size={13} />}
                onClick={() => handleStartCurrentSession()}
              >
                {sessionActionBusy
                  ? isAr ? 'جاري البدء...' : 'Starting...'
                  : isAr ? 'بدء الحصة' : 'Start Session'}
              </SButton>
            )}

            <SButton
              variant="ghost"
              size="sm"
              icon={<History size={13} />}
              onClick={() => setActiveDetailTab('history')}
            >
              {isAr ? 'سجل الحصص' : 'History'}
            </SButton>
          </div>
        </div>

        <div className="cg-session-bar-top">
          <div className="cg-session-nav">
            <button
              type="button"
              className="cg-session-nav-btn"
              disabled={!prevSessionDate || loadingRoster}
              onClick={() => prevSessionDate && onSelectSessionDate?.(prevSessionDate)}
              title={isAr ? 'الحصة السابقة' : 'Previous session'}
            >
              {isRtl ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
              <span>{isAr ? 'الحصة السابقة' : 'Previous'}</span>
            </button>

            {sessionsList.length > 0 ? (
              <select
                aria-label={isAr ? 'اختيار الحصة' : 'Select session'}
                className="cg-select"
                value={activeSession?.date || sessionsList[0]?.date || ''}
                onChange={(e) => onSelectSessionDate?.(e.target.value)}
                disabled={loadingRoster}
                style={{ minWidth: isMobile ? '190px' : '285px', height: '36px' }}
              >
                {sessionsList.map((sess) => {
                  const dayTitle = isAr ? sess.dayAr : sess.dayEn;
                  const shortDate = formatSessionDateShort(sess.date, isAr);
                  const tag = sess.isToday
                    ? isAr ? ' (اليوم)' : ' (Today)'
                    : !sess.isScheduled
                      ? isAr ? ' (إضافية)' : ' (Extra)'
                      : '';
                  const startedTag = sess.startedAt
                    ? isAr
                      ? ` · بدأت ${formatExactTime(sess.startedAt, true)}`
                      : ` · ${formatExactTime(sess.startedAt, false)}`
                    : '';
                  const summary = sess.hasRecords
                    ? isAr
                      ? ` · ${sess.presentCount} حاضر${sess.collectedAmountEgp > 0 ? ` · ${Number(sess.collectedAmountEgp).toLocaleString()} ج.م` : ''}`
                      : ` · ${sess.presentCount} present`
                    : '';
                  return (
                    <option key={sess.date} value={sess.date}>
                      {`${dayTitle} ${shortDate}${tag}${startedTag}${summary}`}
                    </option>
                  );
                })}
              </select>
            ) : (
              <input
                type="date"
                className="cg-select"
                value={activeSession?.date || ''}
                onChange={(e) => onSelectSessionDate?.(e.target.value)}
                style={{ height: '36px' }}
              />
            )}

            <button
              type="button"
              className="cg-session-nav-btn"
              disabled={!nextSessionDate || loadingRoster}
              onClick={() => nextSessionDate && onSelectSessionDate?.(nextSessionDate)}
              title={isAr ? 'الحصة التالية' : 'Next session'}
            >
              <span>{isAr ? 'الحصة التالية' : 'Next'}</span>
              {isRtl ? <ChevronLeft size={15} /> : <ChevronRight size={15} />}
            </button>

            {activeSession && !activeSession.hasScheduleSlots && (
              <input
                type="date"
                aria-label={isAr ? 'تاريخ الحصة' : 'Session date'}
                className="cg-select"
                value={activeSession.date || ''}
                onChange={(e) => e.target.value && onSelectSessionDate?.(e.target.value)}
                style={{ height: '36px', maxWidth: '150px' }}
              />
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {activeSession && (
              <SBadge
                variant={
                  activeSession.isToday && activeSession.isScheduled
                    ? 'success'
                    : activeSession.isScheduled
                      ? 'warning'
                      : 'default'
                }
                size="xs"
              >
                {activeSession.isInTimeWindow
                  ? isAr ? 'في الموعد الآن' : 'In Session Now'
                  : activeSession.isToday && activeSession.isScheduled
                    ? isAr ? 'حصة اليوم' : "Today's Class"
                    : activeSession.isScheduled
                      ? isAr ? 'حصة سابقة' : 'Past Session'
                      : isAr ? 'حصة إضافية' : 'Extra Session'}
              </SBadge>
            )}

            {isViewingOlderSession && latestTimelineDate && (
              <SButton
                variant="ghost"
                size="sm"
                onClick={() => onSelectSessionDate?.(latestTimelineDate)}
              >
                {sessionsList[0]?.isToday
                  ? isAr ? 'حصة اليوم' : 'Today'
                  : isAr ? 'أحدث حصة' : 'Latest'}
              </SButton>
            )}

            {canOpenExtraToday && (
              <SButton
                variant="ghost"
                size="sm"
                icon={<Plus size={13} />}
                onClick={() => onSelectSessionDate?.(activeSession.todayDate)}
              >
                {isAr ? 'حصة اليوم' : 'Add Today'}
              </SButton>
            )}
          </div>
        </div>

        <div className="cg-session-summary-strip">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontWeight: '700', flexWrap: 'wrap' }}>
            <Calendar size={14} color="var(--primary)" />
            <span style={{ color: 'var(--text-primary)', fontWeight: '800' }}>
              {activeSessionLabel}
            </span>
            {activeSession?.startTime && (
              <span>
                • {formatTimeTo12h(activeSession.startTime, isAr)} - {formatTimeTo12h(activeSession.endTime, isAr)}
              </span>
            )}
            {activeSession?.hall && (
              <span>• {activeSession.hall}</span>
            )}
          </div>

          <div className="cg-session-metric-pills">
            <span className="cg-session-metric-pill" style={{ color: 'var(--success, #16A34A)' }}>
              {isAr ? `حاضر: ${presentCount}` : `Present: ${presentCount}`}
            </span>
            <span className="cg-session-metric-pill" style={{ color: absentCount > 0 ? 'var(--danger, #DC2626)' : 'var(--text-secondary)' }}>
              {isAr ? `غائب: ${absentCount}` : `Absent: ${absentCount}`}
            </span>
            <span className="cg-session-metric-pill" style={{ color: 'var(--primary)' }}>
              {isAr
                ? `المصاريف: ${collectedAmountEgp.toLocaleString()} ج.م (${paidCount}/${activeGroupStudents.length})`
                : `Fees: ${collectedAmountEgp.toLocaleString()} EGP (${paidCount}/${activeGroupStudents.length})`}
            </span>
          </div>
        </div>
      </div>

      {/* ── 3. Pending Join Requests & Sent Invitations ── */}
      {pendingStudentsList.length > 0 && (
        <div
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderRadius: '18px',
            border: '1.5px solid rgba(245, 158, 11, 0.42)',
            padding: '18px 20px',
            boxShadow: 'var(--shadow-xs)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
            <SBadge variant="warning" size="xs">
              {pendingStudentsList.length} {isAr ? 'معلق' : 'Pending'}
            </SBadge>
            <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '900', color: 'var(--text-primary)' }}>
              {isAr ? 'طلبات معلقة' : 'Pending Requests'}
            </h3>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))',
              gap: '10px',
            }}
          >
            {pendingStudentsList.map((pend) => {
              const pendId = pend.enrollmentId || pend.id;
              const isSentInvite =
                pend.joinMethod === 'teacher_invite' || Boolean(pend.isTeacherInvite);

              return (
                <div
                  key={pendId}
                  style={{
                    padding: '12px 14px',
                    borderRadius: '12px',
                    backgroundColor: 'var(--bg-app)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <Avatar
                      src={pend.avatar}
                      name={pend.nameAr || pend.name || 'طالب'}
                      size={38}
                      border="1.5px solid var(--primary)"
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '13.5px', fontWeight: '800', color: 'var(--text-primary)' }}>
                        {pend.nameAr || pend.name || 'طالب'}
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-secondary)' }}>
                        {pend.phone || pend.studentCode || ''}{' '}
                        {pend.parentPhone ? `• ${isAr ? 'ولي الأمر:' : 'Parent:'} ${pend.parentPhone}` : ''}
                      </div>
                      <div
                        style={{
                          fontSize: '10.5px',
                          fontWeight: '800',
                          color: isSentInvite ? '#b45309' : 'var(--primary)',
                          marginTop: '2px',
                        }}
                      >
                        {isSentInvite
                          ? isAr ? 'دعوة مرسلة' : 'Invite sent'
                          : isAr ? 'طلب انضمام' : 'Join request'}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {!isSentInvite && (
                      <SButton
                        variant="primary"
                        size="sm"
                        icon={<Check size={13} />}
                        onClick={() => onAcceptPending?.(activeGroup.id, pendId)}
                      >
                        {isAr ? 'قبول' : 'Accept'}
                      </SButton>
                    )}

                    <SButton
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        onRejectPending?.(activeGroup.id, pendId, '', {
                          isInviteCancel: isSentInvite,
                        })
                      }
                      style={{ color: 'var(--danger, #EF4444)' }}
                    >
                      {isSentInvite
                        ? isAr
                          ? 'إلغاء الدعوة'
                          : 'Cancel'
                        : isAr
                          ? 'رفض'
                          : 'Reject'}
                    </SButton>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── 4. Interactive Barcode Scanner Terminal (Plus & Pro Gated) ── */}
      <CenterSubscriptionGate feature="qr_scanner" inline compact>
        <div className="cg-scanner-box">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '14px',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '11px',
                backgroundColor: 'var(--primary-surface)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--primary)',
                flexShrink: 0,
              }}
            >
              <Scan size={20} />
            </div>
            <h3 style={{ fontSize: '15px', fontWeight: '900', color: 'var(--text-primary)', margin: 0 }}>
              {isAr ? 'تسجيل الحضور بالباركود' : 'Barcode Check-In'}
            </h3>
          </div>

          {activeSession?.date && (
            <SBadge variant={isViewingOlderSession ? 'warning' : 'primary'} size="xs">
              <Calendar size={11} />
              <span>{activeSessionLabel}</span>
            </SBadge>
          )}
        </div>

        <input
          ref={fileSnapRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleSnapshotChosen}
          style={{ display: 'none' }}
        />
        <div id="center-snap-decoder-box" style={{ display: 'none' }} />

        {/* Scanner Mode Toggle */}
        <div
          className="cg-seg-group"
          style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', width: '100%', marginBottom: '14px' }}
        >
          <button
            type="button"
            className={`cg-seg-btn ${scannerMode === 'manual' ? 'primary-active' : ''}`}
            style={{ padding: '9px 14px', fontSize: '12.5px' }}
            onClick={() => {
              setScannerMode('manual');
              setIsCameraActive(false);
              scannerInputRef.current?.focus();
            }}
          >
            <Keyboard size={15} />
            <span>{isAr ? 'كود / USB' : 'Code / USB'}</span>
          </button>

          <button
            type="button"
            className={`cg-seg-btn ${scannerMode === 'camera' ? 'primary-active' : ''}`}
            style={{ padding: '9px 14px', fontSize: '12.5px' }}
            onClick={() => {
              setScannerMode('camera');
              setIsCameraActive(false);
            }}
          >
            <Camera size={15} />
            <span>{isAr ? 'الكاميرا' : 'Camera'}</span>
          </button>
        </div>

        {scannerMode === 'camera' && (
          <div style={{ marginBottom: '14px' }}>
            {isCameraActive ? (
              <CameraBarcodeScanner
                onScanSuccess={processScannedCode}
                isScanningActive={isCameraActive}
                showControls={true}
                onClose={() => setIsCameraActive(false)}
              />
            ) : (
              <div
                style={{
                  padding: '20px 18px',
                  textAlign: 'center',
                  backgroundColor: 'var(--bg-app)',
                  borderRadius: '14px',
                  border: '1.5px dashed var(--border-medium)',
                }}
              >
                <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
                  <SButton
                    variant="primary"
                    size="sm"
                    icon={<Camera size={14} />}
                    onClick={() => setIsCameraActive(true)}
                  >
                    {isAr ? 'تشغيل الكاميرا' : 'Start Camera'}
                  </SButton>

                  <SButton
                    variant="ghost"
                    size="sm"
                    icon={<Scan size={14} />}
                    onClick={() => fileSnapRef.current?.click()}
                  >
                    {isAr ? 'رفع صورة' : 'Upload Image'}
                  </SButton>
                </div>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleScanSubmit} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <div className="cg-scanner-input-wrap">
            <Scan size={17} className="cg-scanner-icon" />
            <input
              ref={scannerInputRef}
              type="text"
              className="cg-scanner-input"
              placeholder={
                isAr ? 'كود الطالب أو الهاتف...' : 'Barcode, code, or phone...'
              }
              value={scanCodeInput}
              onChange={(e) => setScanCodeInput(e.target.value)}
            />
          </div>

          <SButton
            type="submit"
            variant="primary"
            size="md"
            icon={<QrCode size={16} />}
            disabled={scanningBusy || !scanCodeInput.trim()}
          >
            {scanningBusy
              ? isAr
                ? 'جاري...'
                : 'Scanning...'
              : isAr
                ? 'تسجيل'
                : 'Check In'}
          </SButton>
        </form>

        {scanFeedback && (
          <div
            style={{
              marginTop: '12px',
              padding: '11px 14px',
              borderRadius: '12px',
              backgroundColor: scanFeedback.success
                ? 'rgba(22, 163, 74, 0.1)'
                : 'rgba(220, 38, 38, 0.1)',
              border: `1.5px solid ${scanFeedback.success ? 'var(--success, #16A34A)' : 'var(--danger, #DC2626)'}`,
              color: scanFeedback.success ? 'var(--success, #16A34A)' : 'var(--danger, #DC2626)',
              fontSize: '13px',
              fontWeight: '800',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            {scanFeedback.success ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            <span>{scanFeedback.message}</span>
          </div>
        )}

        {/* Quick 1-click check-in chips */}
        {activeGroupStudents.length > 0 && (
          <div
            style={{
              marginTop: '12px',
              paddingTop: '11px',
              borderTop: '1px dashed var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontSize: '11px', fontWeight: '800', color: 'var(--text-secondary)' }}>
              {isAr ? 'تسجيل سريع:' : 'Quick check-in:'}
            </span>
            {activeGroupStudents.slice(0, 6).map((std) => {
              const code = std.barcode || std.passcode || std.studentCode || std.phone;
              if (!code) return null;
              return (
                <button
                  key={std.id}
                  type="button"
                  onClick={() => {
                    setScanCodeInput(code);
                    processScannedCode(code);
                  }}
                  style={{
                    padding: '4px 9px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--bg-app)',
                    border: '1px solid var(--border-subtle)',
                    fontSize: '11px',
                    color: 'var(--primary)',
                    cursor: 'pointer',
                    fontWeight: '800',
                    fontFamily: 'inherit',
                  }}
                >
                  {std.nameAr} ({std.passcode || std.barcode})
                </button>
              );
            })}
          </div>
        )}
      </div>
      </CenterSubscriptionGate>

      {/* ── 5. Enrolled Students Roster Section ── */}
      <SCard padding={22}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          <h3 style={{ fontSize: '16px', fontWeight: '900', color: 'var(--text-primary)', margin: 0 }}>
            {isAr
              ? `الطلاب (${filteredStudents.length})`
              : `Students (${filteredStudents.length})`}
          </h3>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <div className="cg-search-wrap" style={{ flex: '0 1 210px', minWidth: '175px' }}>
              <Search size={14} className="cg-search-icon" />
              <input
                type="text"
                className="cg-search-input"
                style={{ height: '36px' }}
                placeholder={isAr ? 'بحث عن طالب...' : 'Search student...'}
                value={studentSearchTerm}
                onChange={(e) => setStudentSearchTerm(e.target.value)}
              />
            </div>

            <div className="cg-seg-group">
              <button
                type="button"
                className={`cg-seg-btn ${studentStatusFilter === 'ALL' ? 'active' : ''}`}
                onClick={() => setStudentStatusFilter('ALL')}
              >
                {isAr ? `الكل (${activeGroupStudents.length})` : `All (${activeGroupStudents.length})`}
              </button>
              <button
                type="button"
                className={`cg-seg-btn ${studentStatusFilter === 'present' ? 'active' : ''}`}
                onClick={() => setStudentStatusFilter('present')}
                style={studentStatusFilter === 'present' ? { color: 'var(--success, #10B981)' } : undefined}
              >
                {isAr ? `حاضر (${presentCount})` : `Present (${presentCount})`}
              </button>
              <button
                type="button"
                className={`cg-seg-btn ${studentStatusFilter === 'absent' ? 'active' : ''}`}
                onClick={() => setStudentStatusFilter('absent')}
                style={studentStatusFilter === 'absent' ? { color: 'var(--danger, #EF4444)' } : undefined}
              >
                {isAr ? `غائب (${absentCount})` : `Absent (${absentCount})`}
              </button>
              <button
                type="button"
                className={`cg-seg-btn ${studentStatusFilter === 'unpaid' ? 'active' : ''}`}
                onClick={() => setStudentStatusFilter('unpaid')}
                style={studentStatusFilter === 'unpaid' ? { color: '#b45309' } : undefined}
              >
                {isAr ? `غير مسدد (${unpaidCount})` : `Unpaid (${unpaidCount})`}
              </button>
            </div>

            <div className="cg-seg-group">
              <button
                type="button"
                className={`cg-seg-btn ${studentsViewMode === 'table' ? 'active' : ''}`}
                onClick={() => setStudentsViewMode('table')}
                title={isAr ? 'عرض جدول' : 'Table view'}
                style={{ padding: '6px 8px' }}
              >
                <List size={14} />
              </button>
              <button
                type="button"
                className={`cg-seg-btn ${studentsViewMode === 'cards' ? 'active' : ''}`}
                onClick={() => setStudentsViewMode('cards')}
                title={isAr ? 'عرض بطاقات' : 'Cards view'}
                style={{ padding: '6px 8px' }}
              >
                <LayoutGrid size={14} />
              </button>
            </div>
          </div>
        </div>

        {loadingRoster && activeGroupStudents.length === 0 ? (
          <div style={{ padding: '36px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13px' }}>
            {isAr ? 'جاري تحميل سجل طلاب المجموعة...' : 'Loading group roster...'}
          </div>
        ) : activeGroupStudents.length === 0 ? (
          <div
            style={{
              padding: '40px 20px',
              textAlign: 'center',
              backgroundColor: 'var(--bg-app)',
              borderRadius: '14px',
              border: '1.5px dashed var(--border-medium)',
            }}
          >
            <div
              style={{
                width: '50px',
                height: '50px',
                borderRadius: '14px',
                backgroundColor: 'var(--primary-surface)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--primary)',
                margin: '0 auto 12px',
              }}
            >
              <Users size={24} />
            </div>
            <h3 style={{ fontSize: '15.5px', fontWeight: '800', color: 'var(--text-primary)', margin: '0 0 14px' }}>
              {isAr ? 'لا يوجد طلاب بعد' : 'No students yet'}
            </h3>
            <SButton variant="primary" size="sm" icon={<UserPlus size={14} />} onClick={onOpenAddStudent}>
              {isAr ? 'إضافة طالب' : 'Add Student'}
            </SButton>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div style={{ padding: '28px', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '13px', fontWeight: '700' }}>
            {isAr ? 'لا يوجد طلاب يطابقون خيارات البحث الحالية.' : 'No students match the current filter.'}
          </div>
        ) : studentsViewMode === 'table' ? (
          <div
            style={{
              overflowX: 'auto',
              borderRadius: '12px',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <table className="cg-table" style={{ textAlign: isRtl ? 'right' : 'left' }}>
              <thead>
                <tr>
                  <th>{isAr ? 'الطالب' : 'Student'}</th>
                  <th>{isAr ? 'ولي الأمر' : 'Guardian'}</th>
                  <th>
                    {isAr ? 'الحصة السابقة' : 'Last Session'}
                    {prevSessionDate ? ` (${formatSessionDateNumeric(prevSessionDate)})` : ''}
                  </th>
                  <th>{isAr ? 'مصاريف الحصة' : 'Session Fee'}</th>
                  <th>{isAr ? 'الحضور' : 'Attendance'}</th>
                  <th>{isAr ? 'البطاقة' : 'Card'}</th>
                  <th>{isAr ? 'إجراء' : 'Action'}</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((std, idx) => {
                  const stdId = std.enrollmentId || std.id;
                  const isPresent = std.todayStatus === 'present';
                  const isBusy = busyStudentId === stdId;

                  return (
                    <tr key={stdId || idx}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <Avatar
                            src={std.avatar}
                            name={std.nameAr || std.name || 'طالب'}
                            size={36}
                            border={`1.5px solid ${isPresent ? 'var(--success, #10B981)' : 'var(--primary)'}`}
                          />
                          <div>
                            <div style={{ fontSize: '13.5px', fontWeight: '800', color: 'var(--text-primary)' }}>
                              {std.nameAr || std.name}
                            </div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px', display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                              {std.phone && (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontFamily: 'monospace', direction: 'ltr' }}>
                                  <Phone size={10} color="var(--primary)" />
                                  {std.phone}
                                </span>
                              )}
                              {std.passcode && (
                                <span
                                  onClick={() => handleCopyCode(std.passcode, `tbl-code-${stdId}`)}
                                  title={isAr ? 'نسخ كود الطالب' : 'Copy passcode'}
                                  style={{
                                    fontFamily: 'monospace',
                                    fontWeight: '800',
                                    color: 'var(--primary)',
                                    cursor: 'pointer',
                                  }}
                                >
                                  • {std.passcode}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td style={{ fontSize: '12px' }}>
                        <div style={{ color: 'var(--text-primary)', fontWeight: '700' }}>
                          {std.parentNameAr || std.parentName || (isAr ? 'ولي الأمر' : 'Guardian')}
                        </div>
                        <div style={{ color: 'var(--text-secondary)', fontSize: '11px', fontFamily: 'monospace', direction: 'ltr', display: 'inline-block' }}>
                          {std.parentPhone || '-'}
                        </div>
                      </td>

                      <td>{renderPrevSessionBadge(std)}</td>

                      <td>{renderSessionFeeControl(std, isBusy)}</td>

                      <td>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleStudentAttendance(stdId)}
                          style={{
                            padding: '5px 12px',
                            borderRadius: '999px',
                            backgroundColor: isPresent
                              ? 'rgba(22, 163, 74, 0.12)'
                              : 'rgba(220, 38, 38, 0.1)',
                            color: isPresent ? 'var(--success, #16A34A)' : 'var(--danger, #DC2626)',
                            border: `1.5px solid ${isPresent ? 'var(--success, #16A34A)' : 'var(--danger, #DC2626)'}`,
                            fontSize: '11px',
                            fontWeight: '800',
                            fontFamily: 'inherit',
                            cursor: isBusy ? 'wait' : 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          {isPresent ? <Check size={12} /> : <X size={12} />}
                          <span>{isPresent ? (isAr ? 'حاضر' : 'Present') : isAr ? 'غائب' : 'Absent'}</span>
                        </button>
                      </td>

                      <td>
                        <SButton
                          variant="ghost"
                          size="sm"
                          icon={<QrCode size={13} />}
                          onClick={() => onOpenStudentCard?.(std)}
                        >
                          {isAr ? 'البطاقة' : 'Card'}
                        </SButton>
                      </td>

                      <td>
                        {confirmRemoveId === stdId ? (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmRemoveId(null);
                                onRemoveStudent?.(activeGroup.id, stdId);
                              }}
                              style={{
                                padding: '4px 8px',
                                borderRadius: '6px',
                                border: 'none',
                                backgroundColor: 'var(--danger, #EF4444)',
                                color: '#ffffff',
                                fontSize: '10.5px',
                                fontWeight: '800',
                                fontFamily: 'inherit',
                                cursor: 'pointer',
                              }}
                            >
                              {isAr ? 'تأكيد' : 'Yes'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRemoveId(null)}
                              style={{
                                padding: '4px 7px',
                                borderRadius: '6px',
                                border: '1px solid var(--border-subtle)',
                                backgroundColor: 'var(--bg-app)',
                                color: 'var(--text-secondary)',
                                fontSize: '10.5px',
                                fontWeight: '700',
                                fontFamily: 'inherit',
                                cursor: 'pointer',
                              }}
                            >
                              {isAr ? 'إلغاء' : 'No'}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="cg-icon-btn danger"
                            onClick={() => setConfirmRemoveId(stdId)}
                            title={isAr ? 'إلغاء قيد الطالب' : 'Remove student'}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(min(100%, 305px), 1fr))',
              gap: '14px',
            }}
          >
            {filteredStudents.map((std, idx) => {
              const stdId = std.enrollmentId || std.id;
              const isPresent = std.todayStatus === 'present';
              const isBusy = busyStudentId === stdId;

              return (
                <div
                  key={stdId || idx}
                  className={`cg-student-card ${isPresent ? 'is-present' : ''}`}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
                      <Avatar
                        src={std.avatar}
                        name={std.nameAr || std.name || 'طالب'}
                        size={42}
                        border={`2px solid ${isPresent ? 'var(--success, #16A34A)' : 'var(--primary)'}`}
                      />
                      <div>
                        <div style={{ fontSize: '14px', fontWeight: '900', color: 'var(--text-primary)' }}>
                          {std.nameAr || std.name}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <span>{std.gradeAr || activeGroup.gradeAr}</span>
                          {std.phone && (
                            <span style={{ fontFamily: 'monospace', direction: 'ltr' }}>
                              • {std.phone}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {confirmRemoveId === stdId ? (
                      <div style={{ display: 'inline-flex', gap: '4px' }}>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmRemoveId(null);
                            onRemoveStudent?.(activeGroup.id, stdId);
                          }}
                          style={{
                            padding: '4px 8px',
                            borderRadius: '6px',
                            border: 'none',
                            backgroundColor: 'var(--danger, #EF4444)',
                            color: '#ffffff',
                            fontSize: '10.5px',
                            fontWeight: '800',
                            fontFamily: 'inherit',
                            cursor: 'pointer',
                          }}
                        >
                          {isAr ? 'حذف' : 'Remove'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveId(null)}
                          style={{
                            padding: '4px 7px',
                            borderRadius: '6px',
                            border: '1px solid var(--border-subtle)',
                            backgroundColor: 'var(--bg-surface)',
                            color: 'var(--text-secondary)',
                            fontSize: '10.5px',
                            cursor: 'pointer',
                          }}
                        >
                          ×
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="cg-icon-btn danger"
                        onClick={() => setConfirmRemoveId(stdId)}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>

                  {/* Passcode & Barcode */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 11px',
                      backgroundColor: 'var(--bg-surface)',
                      borderRadius: '10px',
                      border: '1px solid var(--border-subtle)',
                      fontSize: '11px',
                    }}
                  >
                    <div>
                      <span style={{ color: 'var(--text-secondary)', fontWeight: '700' }}>
                        {isAr ? 'الكود:' : 'Code:'}{' '}
                      </span>
                      <span
                        onClick={() => handleCopyCode(std.passcode, `card-code-${stdId}`)}
                        style={{ fontFamily: 'monospace', fontWeight: '900', color: 'var(--primary)', cursor: 'pointer' }}
                      >
                        {std.passcode || '--'}
                      </span>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-secondary)', fontWeight: '700' }}>
                        {isAr ? 'الباركود:' : 'Barcode:'}{' '}
                      </span>
                      <span style={{ fontFamily: 'monospace', fontWeight: '800', color: 'var(--text-primary)' }}>
                        {std.barcode || '--'}
                      </span>
                    </div>
                  </div>

                  {/* Previous Session & Per-Session Fee */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      flexWrap: 'wrap',
                      fontSize: '11.5px',
                    }}
                  >
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ color: 'var(--text-secondary)', fontWeight: '700' }}>
                        {isAr ? 'السابقة:' : 'Prev:'}
                      </span>
                      {renderPrevSessionBadge(std)}
                    </div>
                    {renderSessionFeeControl(std, isBusy)}
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleStudentAttendance(stdId)}
                      style={{
                        width: '100%',
                        padding: '9px 14px',
                        borderRadius: '10px',
                        backgroundColor: isPresent ? 'var(--success, #16A34A)' : 'transparent',
                        color: isPresent ? '#ffffff' : 'var(--danger, #DC2626)',
                        border: `1.5px solid ${isPresent ? 'var(--success, #16A34A)' : 'var(--danger, #DC2626)'}`,
                        fontSize: '12px',
                        fontWeight: '800',
                        fontFamily: 'inherit',
                        cursor: isBusy ? 'wait' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      {isPresent ? <CheckCircle2 size={14} /> : <X size={14} />}
                      <span>
                        {isPresent
                          ? isAr ? 'حاضر' : 'Present'
                          : isAr ? 'غائب' : 'Absent'}
                      </span>
                    </button>

                    <SButton
                      variant="ghost"
                      size="sm"
                      fullWidth
                      icon={<QrCode size={14} />}
                      onClick={() => onOpenStudentCard?.(std)}
                    >
                      {isAr ? 'البطاقة' : 'ID Card'}
                    </SButton>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SCard>
        </>
      )}
    </div>
  );
};
