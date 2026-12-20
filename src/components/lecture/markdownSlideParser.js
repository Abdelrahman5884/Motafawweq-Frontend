/**
 * Structured Markdown & AI Explanation -> Presentation Slide Deck Engine
 *
 * Parses rich Arabic/English educational Markdown (headings, tables, lists,
 * callouts, inline bold/italic/code) OR structured AI explanation payloads
 * into clean, balanced presentation slides with zero raw syntax leakage.
 */

const TABLE_SEPARATOR_RE = /^\s*\|?(?:\s*:?-{1,}:?\s*\|)+\s*:?-{1,}:?\s*\|?\s*$/;

const CALLOUT_PREFIX_RE =
  /^(?:⚠️|💡|📌|✅|⭐|🔥|🎯|📝|❗)?\s*(?:\*\*)?(?:تنبيه(?:ات)?(?: امتحانية?)?|ملاحظة(?: هامة| مهمة)?|تكة امتحان|تكات الامتحان|قاعدة(?: ذهبية| هامة)?|قانون(?: هام)?|تذكر(?: أن)?|احترس|انتبه|مثال(?: محلول| توضيحي)?|الخلاصة|Exam Tip|Important Note|Remember|Warning|Rule|Formula|Note)(?:\*\*)?\s*[:：\-—]/i;

const EXAM_SLIDE_TITLE_RE =
  /س\s*و\s*ج|أسئلة|تكات|ملاحظات امتحانية|تدريب|امتحان|بم تفسر|ما النتائج|Exam Traps|Common Mistakes|Review/i;

const SUMMARY_SLIDE_TITLE_RE = /الخلاصة|ملخص|مراجعة سريعة|خاتمة|Summary|Takeaway/i;

const TABLE_ROW_RE = /^\s*\|.*\|\s*$/;

