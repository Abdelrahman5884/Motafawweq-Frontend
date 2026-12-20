import { formatSeconds } from './lessonUtils';

const stripBoldMarkers = (str) => String(str || '').replace(/\*\*([^*]+)\*\*/g, '$1').trim();

/**
 * Convert a Ministry lesson's structured Markdown explanation (`## `, `### `, `- `, `**bold**`)
 * into the exact `explanation` payload rendered by `LectureExplanationPanel.jsx`.
 */
export function parseMinistryMarkdownToExplanation(
  contentAr,
  lessonTitle = '',
  unitTitle = '',
  branchTitle = '',
  teacherName = ''
) {
  const raw = String(contentAr || '').trim();
  if (!raw) return null;

  const lines = raw.split(/\r?\n/);
  const introLines = [];
  const sections = [];
  const examTipsAr = [];
  let currentSection = null;

  const flushSection = () => {
    if (!currentSection) return;
    const isQaOrTips = /س\s*و\s*ج|أسئلة|تكات|ملاحظات امتحانية/i.test(currentSection.titleAr);
    if (isQaOrTips && currentSection.keyPointsAr.length > 0 && currentSection.bodyLines.length === 0) {
      currentSection.keyPointsAr.forEach((pt) => examTipsAr.push(pt));
    }
    sections.push({
      id: `min-sec-${sections.length + 1}`,
      titleAr: currentSection.titleAr,
      explanationAr: currentSection.bodyLines.join('\n').trim(),
      keyPointsAr: currentSection.keyPointsAr,
    });
    currentSection = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('## ')) {
      flushSection();
      currentSection = {
        titleAr: stripBoldMarkers(line.slice(3)),
        bodyLines: [],
        keyPointsAr: [],
      };
      continue;
    }

    if (line.startsWith('### ')) {
      const subTitle = stripBoldMarkers(line.slice(4));
      if (!currentSection) {
        currentSection = { titleAr: subTitle, bodyLines: [], keyPointsAr: [] };
      } else {
        currentSection.bodyLines.push(`◈ ${subTitle}`);
      }
      continue;
    }

    if (line.startsWith('- ') || line.startsWith('• ')) {
      const point = stripBoldMarkers(line.slice(2));
      if (currentSection) {
        currentSection.keyPointsAr.push(point);
      } else {
        introLines.push(point);
      }
      continue;
    }

    const cleanText = stripBoldMarkers(line);
    if (currentSection) {
      currentSection.bodyLines.push(cleanText);
    } else {
      introLines.push(cleanText);
    }
  }

  flushSection();

  if (sections.length === 0 && introLines.length > 0) {
    sections.push({
      id: 'min-sec-1',
      titleAr: lessonTitle || 'شرح الحصة',
      explanationAr: introLines.join('\n'),
      keyPointsAr: [],
    });
  }

  return {
    languageMode: 'ar',
    rawMarkdown: raw,
    lessonTitleAr: lessonTitle || '',
    unitTitleAr: unitTitle || '',
    branchAr: branchTitle || '',
    teacherNameAr: teacherName || '',
    overviewAr:
      introLines.join(' ').trim() ||
      (unitTitle ? `${unitTitle} — ${lessonTitle}` : lessonTitle),
    sections,
    keyTerms: [],
    examTipsAr: examTipsAr.slice(0, 8),
    takeawaySummaryAr: '',
  };
}

/**
 * Derive chapter roadmap cards from a Ministry lesson's concept map branches so both
 * "خريطة المفاهيم" and "محطات الشرح" views inside LessonConceptMapTab work richly.
 */
export function buildMinistryChaptersFromMindmap(mindmap, durationSec = 900) {
  const branches = Array.isArray(mindmap?.children) ? mindmap.children : [];
  if (branches.length === 0) return [];

  const sliceSec = Math.max(60, Math.floor(durationSec / branches.length));
  return branches.map((b, idx) => {
    const startSec = idx * sliceSec;
    const endSec = idx === branches.length - 1 ? durationSec : (idx + 1) * sliceSec;
    const keyTerms = Array.isArray(b.children)
      ? b.children.map((c) => c.labelAr || c.label).filter(Boolean).slice(0, 5)
      : [];

    return {
      id: b.id || `min-ch-${idx + 1}`,
      order: idx + 1,
      titleAr: b.labelAr || b.label || `المحور ${idx + 1}`,
      titleEn: b.labelEn || b.labelAr || b.label || '',
      startSec,
      endSec,
      startTime: formatSeconds(startSec),
      duration: `${Math.max(1, Math.round((endSec - startSec) / 60))} د`,
      keyTerms,
      descAr: b.summaryAr || '',
    };
  });
}

