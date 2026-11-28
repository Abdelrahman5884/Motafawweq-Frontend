import React from 'react';
import { LectureExplanationPanel } from '../../../components/lecture/LectureExplanationPanel';

export const LessonTranscriptTab = ({
  aiExplanation = null,
  seekTo,
  lang,
}) => {
  return (
    <div className="lv-transcript">
      <LectureExplanationPanel
        explanation={aiExplanation}
        lang={lang}
        onJumpToTime={seekTo}
      />
    </div>
  );
};
