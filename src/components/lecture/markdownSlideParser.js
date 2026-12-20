/**
 * Structured Markdown & AI Explanation -> Presentation Slide Deck Engine
 * with Unicode BiDi Isolation for Arabic + English educational content.
 *
 * Ensures:
 * - Pure/predominantly English lines, list items, and table cells render strictly LTR
 *   so `?`, `.`, `!`, and parentheses never jump to the wrong side.
 * - Inline English phrases, chemical formulas, and code spans inside Arabic sentences
 *   are wrapped in isolated `dir="ltr"` runs (`unicode-bidi: isolate`).
 * - Pure Arabic prose stays crisp RTL with zero mixed-direction punctuation breakage.
 */

const TABLE_SEPARATOR_RE = /^\s*\|?(?:\s*:?-{1,}:?\s*\|)+\s*:?-{1,}:?\s*\|?\s*$/;

const CALLOUT_PREFIX_RE =
  /^(?:⚠️|💡|📌|✅|⭐|🔥|🎯|📝|❗)?\s*(?:\*\*)?(?:تنبيه(?:ات)?(?: امتحانية?)?|ملاحظة(?: هامة| مهمة)?|تكة امتحان|تكات الامتحان|قاعدة(?: ذهبية| هامة)?|قانون(?: هام)?|تذكر(?: أن)?|احترس|انتبه|مثال(?: محلول| توضيحي)?|الخلاصة|Exam Tip|Important Note|Remember|Warning|Rule|Formula|Note)(?:\*\*)?\s*[:：\-—]/i;

const EXAM_SLIDE_TITLE_RE =
  /س\s*و\s*ج|أسئلة|تكات|ملاحظات امتحانية|تدريب|امتحان|بم تفسر|ما النتائج|Exam Traps|Common Mistakes|Review/i;

const SUMMARY_SLIDE_TITLE_RE = /الخلاصة|ملخص|مراجعة سريعة|خاتمة|Summary|Takeaway/i;

const TABLE_ROW_RE = /^\s*\|.*\|\s*$/;

const ARABIC_CHAR_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/g;
const LATIN_CHAR_RE = /[A-Za-z]/g;

/**
 * Strip markdown decorators for clean plain-text analysis/headings.
 */