/**
 * Flatten an official Ministry of Education curriculum into the exact structures
 * consumed by `useLesson.js` and `StudentLessonView.jsx`.
 */
export function flattenMinistryCurriculum(curriculum, completedMap = {}) {
  const units = Array.isArray(curriculum?.units) ? curriculum.units : [];
  const lessonsMap = {};
  const lessonOrder = [];
  const statusMap = {};
  const unitLessonIds = {};

  units.forEach((unit, uIdx) => {
    const unitTitleAr = unit.titleAr || `الوحدة ${uIdx + 1}`;
    const unitTitleEn = unit.titleEn || unitTitleAr;
    const rawLessons =
      Array.isArray(unit.lessons) && unit.lessons.length > 0
        ? unit.lessons
        : Array.isArray(unit.videos)
          ? unit.videos
          : [];
    const idsInUnit = [];

    rawLessons.forEach((les, lIdx) => {
      const lid = String(les.id || `${curriculum.code}-u${uIdx}-l${lIdx}`);
      const durationMin = Math.max(1, Number(les.durationMinutes || 15));
      const durationSec = durationMin * 60;
      const embedUrl =
        les.embedUrl ||
        (les.youtubeId ? `https://www.youtube.com/embed/${les.youtubeId}?rel=0` : '');
      const youtubeUrl =
        les.youtubeUrl ||
        (les.youtubeId ? `https://www.youtube.com/watch?v=${les.youtubeId}` : '');
      const isDone = Boolean(completedMap[lid] || unit.isCompleted);

      idsInUnit.push(lid);
      lessonOrder.push(lid);
      statusMap[lid] = isDone;

      lessonsMap[lid] = {
        id: lid,
        isMinistry: true,
        ministryCode: curriculum.code,
        unitIndex: uIdx,
        unitTitleAr,
        unitTitleEn,
        unitSummaryAr: unit.summaryAr || '',
        branchAr: les.branchAr || '',
        teacherNameAr: les.teacherNameAr || curriculum.sourceAr || 'وزارة التربية والتعليم',
        titleAr: les.titleAr || `الحصة ${lIdx + 1}`,
        titleEn: les.titleEn || les.titleAr || `Lesson ${lIdx + 1}`,
        descAr: les.branchAr ? `${unitTitleAr} • ${les.branchAr}` : unitTitleAr,
        durationSec,
        durationFmt: `${durationMin} دقيقة`,
        time: `${durationMin} دقيقة`,
        videoUrl: youtubeUrl || embedUrl,
        embedUrl,
        youtubeId: les.youtubeId || null,
        thumbnailUrl: les.thumbnailUrl || null,
        isYoutube: Boolean(embedUrl || les.youtubeId),
        mediaMode: 'video',
        hasMedia: Boolean(embedUrl || youtubeUrl),
        completed: isDone,
        contentAr: les.contentAr || les.notesAr || '',
        mindmap: les.mindmap || null,
        chapters: buildMinistryChaptersFromMindmap(les.mindmap, durationSec),
        attachments: Array.isArray(les.attachments) ? les.attachments : [],
        examCode: les.examCode || null,
        examQuestionsCount: Number(les.examQuestionsCount || 0),
        examDurationMinutes: Number(les.examDurationMinutes || 30),
        examAttemptsCount: Number(les.examAttemptsCount || 0),
        examBestPercentage: les.examBestPercentage ?? null,
        examPassed: Boolean(les.examPassed),
        watermark: null,
      };
    });

    unitLessonIds[uIdx] = idsInUnit;
  });

  const termLabelAr =
    curriculum?.term === 'second'
      ? 'الترم الثاني'
      : curriculum?.term === 'first'
        ? 'الترم الأول'
        : '';

  const courseInfo = {
    id: curriculum?.code || '',
    isMinistry: true,
    ministryCode: curriculum?.code || '',
    examCode: curriculum?.examCode || null,
    textbookUrl: curriculum?.textbookUrl || '',
    titleAr: curriculum?.titleAr || '',
    titleEn: curriculum?.titleEn || curriculum?.titleAr || '',
    subjectAr: termLabelAr
      ? `${curriculum?.subjectAr || ''} (${termLabelAr})`
      : curriculum?.subjectAr || curriculum?.titleAr || '',
    subjectEn: curriculum?.subjectEn || curriculum?.titleEn || '',
    gradeAr: curriculum?.gradeAr || '',
    teacherAr: curriculum?.sourceAr || 'وزارة التربية والتعليم والتعليم الفني',
    teacherImg: '',
    summaryPdf: '',
  };

  return { courseInfo, lessonsMap, lessonOrder, statusMap, unitLessonIds };
}
