import React, { useState } from 'react';
import { Search, Play, BookOpen, FileText } from 'lucide-react';
import { LectureExplanationPanel } from '../../../components/lecture/LectureExplanationPanel';

export const LectureTranscriptTab = ({
  searchTranscript,
  setSearchTranscript,
  filteredTranscript = [],
  totalTranscriptCount = 0,
  aiExplanation = null,
  onGenerateExplanation = null,
  isGeneratingExplanation = false,
  activeSeconds,
  lang = 'ar',
  onJumpToTime,
}) => {
  const isAr = lang === 'ar';
  const hasExplanation = Boolean(
    aiExplanation &&
      (aiExplanation.overviewAr ||
        aiExplanation.overviewEn ||
        (Array.isArray(aiExplanation.sections) && aiExplanation.sections.length > 0))
  );
  const [viewMode, setViewMode] = useState(hasExplanation ? 'explanation' : 'transcript');
  const transcriptCount = totalTranscriptCount || filteredTranscript.length;

  return (
    <div style={{ padding: '20px 24px' }}>
      {/* Mode Switcher: AI Tutor Explanation vs Proofread Full Transcript */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
          marginBottom: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setViewMode('explanation')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '8px 15px',
              borderRadius: '11px',
              border: '1px solid ' + (viewMode === 'explanation' ? 'var(--primary)' : 'var(--border-subtle)'),
              backgroundColor: viewMode === 'explanation' ? 'var(--primary)' : 'var(--bg-subtle)',
              color: viewMode === 'explanation' ? '#FFFFFF' : 'var(--text-primary)',
              fontSize: '12.5px',
              fontWeight: '800',
              cursor: 'pointer',
              fontFamily: 'var(--font-arabic)',
            }}
          >
            <BookOpen size={14} />
            <span>{isAr ? 'الشرح الذكي للمحاضرة' : 'AI Lecture Explanation'}</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('transcript')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '7px',
              padding: '8px 15px',
              borderRadius: '11px',
              border: '1px solid ' + (viewMode === 'transcript' ? 'var(--primary)' : 'var(--border-subtle)'),
              backgroundColor: viewMode === 'transcript' ? 'var(--primary)' : 'var(--bg-subtle)',
              color: viewMode === 'transcript' ? '#FFFFFF' : 'var(--text-primary)',
              fontSize: '12.5px',
              fontWeight: '800',
              cursor: 'pointer',
              fontFamily: 'var(--font-arabic)',
            }}
          >
            <FileText size={14} />
            <span>
              {isAr
                ? `النص الكامل المفرّغ (${transcriptCount})`
                : `Full Proofread Transcript (${transcriptCount})`}
            </span>
          </button>
        </div>

        <span
          style={{
            fontSize: '11.5px',
            fontWeight: '700',
            color: 'var(--text-secondary)',
            fontFamily: 'var(--font-arabic)',
          }}
        >
          {isAr
            ? 'مدعوم بمحرك NotebookLM الذكي (Google Gemini + Local Fallback)'
            : 'Powered by NotebookLM-Grade AI (Google Gemini + Local Fallback)'}
        </span>
      </div>

      {viewMode === 'explanation' ? (
        <LectureExplanationPanel
          explanation={aiExplanation}
          lang={lang}
          onJumpToTime={onJumpToTime}
          onGenerateExplanation={onGenerateExplanation}
          isGenerating={isGeneratingExplanation}
          canGenerate={transcriptCount > 0}
        />
      ) : (
        <>
          {/* Search Input in Transcript */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '12px',
              padding: '9px 14px',
              marginBottom: '16px',
              boxShadow: 'var(--shadow-xs)',
            }}
          >
            <Search size={16} color="var(--text-muted)" />
            <input
              type="text"
              placeholder={
                isAr
                  ? 'ابحث عن أي كلمة قيلت في المحاضرة (مثل: انشطار الماء، ATP)...'
                  : 'Search words in transcript...'
              }
              value={searchTranscript}
              onChange={(e) => setSearchTranscript(e.target.value)}
              style={{
                border: 'none',
                background: 'transparent',
                outline: 'none',
                color: 'var(--text-primary)',
                fontSize: '13px',
                width: '100%',
                fontFamily: 'var(--font-arabic)',
              }}
            />
          </div>

          {/* Transcript Snippets */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {(!filteredTranscript || filteredTranscript.length === 0) && (
              <div
                style={{
                  padding: '24px 16px',
                  textAlign: 'center',
                  color: 'var(--text-secondary)',
                  fontSize: '13px',
                  fontWeight: '600',
                }}
              >
                {isAr ? 'لا يوجد تفريغ نصي متاح حالياً.' : 'No transcript available yet.'}
              </div>
            )}
            {filteredTranscript.map((t) => {
              const isActive = activeSeconds >= t.startSeconds && activeSeconds < t.startSeconds + 120;
              return (
                <div
                  key={t.id}
                  onClick={() => onJumpToTime(t.startSeconds)}
                  style={{
                    padding: '12px 16px',
                    borderRadius: '12px',
                    backgroundColor: isActive ? 'var(--primary-surface)' : 'var(--bg-surface)',
                    border: '1px solid',
                    borderColor: isActive ? 'var(--primary)' : 'var(--border-subtle)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '12px',
                    transition: 'all 0.15s ease',
                    boxShadow: 'var(--shadow-xs)',
                  }}
                >
                  <button
                    type="button"
                    style={{
                      padding: '4px 8px',
                      borderRadius: '6px',
                      backgroundColor: isActive ? 'var(--primary)' : 'var(--bg-subtle)',
                      color: isActive ? '#FFFFFF' : 'var(--primary)',
                      border: 'none',
                      fontSize: '11px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      flexShrink: 0,
                    }}
                  >
                    <Play size={10} fill="currentColor" />
                    <span>{t.timestamp}</span>
                  </button>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: '12px',
                        fontWeight: '700',
                        color: isActive ? 'var(--primary)' : 'var(--text-secondary)',
                        marginBottom: '2px',
                        fontFamily: 'var(--font-arabic)',
                      }}
                    >
                      {t.speaker}
                    </div>
                    <div
                      dir="auto"
                      style={{
                        fontSize: '13.5px',
                        color: 'var(--text-primary)',
                        lineHeight: 1.7,
                        fontFamily: 'var(--font-arabic)',
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      {t.textAr || t.text}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
