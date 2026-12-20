import React from 'react';
import { LectureExplanationPanel } from '../../../components/lecture/LectureExplanationPanel';

export const LessonTranscriptTab = ({
  aiExplanation = null,
  seekTo,
  lang,
  lessonTitle = '',
  unitTitle = '',
  branchTitle = '',
  teacherName = '',
  subjectTitle = '',
  deckKey = '',
}) => {
  return (
    <div className="lv-transcript">
      <LectureExplanationPanel
        explanation={aiExplanation}
        lang={lang}
        onJumpToTime={seekTo}
        lessonTitle={lessonTitle}
        unitTitle={unitTitle}
        branchTitle={branchTitle}
        teacherName={teacherName}
        subjectTitle={subjectTitle}
        deckKey={deckKey}
      />
    </div>
  );
};