export const stripMarkdownDecorators = (str) =>
  String(str || '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#+\s*/, '')
    .trim();

const splitTableCells = (line) => {
  const trimmed = String(line || '').trim();
  const stripped = trimmed.replace(/^\|/, '').replace(/\|$/, '');
  return stripped.split('|').map((cell) => cell.trim());
};

/**
 * Parse inline markdown tokens (`**bold**`, `*italic*`, `~~strike~~`, `` `code` ``, `<br>`)
 * recursively so nested patterns like `` **`used to`** `` or `*Line 1<br>Line 2*` render with zero raw syntax.
 *
 * @param {string} text
 * @returns {Array<{type: 'text'|'bold'|'italic'|'strike'|'code'|'br', value?: string, children?: Array}>}
 */
export function parseInlineTokens(text, depth = 0) {
  const input = String(text || '');
  if (!input) return [];
  if (depth > 3) return [{ type: 'text', value: input }];

  const tokens = [];
  const regex = /(\*\*[^*]+\*\*|~~[^~]+~~|`[^`]+`|\*[^*\n]+\*|<br\s*\/?>)/gi;
  let lastIdx = 0;
  let match;

  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIdx) {
      tokens.push({ type: 'text', value: input.slice(lastIdx, match.index) });
    }
    const raw = match[0];
    if (/^<br\s*\/?>$/i.test(raw)) {
      tokens.push({ type: 'br', value: '' });
    } else if (raw.startsWith('**') && raw.endsWith('**') && raw.length > 4) {
      const inner = raw.slice(2, -2);
      tokens.push({ type: 'bold', value: inner, children: parseInlineTokens(inner, depth + 1) });
    } else if (raw.startsWith('~~') && raw.endsWith('~~') && raw.length > 4) {
      const inner = raw.slice(2, -2);
      tokens.push({ type: 'strike', value: inner, children: parseInlineTokens(inner, depth + 1) });
    } else if (raw.startsWith('`') && raw.endsWith('`') && raw.length > 2) {
      tokens.push({ type: 'code', value: raw.slice(1, -1) });
    } else if (raw.startsWith('*') && raw.endsWith('*') && raw.length > 2) {
      const inner = raw.slice(1, -1);
      tokens.push({ type: 'italic', value: inner, children: parseInlineTokens(inner, depth + 1) });
    } else {
      tokens.push({ type: 'text', value: raw });
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < input.length) {
    tokens.push({ type: 'text', value: input.slice(lastIdx) });
  }

  return tokens;
}

/**
 * Parse a Markdown string into structured render blocks:
 * `subheading`, `table`, `bullets`, `ordered`, `callout`, `paragraph`.
 *
 * @param {string} markdown
 * @returns {Array<object>}
 */
export function parseMarkdownBlocks(markdown) {
  const raw = String(markdown || '').trim();
  if (!raw) return [];

  const lines = raw.split(/\r?\n/);
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();

    if (!line || /^-{3,}$/.test(line) || /^\*{3,}$/.test(line)) {
      i += 1;
      continue;
    }

    // Subheading (### or #### or legacy ◈ prefix)
    if (line.startsWith('### ') || line.startsWith('#### ') || line.startsWith('◈ ')) {
      const clean = line
        .replace(/^#{3,4}\s+/, '')
        .replace(/^◈\s+/, '');
      blocks.push({
        type: 'subheading',
        text: stripMarkdownDecorators(clean),
      });
      i += 1;
      continue;
    }

    // Markdown table: header row + separator row + body rows
    if (
      (TABLE_ROW_RE.test(line) || line.includes(' | ')) &&
      i + 1 < lines.length &&
      TABLE_SEPARATOR_RE.test(lines[i + 1].trim())
    ) {
      const headers = splitTableCells(line);
      const rows = [];
      i += 2;
      while (i < lines.length) {
        const rowLine = lines[i].trim();
        if (!rowLine || (!rowLine.includes('|'))) break;
        if (TABLE_SEPARATOR_RE.test(rowLine)) {
          i += 1;
          continue;
        }
        const cells = splitTableCells(rowLine);
        if (cells.length > 0) {
          rows.push(cells);
        }
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Blockquote (> ...)
    if (line.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      const joined = quoteLines.join('\n').trim();
      if (joined) {
        const cleanQuote = joined.replace(/^(?:⚠️|💡|📌|✅|⭐|🔥|🎯|📝|❗)\s*/u, '');
        blocks.push({
          type: 'callout',
          tone: /احترس|انتبه|تنبيه|خطأ|warning|trap/i.test(cleanQuote) ? 'warning' : 'info',
          text: cleanQuote,
        });
      }
      continue;
    }

    // Unordered bullet list (- , • , * )
    if (/^(?:[-•*])\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^(?:[-•*])\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^(?:[-•*])\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'bullets', items });
      continue;
    }

    // Ordered numbered list (1. , 2) )
    if (/^\d+[.)]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ordered', items });
      continue;
    }

    // Callout paragraph (تنبيه:, ملاحظة:, مثال:, قانون:, etc.)
    if (CALLOUT_PREFIX_RE.test(line)) {
      const cleanCallout = line.replace(/^(?:⚠️|💡|📌|✅|⭐|🔥|🎯|📝|❗)\s*/u, '');
      const tone = /احترس|انتبه|تنبيه|تكة|تكات|خطأ|warning|trap/i.test(cleanCallout)
        ? 'warning'
        : /مثال|example/i.test(cleanCallout)
          ? 'example'
          : 'info';
      blocks.push({ type: 'callout', tone, text: cleanCallout });
      i += 1;
      continue;
    }

    // Regular paragraph — gather consecutive plain lines
    const paraLines = [line];
    i += 1;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (
        !next ||
        /^-{3,}$/.test(next) ||
        next.startsWith('### ') ||
        next.startsWith('#### ') ||
        next.startsWith('◈ ') ||
        next.startsWith('>') ||
        /^(?:[-•*])\s+/.test(next) ||
        /^\d+[.)]\s+/.test(next) ||
        TABLE_ROW_RE.test(next) ||
        CALLOUT_PREFIX_RE.test(next)
      ) {
        break;
      }
      paraLines.push(next);
      i += 1;
    }
    blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
  }

  return blocks;
}

/**
 * Split an overly dense block list into clean, scannable slide chunks so each slide
 * reads like a real presentation frame instead of an endless scroll wall.
 */
function splitBlocksIntoBalancedChunks(blocks, maxWeight = 9) {
  if (!Array.isArray(blocks) || blocks.length === 0) return [];

  const weightOf = (blk) => {
    if (blk.type === 'table') return Math.min(7, 2 + Math.ceil((blk.rows?.length || 1) / 3));
    if (blk.type === 'bullets' || blk.type === 'ordered') {
      return Math.min(6, 1 + Math.ceil((blk.items?.length || 1) / 2.5));
    }
    if (blk.type === 'subheading') return 1;
    if (blk.type === 'callout') return 2;
    return Math.max(1, Math.ceil((blk.text?.length || 0) / 180));
  };

  const totalWeight = blocks.reduce((acc, b) => acc + weightOf(b), 0);
  if (totalWeight <= maxWeight + 2) {
    return [blocks];
  }

  const chunks = [];
  let current = [];
  let currentWeight = 0;

  blocks.forEach((blk) => {
    const w = weightOf(blk);
    const startsSubSection = blk.type === 'subheading' && currentWeight >= 4;
    if (current.length > 0 && (startsSubSection || currentWeight + w > maxWeight)) {
      chunks.push(current);
      current = [];
      currentWeight = 0;
    }

    // If a single long list is oversized on its own, split it gracefully into halves
    if (
      (blk.type === 'bullets' || blk.type === 'ordered') &&
      blk.items.length > 8 &&
      current.length === 0
    ) {
      const mid = Math.ceil(blk.items.length / 2);
      chunks.push([{ ...blk, items: blk.items.slice(0, mid) }]);
      current = [{ ...blk, items: blk.items.slice(mid) }];
      currentWeight = weightOf(current[0]);
      return;
    }

    current.push(blk);
    currentWeight += w;
  });

  if (current.length > 0) {
    chunks.push(current);
  }

  return chunks;
}

/**
 * Convert raw Ministry Markdown directly into an ordered array of presentation slides.
 */
export function buildSlidesFromMarkdown(rawMarkdown, meta = {}) {
  const text = String(rawMarkdown || '').trim();
  if (!text) return [];

  const lines = text.split(/\r?\n/);
  const introLines = [];
  const rawSections = [];
  let current = null;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (trimmed.startsWith('## ')) {
      if (current) rawSections.push(current);
      current = {
        title: stripMarkdownDecorators(trimmed.slice(3)),
        lines: [],
      };
      continue;
    }
    if (trimmed.startsWith('# ') && !meta.lessonTitle) {
      meta = { ...meta, lessonTitle: stripMarkdownDecorators(trimmed.slice(2)) };
      continue;
    }
    if (current) {
      current.lines.push(rawLine);
    } else if (trimmed) {
      introLines.push(rawLine);
    }
  }
  if (current) rawSections.push(current);

  if (rawSections.length === 0) {
    rawSections.push({
      title: meta.lessonTitle || 'شرح الحصة',
      lines: introLines.splice(0),
    });
  }

  const contentSlides = [];
  rawSections.forEach((sec, sIdx) => {
    const blocks = parseMarkdownBlocks(sec.lines.join('\n'));
    if (blocks.length === 0) return;

    const kind = EXAM_SLIDE_TITLE_RE.test(sec.title)
      ? 'exam'
      : SUMMARY_SLIDE_TITLE_RE.test(sec.title)
        ? 'summary'
        : 'concept';

    const chunks = splitBlocksIntoBalancedChunks(blocks);
    chunks.forEach((chunkBlocks, cIdx) => {
      // If chunk begins with a subheading and section was split, surface it as a helpful subtitle
      let subtitle = '';
      let slideBlocks = chunkBlocks;
      if (chunks.length > 1 && chunkBlocks[0]?.type === 'subheading') {
        subtitle = chunkBlocks[0].text;
        slideBlocks = chunkBlocks.slice(1);
      }

      contentSlides.push({
        id: `md-slide-${sIdx + 1}-${cIdx + 1}`,
        kind,
        title: sec.title,
        subtitle:
          subtitle ||
          (chunks.length > 1 ? `${cIdx + 1} / ${chunks.length}` : ''),
        blocks: slideBlocks.length > 0 ? slideBlocks : chunkBlocks,
      });
    });
  });

  const introBlocks = parseMarkdownBlocks(introLines.join('\n'));
  const coverOverview = introBlocks
    .filter((b) => b.type === 'paragraph')
    .map((b) => b.text)
    .join(' ')
    .trim();

  const coverSlide = {
    id: 'slide-cover',
    kind: 'cover',
    title: meta.lessonTitle || rawSections[0]?.title || 'شرح الحصة',
    subtitle: [meta.unitTitle, meta.branchTitle].filter(Boolean).join(' • '),
    teacherName: meta.teacherName || '',
    overview: coverOverview,
    introBlocks: introBlocks.filter((b) => b.type !== 'paragraph'),
    outline: rawSections.map((s, idx) => ({
      title: s.title,
      slideIndex: Math.max(
        1,
        contentSlides.findIndex((sl) => sl.id.startsWith(`md-slide-${idx + 1}-`)) + 1
      ),
    })),
  };

  return [coverSlide, ...contentSlides];
}

/**
 * Convert a `LectureExplanationPanel` `explanation` object (either Ministry or AI Tutor)
 * into a unified Presentation Slide Deck array.
 */
export function buildSlidesFromExplanation(explanation, options = {}) {
  if (!explanation) return [];

  const {
    useArContentField = true,
    isContentAr = true,
    isMix = false,
    lessonTitle = '',
    unitTitle = '',
    branchTitle = '',
    teacherName = '',
  } = options;

  // Prefer the lossless raw Markdown when available (Ministry lessons)
  if (explanation.rawMarkdown && String(explanation.rawMarkdown).trim()) {
    return buildSlidesFromMarkdown(explanation.rawMarkdown, {
      lessonTitle: lessonTitle || explanation.lessonTitleAr || '',
      unitTitle: unitTitle || explanation.unitTitleAr || '',
      branchTitle: branchTitle || explanation.branchAr || '',
      teacherName: teacherName || explanation.teacherNameAr || '',
    });
  }

  const overview = useArContentField
    ? explanation.overviewAr || explanation.overviewEn || ''
    : explanation.overviewEn || explanation.overviewAr || '';
  const sections = Array.isArray(explanation.sections) ? explanation.sections : [];
  const keyTerms = Array.isArray(explanation.keyTerms) ? explanation.keyTerms : [];
  const examTips = useArContentField
    ? Array.isArray(explanation.examTipsAr) && explanation.examTipsAr.length > 0
      ? explanation.examTipsAr
      : Array.isArray(explanation.examTipsEn)
        ? explanation.examTipsEn
        : []
    : Array.isArray(explanation.examTipsEn) && explanation.examTipsEn.length > 0
      ? explanation.examTipsEn
      : Array.isArray(explanation.examTipsAr)
        ? explanation.examTipsAr
        : [];
  const takeaway = useArContentField
    ? explanation.takeawaySummaryAr || explanation.takeawaySummaryEn || ''
    : explanation.takeawaySummaryEn || explanation.takeawaySummaryAr || '';

  const contentSlides = [];

  sections.forEach((sec, idx) => {
    const title = useArContentField
      ? sec.titleAr || sec.titleEn || `المحور ${idx + 1}`
      : sec.titleEn || sec.titleAr || `Section ${idx + 1}`;
    const body = useArContentField
      ? sec.explanationAr || sec.explanationEn || ''
      : sec.explanationEn || sec.explanationAr || '';
    const keyPoints = useArContentField
      ? Array.isArray(sec.keyPointsAr) && sec.keyPointsAr.length > 0
        ? sec.keyPointsAr
        : Array.isArray(sec.keyPointsEn)
          ? sec.keyPointsEn
          : []
      : Array.isArray(sec.keyPointsEn) && sec.keyPointsEn.length > 0
        ? sec.keyPointsEn
        : Array.isArray(sec.keyPointsAr)
          ? sec.keyPointsAr
          : [];
    const example = useArContentField
      ? sec.exampleOrAnalogyAr || sec.exampleOrAnalogyEn || ''
      : sec.exampleOrAnalogyEn || sec.exampleOrAnalogyAr || '';

    const blocks = parseMarkdownBlocks(body);
    if (keyPoints.length > 0) {
      blocks.push({ type: 'bullets', items: keyPoints });
    }
    if (example) {
      blocks.push({ type: 'callout', tone: 'example', text: example });
    }

    const chunks = splitBlocksIntoBalancedChunks(blocks);
    chunks.forEach((chunkBlocks, cIdx) => {
      contentSlides.push({
        id: sec.id ? `${sec.id}-${cIdx + 1}` : `ai-slide-${idx + 1}-${cIdx + 1}`,
        kind: EXAM_SLIDE_TITLE_RE.test(title) ? 'exam' : 'concept',
        title,
        subtitle: chunks.length > 1 ? `${cIdx + 1} / ${chunks.length}` : '',
        timestamp: sec.timestamp || null,
        startSeconds: Number(sec.startSeconds || 0),
        blocks: chunkBlocks,
      });
    });
  });

  if (keyTerms.length > 0) {
    contentSlides.push({
      id: 'slide-glossary',
      kind: 'glossary',
      title: isContentAr ? 'أهم المصطلحات والقوانين' : 'Key Terms & Laws',
      subtitle: '',
      terms: keyTerms.map((t) => {
        const showEnBadge =
          isMix &&
          t.termEn &&
          t.termEn.toLowerCase() !== String(t.termAr || '').toLowerCase();
        return {
          term: useArContentField ? t.termAr || t.termEn : t.termEn || t.termAr,
          altTerm: showEnBadge ? t.termEn : '',
          meaning: useArContentField ? t.meaningAr || t.meaningEn : t.meaningEn || t.meaningAr,
        };
      }),
    });
  }

  if (examTips.length > 0 || takeaway) {
    contentSlides.push({
      id: 'slide-exam-summary',
      kind: 'exam',
      title: isContentAr ? 'نقاط الامتحان والخلاصة' : 'Exam Tips & Takeaway',
      subtitle: '',
      examTips,
      takeaway,
      blocks: [],
    });
  }

  if (contentSlides.length === 0 && !overview) return [];

  const outline = [];
  const seenTitles = new Set();
  contentSlides.forEach((sl, idx) => {
    if (seenTitles.has(sl.title)) return;
    seenTitles.add(sl.title);
    outline.push({ title: sl.title, slideIndex: idx + 1 });
  });

  const coverSlide = {
    id: 'slide-cover',
    kind: 'cover',
    title:
      lessonTitle ||
      (isContentAr ? 'عرض شرائح شرح الحصة' : 'Lesson Presentation Deck'),
    subtitle: [unitTitle, branchTitle].filter(Boolean).join(' • '),
    teacherName,
    overview,
    introBlocks: [],
    outline,
  };

  return [coverSlide, ...contentSlides];
}
