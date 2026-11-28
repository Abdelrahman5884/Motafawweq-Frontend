import React from 'react';
import { LectureExplanationPanel } from '../../../components/lecture/LectureExplanationPanel';

export const LectureTranscriptTab = ({
  totalTranscriptCount = 0,
  aiExplanation = null,
  onGenerateExplanation = null,
  isGeneratingExplanation = false,
  lang = 'ar',
  onJumpToTime,
}) => {
  return (
    <div style={{ padding: '20px 24px' }}>
      <LectureExplanationPanel
        explanation={aiExplanation}
        lang={lang}
        onJumpToTime={onJumpToTime}
        onGenerateExplanation={onGenerateExplanation}
        isGenerating={isGeneratingExplanation}
        canGenerate={totalTranscriptCount > 0}
      />
    </div>
  );
};
