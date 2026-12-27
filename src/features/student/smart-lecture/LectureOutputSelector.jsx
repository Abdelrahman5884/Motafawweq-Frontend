import React from 'react';
import { Brain, BookOpen, Layers, Sparkles, Check } from 'lucide-react';

export const LectureOutputSelector = ({
  selectedOutputs,
  onToggleOutput,
  disabled = false,
  lang = 'ar'
}) => {
  const isRtl = lang === 'ar';

  const outputOptions = [
    { id: 'graph', labelAr: 'خريطة', labelEn: 'Map', icon: Brain },
    { id: 'transcript', labelAr: 'شرح', labelEn: 'Summary', icon: BookOpen },
    { id: 'topics', labelAr: 'محاور', labelEn: 'Topics', icon: Layers },
    { id: 'quiz', labelAr: 'كويز', labelEn: 'Quiz', icon: Sparkles }
  ];

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      flexWrap: 'wrap',
      marginTop: '12px',
    }}>
      <span style={{ fontSize: '12px', fontWeight: '800', color: 'var(--text-secondary)' }}>
        {isRtl ? 'المخرجات:' : 'Outputs:'}
      </span>

      {outputOptions.map((opt) => {
        const isSelected = selectedOutputs.includes(opt.id);
        const Icon = opt.icon;

        return (
          <button
            key={opt.id}
            type="button"
            disabled={disabled}
            onClick={() => {
              if (!disabled) onToggleOutput(opt.id);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '9px',
              backgroundColor: isSelected ? 'var(--primary-surface)' : 'var(--bg-subtle)',
              border: '1px solid',
              borderColor: isSelected ? 'var(--primary)' : 'var(--border-subtle)',
              color: isSelected ? 'var(--primary)' : 'var(--text-secondary)',
              fontSize: '12.5px',
              fontWeight: '800',
              fontFamily: 'var(--font-arabic)',
              cursor: disabled ? 'default' : 'pointer',
              opacity: disabled ? 0.7 : 1,
            }}
          >
            {isSelected ? <Check size={13} strokeWidth={3} /> : <Icon size={13} />}
            <span>{isRtl ? opt.labelAr : opt.labelEn}</span>
          </button>
        );
      })}
    </div>
  );
};
