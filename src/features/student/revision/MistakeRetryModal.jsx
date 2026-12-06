import React, { useEffect } from 'react';
import { CheckCircle2 } from 'lucide-react';

export const MistakeRetryModal = ({
  activeMistakeModal,
  selectedRetryOption,
  setSelectedRetryOption,
  retryResult,
  isRtl,
  lang,
  onClose,
  onResolveMistake
}) => {
  const isAr = lang ? lang === 'ar' : Boolean(isRtl);

  useEffect(() => {
    if (!activeMistakeModal) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeMistakeModal, onClose]);

  if (!activeMistakeModal) return null;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0,0,0,0.7)',
        backdropFilter: 'blur(6px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--bg-surface-elevated)',
          border: '1.5px solid var(--border-medium)',
          borderRadius: '24px',
          maxWidth: '560px',
          width: '100%',
          padding: '28px'
        }}
      >
        <span style={{ fontSize: '11px', fontWeight: '800', color: 'var(--danger)' }}>
          {isAr ? 'إعادة حل السؤال الخاطئ' : 'Retry Missed Question'}
        </span>
        <h3 style={{ fontSize: '17px', fontWeight: '900', color: 'var(--text-primary)', margin: '8px 0 16px 0', lineHeight: 1.5 }}>
          {isAr ? activeMistakeModal.questionAr : (activeMistakeModal.questionEn || activeMistakeModal.questionAr)}
        </h3>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
          {(activeMistakeModal.options || []).map((optText, idx) => {
            const isSelected = selectedRetryOption === idx;
            const isCorrectOpt = retryResult && idx === activeMistakeModal.correctIndex;
            const isWrongSelected = retryResult === 'wrong' && isSelected && idx !== activeMistakeModal.correctIndex;

            return (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedRetryOption(idx)}
                style={{
                  padding: '12px 16px',
                  borderRadius: '12px',
                  backgroundColor: isCorrectOpt
                    ? '#ECFDF5'
                    : isWrongSelected
                    ? '#FEF2F2'
                    : isSelected
                    ? 'var(--primary-surface)'
                    : 'var(--bg-subtle)',
                  border: '1.5px solid',
                  borderColor: isCorrectOpt
                    ? 'var(--success)'
                    : isWrongSelected
                    ? 'var(--danger)'
                    : isSelected
                    ? 'var(--primary)'
                    : 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                  textAlign: isRtl ? 'right' : 'left',
                  fontSize: '13px',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                {optText}
              </button>
            );
          })}
        </div>

        {retryResult === 'correct' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px', borderRadius: '12px', backgroundColor: '#ECFDF5', color: '#065F46', fontSize: '13px', fontWeight: '800', marginBottom: '16px' }}>
            <CheckCircle2 size={16} color="var(--success)" />
            <span>
              {isAr
                ? `إجابة صحيحة! ${activeMistakeModal.explanationAr || 'تم تصحيح الفهم في سجلك التعليمي.'}`
                : `Correct! ${activeMistakeModal.explanationEn || activeMistakeModal.explanationAr || 'Recorded in your learning log.'}`}
            </span>
          </div>
        )}

        {retryResult === 'wrong' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px', borderRadius: '12px', backgroundColor: '#FEF2F2', color: '#991B1B', fontSize: '13px', fontWeight: '800', marginBottom: '16px' }}>
            <span>
              {isAr
                ? 'إجابة غير صحيحة — جرّب اختياراً آخر أو راجع التفسير العلمي.'
                : 'Incorrect — try another option or review the explanation.'}
            </span>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button
            type="button"
            onClick={onClose}
            style={{ padding: '10px 18px', borderRadius: '12px', backgroundColor: 'var(--bg-subtle)', border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)', cursor: 'pointer' }}
          >
            {isAr ? 'إغلاق' : 'Close'}
          </button>
          <button
            type="button"
            onClick={onResolveMistake}
            style={{ padding: '10px 22px', borderRadius: '12px', backgroundColor: 'var(--success)', color: '#FFFFFF', border: 'none', fontWeight: '800', cursor: 'pointer' }}
          >
            {isAr ? 'تأكيد الإجابة' : 'Confirm Answer'}
          </button>
        </div>
      </div>
    </div>
  );
};