export const stripMarkdownDecorators = (str) =>
  String(str || '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/^#+\s*/, '')
    .trim();

/**
 * Determine whether a standalone line, paragraph, list item, or table cell
 * should be laid out in LTR (`'ltr'`) or RTL (`'rtl'`).
 *
 * Rules:
 * - Zero Arabic letters & at least 1 Latin letter -> `'ltr'`
 * - Starts with a Latin word (after optional emoji/bullet/number/quote) and has
 *   meaningfully more Latin letters than Arabic (e.g. an English example sentence
 *   with a short Arabic note at the end) -> `'ltr'` ONLY if no Arabic letters;
 *   Wait: when a line has BOTH English sentence + Arabic note, keeping the block
 *   RTL while isolating the entire English clause in `<bdi dir="ltr">` OR keeping
 *   an English-only clause LTR preserves both cleanly. Specifically:
 *   - Pure English (0 Arabic chars, >=1 Latin) -> `'ltr'`
 *   - Predominantly English (starts with Latin after optional symbol/quote, Latin >= 2.2x Arabic,
 *     and NO Arabic before the first sentence end) -> `'ltr'`
 *   - Otherwise -> fallback (`'rtl'` in Arabic mode).
 *
 * @param {string} text
 * @param {'rtl'|'ltr'} fallback
 * @returns {'rtl'|'ltr'}
 */
export function detectTextDirection(text, fallback = 'rtl') {
  const plain = stripMarkdownDecorators(text);
  if (!plain) return fallback;

  const arCount = (plain.match(ARABIC_CHAR_RE) || []).length;
  const enCount = (plain.match(LATIN_CHAR_RE) || []).length;

  if (enCount > 0 && arCount === 0) return 'ltr';
  if (arCount > 0 && enCount === 0) return 'rtl';
  if (enCount === 0 && arCount === 0) return fallback;

  // Mixed Arabic + Latin: check whether the line is an English sentence with only a short
  // parenthetical Arabic gloss at the end (e.g., "He used to live here. (مثبت في الماضي)")
  const leadingStripped = plain.replace(
    /^(?:\s|✅|❌|⚠️|💡|📌|⭐|🔥|🎯|📝|❗|[—–\-•*0-9.)([\]"'«»])+/u,
    ''
  );
  const startsWithLatin = /^[A-Za-z]/.test(leadingStripped);

  if (startsWithLatin && enCount >= arCount * 1.4 && !/^Unit\s+\d+\s*:/i.test(leadingStripped)) {
    return 'ltr';
  }

  return fallback;
}

/**
 * Split a plain text chunk into neutral/Arabic segments and isolated LTR runs
 * (English words/phrases, parenthetical English terms, chemical formulas)
 * OR isolated RTL runs when the outer container is LTR (`baseDir === 'ltr'`).
 *
 * @param {string} text
 * @param {'rtl'|'ltr'} baseDir
 * @returns {Array<{type: 'text'|'ltr'|'rtl', value: string}>}
 */
export function splitBidiTextRuns(text, baseDir = 'rtl') {
  const str = String(text || '');
  if (!str) return [];

  const hasLatin = /[A-Za-z]/.test(str);
  const hasArabic = /[\u0600-\u06FF]/.test(str);

  // Inside an LTR container (e.g. English example with a trailing Arabic gloss),
  // isolate any Arabic runs (including parenthetical Arabic notes) in <bdi dir="rtl">.
  if (baseDir === 'ltr') {
    if (!hasArabic) return [{ type: 'text', value: str }];
    const rtlRunRe =
      /(?:\([^()]*[\u0600-\u06FF][^()]*\)|[\u0600-\u06FF][\u0600-\u06FF0-9\s،؛؟!.:←→\-–—/'"«»]*[\u0600-\u06FF0-9؟!.»'"]|[\u0600-\u06FF])/g;
    const parts = [];
    let lastIdx = 0;
    let match;
    while ((match = rtlRunRe.exec(str)) !== null) {
      let raw = match[0];
      const trail = raw.match(/\s+$/)?.[0] || '';
      if (trail) raw = raw.slice(0, -trail.length);
      if (match.index > lastIdx) {
        parts.push({ type: 'text', value: str.slice(lastIdx, match.index) });
      }
      if (raw) parts.push({ type: 'rtl', value: raw });
      lastIdx = match.index + raw.length;
      rtlRunRe.lastIndex = lastIdx;
    }
    if (lastIdx < str.length) parts.push({ type: 'text', value: str.slice(lastIdx) });
    return parts;
  }

  // Inside an RTL container: isolate Latin/English phrases & formulas in <bdi dir="ltr">.
  if (!hasLatin) {
    return [{ type: 'text', value: str }];
  }

  if (!hasArabic) {
    return [{ type: 'ltr', value: str }];
  }

  const ltrRunRe =
    /(?:\([A-Za-z0-9][^()\u0600-\u06FF]*[A-Za-z0-9!?.'’%₀-₉⁰-⁹]\)|[A-Za-z][A-Za-z0-9₀-₉⁰-⁹'’\-_/.&+=→↔:,;?! ]*[A-Za-z0-9₀-₉⁰-⁹'’!?.)]|[A-Za-z])/g;

  const parts = [];
  let lastIdx = 0;
  let match;

  while ((match = ltrRunRe.exec(str)) !== null) {
    const start = match.index;
    let raw = match[0];

    const trailingSpaces = raw.match(/\s+$/)?.[0] || '';
    if (trailingSpaces) {
      raw = raw.slice(0, -trailingSpaces.length);
    }

    if (raw.endsWith(')') && !raw.includes('(')) {
      raw = raw.slice(0, -1);
    }

    // Keep separating punctuation (: , ;) outside inline LTR run
    if (/[:,;]$/.test(raw)) {
      raw = raw.slice(0, -1);
    }

    // For short 1-2 word inline English terms inside an Arabic sentence (e.g. "متى تتساوى would مع used to?"),
    // keep trailing sentence-ending ? / ! / . in the outer Arabic sentence so it sits on the left end!
    const wordCount = raw.trim().split(/\s+/).length;
    if (wordCount <= 2 && /[?!.]$/.test(raw) && !raw.endsWith('inf.') && !raw.endsWith('p.p.')) {
      raw = raw.slice(0, -1);
    }

    const end = start + raw.length;
    if (start > lastIdx) {
      parts.push({ type: 'text', value: str.slice(lastIdx, start) });
    }
    if (raw) {
      parts.push({ type: 'ltr', value: raw });
    }
    lastIdx = end;
    ltrRunRe.lastIndex = end;
  }

  if (lastIdx < str.length) {
    parts.push({ type: 'text', value: str.slice(lastIdx) });
  }

  return parts;
}

const splitTableCells = (line) => {
  const trimmed = String(line || '').trim();
  const stripped = trimmed.replace(/^\|/, '').replace(/\|$/, '');
  return stripped.split('|').map((cell) => cell.trim());
};

/**
 * Deterministic single-pass inline Markdown parser with full BiDi isolation.
 * Handles `` `code` ``, `<br>`, `~~strike~~`, `**bold**`, and `*italic*`
 * (including nested `**bold**` inside `*italic*` and `***bold-italic** ... *` patterns)
 * with ZERO regex backtracking or broken star splitting.
 *
 * @param {string} text
 * @param {number} depth
 * @param {'rtl'|'ltr'} baseDir
 * @returns {Array<{type: 'text'|'ltr'|'rtl'|'bold'|'italic'|'strike'|'code'|'br', value?: string, dir?: string, children?: Array}>}
 */
export function parseInlineTokens(text, depth = 0, baseDir = 'rtl') {
  const input = String(text || '');
  if (!input) return [];
  if (depth > 3) return splitBidiTextRuns(input, baseDir);

  const tokens = [];
  let plainBuf = '';
  let i = 0;

  const flushPlain = () => {
    if (!plainBuf) return;
    tokens.push(...splitBidiTextRuns(plainBuf, baseDir));
    plainBuf = '';
  };

  // Find a matching closing single `*` (not part of `**`) before newline
  const findSingleItalicClose = (startIdx) => {
    let j = startIdx;
    while (j < input.length && input[j] !== '\n') {
      if (input[j] === '`') {
        const endCode = input.indexOf('`', j + 1);
        if (endCode !== -1) {
          j = endCode + 1;
          continue;
        }
      }
      if (input.startsWith('**', j)) {
        const endBold = input.indexOf('**', j + 2);
        if (endBold !== -1) {
          j = endBold + 2;
          continue;
        }
      }
      if (input[j] === '*' && input[j + 1] !== '*' && input[j - 1] !== '*') {
        return j;
      }
      j += 1;
    }
    return -1;
  };

  while (i < input.length) {
    // 1. <br> / <br/>
    if (input[i] === '<') {
      const brMatch = input.slice(i).match(/^<br\s*\/?>/i);
      if (brMatch) {
        flushPlain();
        tokens.push({ type: 'br', value: '' });
        i += brMatch[0].length;
        continue;
      }
    }

    // 2. Inline code `...`
    if (input[i] === '`') {
      const close = input.indexOf('`', i + 1);
      if (close > i + 1 && !input.slice(i + 1, close).includes('\n')) {
        flushPlain();
        tokens.push({ type: 'code', value: input.slice(i + 1, close) });
        i = close + 1;
        continue;
      }
    }

    // 3. Strikethrough ~~...~~
    if (input.startsWith('~~', i)) {
      const close = input.indexOf('~~', i + 2);
      if (close > i + 2 && !input.slice(i + 2, close).includes('\n')) {
        flushPlain();
        const inner = input.slice(i + 2, close);
        const innerDir = detectTextDirection(inner, baseDir);
        tokens.push({
          type: 'strike',
          value: inner,
          dir: innerDir,
          children: parseInlineTokens(inner, depth + 1, innerDir),
        });
        i = close + 2;
        continue;
      }
    }

    // 4. Italic starting with `***` (i.e. italic wrapping leading `**bold**` like `***Did** you ...?*`)
    if (input.startsWith('***', i)) {
      const italicClose = findSingleItalicClose(i + 1);
      if (italicClose > i + 3) {
        flushPlain();
        const inner = input.slice(i + 1, italicClose);
        const innerDir = detectTextDirection(inner, baseDir);
        tokens.push({
          type: 'italic',
          value: inner,
          dir: innerDir,
          children: parseInlineTokens(inner, depth + 1, innerDir),
        });
        i = italicClose + 1;
        continue;
      }
      const tripleClose = input.indexOf('***', i + 3);
      if (tripleClose > i + 3) {
        flushPlain();
        const inner = input.slice(i + 3, tripleClose);
        const innerDir = detectTextDirection(inner, baseDir);
        tokens.push({
          type: 'italic',
          value: inner,
          dir: innerDir,
          children: [
            {
              type: 'bold',
              value: inner,
              dir: innerDir,
              children: parseInlineTokens(inner, depth + 1, innerDir),
            },
          ],
        });
        i = tripleClose + 3;
        continue;
      }
    }

    // 5. Bold **...**
    if (input.startsWith('**', i)) {
      const close = input.indexOf('**', i + 2);
      if (close > i + 2 && !input.slice(i + 2, close).includes('\n')) {
        flushPlain();
        const inner = input.slice(i + 2, close);
        const innerDir = detectTextDirection(inner, baseDir);
        tokens.push({
          type: 'bold',
          value: inner,
          dir: innerDir,
          children: parseInlineTokens(inner, depth + 1, innerDir),
        });
        i = close + 2;
        continue;
      }
    }

    // 6. Italic *...* (skips nested **bold** cleanly!)
    if (input[i] === '*' && input[i + 1] !== '*' && input[i + 1] !== ' ') {
      const close = findSingleItalicClose(i + 1);
      if (close > i + 1) {
        flushPlain();
        const inner = input.slice(i + 1, close);
        const innerDir = detectTextDirection(inner, baseDir);
        tokens.push({
          type: 'italic',
          value: inner,
          dir: innerDir,
          children: parseInlineTokens(inner, depth + 1, innerDir),
        });
        i = close + 1;
        continue;
      }
    }

    plainBuf += input[i];
    i += 1;
  }

  flushPlain();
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
        if (!rowLine || !rowLine.includes('|')) break;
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

    // Ordered numbered list (1. , 2) ) — preserve original source number so interrupted Q&A lists stay 1, 2, 3, 4!
    if (/^\d+[.)]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        const trimmed = lines[i].trim();
        const numMatch = trimmed.match(/^(\d+)[.)]\s+([\s\S]*)$/);
        if (numMatch) {
          items.push({ num: Number(numMatch[1]), text: numMatch[2] });
        }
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
