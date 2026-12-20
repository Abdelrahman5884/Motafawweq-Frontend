/**
 * Branded A4 Vector PDF Exporter for Motafawweq Lesson Summaries & Slide Decks.
 *
 * Guarantees:
 * - Zero browser-injected URLs, `about:blank`, or unwanted header/footer chrome (`@page { margin: 0 }`)
 * - Crisp 12mm physical margins on all 4 sides of every A4 page
 * - Official Motafawweq logo preloaded as Base64 Data URL so it always renders sharply
 * - Full Unicode BiDi isolation (`<bdi dir="ltr">` + per-cell/per-line direction detection)
 *   so Arabic and English never tangle and `?`, `.`, `!`, `(...)` always sit on the right side
 * - Clean editorial handout design with zero unnecessary visual clutter
 */

import { parseInlineTokens, detectTextDirection } from './markdownSlideParser.js';

const escapeHtml = (value = '') =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const FALLBACK_LOGO_SVG = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <rect width="120" height="120" rx="24" fill="#FFFFFF"/>
    <polygon points="60,16 104,36 60,56 16,36" fill="#38BDF8"/>
    <polygon points="60,56 104,36 104,41 60,61" fill="#0E6BA8"/>
    <circle cx="60" cy="64" r="7" fill="#0E6BA8"/>
    <path d="M26 96 V58 L54 80 L94 56 V96 H78 V74 L54 90 L38 77 V96 Z" fill="#06254E"/>
  </svg>`
)}`;

let cachedLogoDataUrl = null;

async function resolveBrandLogoDataUrl() {
  if (cachedLogoDataUrl) return cachedLogoDataUrl;

  try {
    const logoPath = `${window.location.origin}/logo.png`;
    const response = await fetch(logoPath, { cache: 'force-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const blob = await response.blob();
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result || ''));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    if (dataUrl.startsWith('data:image/')) {
      cachedLogoDataUrl = dataUrl;
      return dataUrl;
    }
  } catch {
    // Fall back gracefully to crisp embedded brand mark
  }

  return FALLBACK_LOGO_SVG;
}

const renderTokensHtml = (tokens) =>
  tokens
    .map((tok) => {
      if (tok.type === 'br') return '<br />';
      if (tok.type === 'ltr') {
        return `<bdi dir="ltr" class="pdf-bidi-ltr">${escapeHtml(tok.value)}</bdi>`;
      }
      if (tok.type === 'rtl') {
        return `<bdi dir="rtl" class="pdf-bidi-rtl">${escapeHtml(tok.value)}</bdi>`;
      }
      if (tok.type === 'bold') {
        const inner = tok.children ? renderTokensHtml(tok.children) : escapeHtml(tok.value);
        return tok.dir === 'ltr'
          ? `<strong dir="ltr" class="pdf-bold pdf-bidi-ltr">${inner}</strong>`
          : `<strong class="pdf-bold">${inner}</strong>`;
      }
      if (tok.type === 'strike') {
        const inner = tok.children ? renderTokensHtml(tok.children) : escapeHtml(tok.value);
        return tok.dir === 'ltr'
          ? `<del dir="ltr" class="pdf-strike pdf-bidi-ltr">${inner}</del>`
          : `<del class="pdf-strike">${inner}</del>`;
      }
      if (tok.type === 'italic') {
        const inner = tok.children ? renderTokensHtml(tok.children) : escapeHtml(tok.value);
        return tok.dir === 'ltr'
          ? `<em dir="ltr" class="pdf-italic pdf-bidi-ltr">${inner}</em>`
          : `<em class="pdf-italic">${inner}</em>`;
      }
      if (tok.type === 'code') {
        return `<code dir="ltr" class="pdf-code">${escapeHtml(tok.value)}</code>`;
      }
      return escapeHtml(tok.value);
    })
    .join('');

const renderInlineHtml = (text, baseDir = 'rtl') =>
  renderTokensHtml(parseInlineTokens(text, 0, baseDir));

const CHECK_ICON_SVG = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#0E6BA8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`;
const ALERT_ICON_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#B45309" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`;
const BULB_ICON_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#15803D" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>`;
const INFO_ICON_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0E6BA8" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
const AWARD_ICON_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>`;
const BOOKMARK_ICON_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>`;

function renderBlocksHtml(blocks = [], baseDir = 'rtl') {
  if (!Array.isArray(blocks) || blocks.length === 0) return '';

  return blocks
    .map((blk) => {
      if (blk.type === 'subheading') {
        const d = detectTextDirection(blk.text, baseDir);
        return `<h4 class="pdf-subheading${d === 'ltr' ? ' is-ltr' : ''}" dir="${d}">${renderInlineHtml(blk.text, d)}</h4>`;
      }

      if (blk.type === 'table') {
        const thead =
          Array.isArray(blk.headers) && blk.headers.length > 0
            ? `<thead><tr>${blk.headers
                .map((h) => {
                  const d = detectTextDirection(h, baseDir);
                  return `<th dir="${d}" class="${d === 'ltr' ? 'is-ltr-cell' : ''}">${renderInlineHtml(h, d)}</th>`;
                })
                .join('')}</tr></thead>`
            : '';
        const tbody = `<tbody>${(blk.rows || [])
          .map(
            (row) =>
              `<tr>${row
                .map((cell) => {
                  const d = detectTextDirection(cell, baseDir);
                  return `<td dir="${d}" class="${d === 'ltr' ? 'is-ltr-cell' : ''}">${renderInlineHtml(cell, d)}</td>`;
                })
                .join('')}</tr>`
          )
          .join('')}</tbody>`;
        return `<div class="pdf-table-wrap"><table class="pdf-data-table">${thead}${tbody}</table></div>`;
      }

      if (blk.type === 'bullets') {
        return `<ul class="pdf-list">${(blk.items || [])
          .map((item) => {
            const d = detectTextDirection(item, baseDir);
            return `<li class="pdf-list-item"><span class="pdf-bullet-ic">${CHECK_ICON_SVG}</span><span dir="${d}" class="pdf-list-txt${d === 'ltr' ? ' is-ltr' : ''}">${renderInlineHtml(item, d)}</span></li>`;
          })
          .join('')}</ul>`;
      }

      if (blk.type === 'ordered') {
        return `<ol class="pdf-list">${(blk.items || [])
          .map((entry, idx) => {
            const itemText = typeof entry === 'string' ? entry : entry.text;
            const itemNum = typeof entry === 'string' ? idx + 1 : entry.num;
            const d = detectTextDirection(itemText, baseDir);
            return `<li class="pdf-list-item"><span class="pdf-order-num">${itemNum}</span><span dir="${d}" class="pdf-list-txt${d === 'ltr' ? ' is-ltr' : ''}">${renderInlineHtml(itemText, d)}</span></li>`;
          })
          .join('')}</ol>`;
      }

      if (blk.type === 'callout') {
        const tone = blk.tone || 'info';
        const d = detectTextDirection(blk.text, baseDir);
        const icon =
          tone === 'warning'
            ? ALERT_ICON_SVG
            : tone === 'example'
              ? BULB_ICON_SVG
              : INFO_ICON_SVG;
        return `<div class="pdf-callout is-${escapeHtml(tone)}"><span class="pdf-callout-ic">${icon}</span><div dir="${d}" class="pdf-callout-txt${d === 'ltr' ? ' is-ltr' : ''}">${renderInlineHtml(blk.text, d)}</div></div>`;
      }

      const d = detectTextDirection(blk.text, baseDir);
      return `<p dir="${d}" class="pdf-para${d === 'ltr' ? ' is-ltr' : ''}">${renderInlineHtml(blk.text, d)}</p>`;
    })
    .join('');
}

function buildSafePdfFilename(title, isAr) {
  const clean = String(title || (isAr ? 'ملخص_الحصة' : 'Lesson_Summary'))
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 72);
  return isAr ? `ملخص_${clean}_متفوق` : `${clean}_Motafawweq_Summary`;
}

/**
 * Build the complete standalone A4 HTML string for a Lesson Summary PDF.
 */
export function buildLessonSummaryPdfHtml({
  slides = [],
  lang = 'ar',
  contentDir = 'rtl',
  logoDataUrl = FALLBACK_LOGO_SVG,
  subjectTitle = '',
}) {
  const isAr = lang === 'ar';
  const dir = contentDir === 'ltr' ? 'ltr' : contentDir === 'rtl' ? 'rtl' : isAr ? 'rtl' : 'ltr';
  const cover = slides.find((s) => s.kind === 'cover') || {};
  const contentSlides = slides.filter((s) => s.kind !== 'cover');

  const lessonTitle = cover.title || (isAr ? 'ملخص شرح الحصة' : 'Lesson Study Summary');
  const subtitle = cover.subtitle || subjectTitle || '';
  const teacherName = cover.teacherName || '';
  const overview = cover.overview || '';
  const outline = Array.isArray(cover.outline) ? cover.outline : [];

  const outlineHtml =
    outline.length > 0
      ? `
        <div class="pdf-toc">
          <div class="pdf-toc-title">${isAr ? 'محاور الدرس' : 'Lesson Contents'}</div>
          <div class="pdf-toc-grid">
            ${outline
              .map(
                (entry, idx) => `
                  <div class="pdf-toc-item">
                    <span class="pdf-toc-num">${idx + 1}</span>
                    <span class="pdf-toc-txt">${renderInlineHtml(entry.title)}</span>
                  </div>
                `
              )
              .join('')}
          </div>
        </div>
      `
      : '';

  const slidesHtml = contentSlides
    .map((slide, idx) => {
      const slideNo = idx + 1;
      const badgeClass =
        slide.kind === 'exam'
          ? 'is-exam'
          : slide.kind === 'summary'
            ? 'is-summary'
            : '';
      const badgeInner =
        slide.kind === 'exam'
          ? AWARD_ICON_SVG
          : slide.kind === 'glossary'
            ? BOOKMARK_ICON_SVG
            : String(slideNo);

      const glossaryHtml =
        slide.kind === 'glossary' && Array.isArray(slide.terms) && slide.terms.length > 0
          ? `<div class="pdf-glossary-grid">${slide.terms
              .map(
                (item) => `
                  <div class="pdf-glossary-card">
                    <div class="pdf-glossary-term">
                      ${renderInlineHtml(item.term)}
                      ${item.altTerm ? `<bdi dir="ltr" class="pdf-glossary-alt">(${escapeHtml(item.altTerm)})</bdi>` : ''}
                    </div>
                    <div class="pdf-glossary-meaning">${renderInlineHtml(item.meaning)}</div>
                  </div>
                `
              )
              .join('')}</div>`
          : '';

      const examTipsHtml =
        Array.isArray(slide.examTips) && slide.examTips.length > 0
          ? renderBlocksHtml([{ type: 'bullets', items: slide.examTips }], dir)
          : '';

      const takeawayHtml = slide.takeaway
        ? renderBlocksHtml([{ type: 'callout', tone: 'example', text: slide.takeaway }], dir)
        : '';

      const bodyBlocksHtml = renderBlocksHtml(slide.blocks, dir);
      const titleDir = detectTextDirection(slide.title, dir);

      return `
        <section class="pdf-slide-section">
          <div class="pdf-slide-head">
            <div class="pdf-slide-badge ${badgeClass}">${badgeInner}</div>
            <div class="pdf-slide-head-text">
              <h3 class="pdf-slide-title" dir="${titleDir}">${renderInlineHtml(slide.title)}</h3>
              ${slide.subtitle ? `<div class="pdf-slide-subtitle">${renderInlineHtml(slide.subtitle)}</div>` : ''}
            </div>
          </div>
          <div class="pdf-slide-body">
            ${glossaryHtml}
            ${examTipsHtml}
            ${takeawayHtml}
            ${bodyBlocksHtml}
          </div>
        </section>
      `;
    })
    .join('');

  const docTitle = buildSafePdfFilename(lessonTitle, isAr);

  return `<!doctype html>
<html lang="${isAr ? 'ar' : 'en'}" dir="${dir}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(docTitle)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=Outfit:wght@500;600;700;800&family=JetBrains+Mono:wght@600;700&display=swap" rel="stylesheet" />
  <style>
    /* margin: 0 completely suppresses browser-injected URL, about:blank, timestamp & page-count junk */
    @page {
      size: A4 portrait;
      margin: 0;
    }

    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      background: #FFFFFF;
      color: #06254E;
      font-family: ${dir === 'ltr' ? "'Outfit', 'Cairo', system-ui, sans-serif" : "'Cairo', 'Outfit', system-ui, sans-serif"};
      font-size: 11.5px;
      line-height: 1.65;
      direction: ${dir};
    }

    /* Repeating A4 Layout Frame providing crisp 12mm physical margins on every single page */
    .pdf-frame-table {
      width: 100%;
      border-collapse: collapse;
    }
    .pdf-frame-table > thead {
      display: table-header-group;
    }
    .pdf-frame-table > tfoot {
      display: table-footer-group;
    }
    .pdf-frame-table > thead > tr > td {
      padding: 10mm 12mm 3.5mm 12mm;
      border: 0;
    }
    .pdf-frame-table > tbody > tr > td {
      padding: 0 12mm;
      border: 0;
    }
    .pdf-frame-table > tfoot > tr > td {
      padding: 3.5mm 12mm 10mm 12mm;
      border: 0;
    }

    /* Clean Running Header */
    .pdf-running-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-bottom: 6px;
      border-bottom: 1px solid #E2E8F0;
    }
    .pdf-rh-brand {
      display: flex;
      align-items: center;
      gap: 7px;
      flex-shrink: 0;
    }
    .pdf-rh-logo {
      width: 22px;
      height: 22px;
      object-fit: contain;
      border-radius: 5px;
    }
    .pdf-rh-name {
      font-size: 10.5px;
      font-weight: 900;
      color: #06254E;
    }
    .pdf-rh-title {
      font-size: 10px;
      font-weight: 700;
      color: #475569;
      text-align: end;
      max-width: 68%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    /* Clean Branded Running Footer (no URLs, no extra noise) */
    .pdf-running-footer {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding-top: 6px;
      border-top: 1px solid #E2E8F0;
      font-size: 9.8px;
      font-weight: 700;
      color: #64748B;
    }

    /* Branded Cover Card (Top of Page 1) */
    .pdf-cover {
      border-radius: 14px;
      overflow: hidden;
      border: 1px solid #CBD5E1;
      margin-bottom: 13px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .pdf-cover-hero {
      background: linear-gradient(135deg, #06254E 0%, #0B3A70 60%, #0E6BA8 100%);
      color: #FFFFFF;
      padding: 16px 20px;
    }
    .pdf-brand-lockup {
      display: flex;
      align-items: center;
      gap: 11px;
      margin-bottom: 11px;
    }
    .pdf-logo-box {
      width: 50px;
      height: 50px;
      border-radius: 12px;
      background: #FFFFFF;
      padding: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .pdf-logo-img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    .pdf-brand-title {
      font-size: 14px;
      font-weight: 900;
      color: #FFFFFF;
      line-height: 1.25;
    }
    .pdf-brand-sub {
      font-size: 10px;
      font-weight: 600;
      color: #BAE6FD;
      margin-top: 2px;
    }
    .pdf-cover-title {
      margin: 0 0 6px;
      font-size: 18px;
      font-weight: 900;
      line-height: 1.4;
      color: #FFFFFF;
    }
    .pdf-cover-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 8px;
    }
    .pdf-meta-chip {
      padding: 3px 9px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.16);
      color: #F0F9FF;
      font-size: 10.2px;
      font-weight: 700;
    }
    .pdf-cover-overview {
      margin: 9px 0 0;
      font-size: 11.2px;
      line-height: 1.72;
      color: rgba(240, 249, 255, 0.92);
    }

    /* Table of Contents Strip inside Cover */
    .pdf-toc {
      padding: 11px 16px 13px;
      background: #F8FAFC;
    }
    .pdf-toc-title {
      font-size: 11px;
      font-weight: 900;
      color: #0E6BA8;
      margin-bottom: 7px;
    }
    .pdf-toc-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 6px 14px;
    }
    .pdf-toc-item {
      display: flex;
      align-items: flex-start;
      gap: 7px;
      font-size: 10.6px;
      font-weight: 700;
      color: #06254E;
      line-height: 1.45;
    }
    .pdf-toc-num {
      width: 18px;
      height: 18px;
      border-radius: 5px;
      background: #E0F2FE;
      color: #0E6BA8;
      font-size: 9.8px;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      margin-top: 1px;
    }

    /* Slide Sections */
    .pdf-slide-section {
      margin-bottom: 12px;
      border-radius: 12px;
      border: 1px solid #CBD5E1;
      background: #FFFFFF;
      overflow: hidden;
    }
    .pdf-slide-head {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8.5px 14px;
      background: #F0F7FB;
      border-bottom: 1px solid #D9EAF5;
      break-after: avoid;
      page-break-after: avoid;
    }
    .pdf-slide-badge {
      width: 25px;
      height: 25px;
      border-radius: 7px;
      background: #0E6BA8;
      color: #FFFFFF;
      font-size: 11.2px;
      font-weight: 900;
      font-variant-numeric: tabular-nums;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .pdf-slide-badge.is-exam {
      background: #B45309;
    }
    .pdf-slide-badge.is-summary {
      background: #15803D;
    }
    .pdf-slide-head-text {
      flex: 1;
      min-width: 0;
    }
    .pdf-slide-title {
      margin: 0;
      font-size: 13px;
      font-weight: 900;
      color: #06254E;
      line-height: 1.4;
    }
    .pdf-slide-subtitle {
      font-size: 10.3px;
      font-weight: 700;
      color: #475569;
      margin-top: 1px;
    }

    .pdf-slide-body {
      padding: 11px 14px 13px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    /* Typography, Inline Formatting & BiDi Isolation */
    .pdf-bidi-ltr {
      direction: ltr;
      unicode-bidi: isolate;
      font-family: 'Outfit', 'Cairo', system-ui, sans-serif;
    }
    .pdf-bidi-rtl {
      direction: rtl;
      unicode-bidi: isolate;
      font-family: 'Cairo', system-ui, sans-serif;
    }
    .pdf-subheading {
      margin: 3px 0 0;
      font-size: 11.8px;
      font-weight: 900;
      color: #0E6BA8;
      break-after: avoid;
      page-break-after: avoid;
    }
    .pdf-subheading.is-ltr,
    .pdf-para.is-ltr,
    .pdf-list-txt.is-ltr,
    .pdf-callout-txt.is-ltr {
      direction: ltr;
      text-align: left;
      unicode-bidi: isolate;
    }
    .pdf-para {
      margin: 0;
      font-size: 11.3px;
      line-height: 1.75;
      color: #0F172A;
      orphans: 3;
      widows: 3;
    }
    .pdf-bold {
      font-weight: 800;
      color: #06254E;
    }
    .pdf-italic {
      font-style: italic;
    }
    .pdf-strike {
      text-decoration: line-through;
      color: #DC2626;
    }
    .pdf-code {
      display: inline-block;
      padding: 0 5px;
      margin: 0 1px;
      border-radius: 4px;
      background: #EFF6FF;
      border: 1px solid #BFDBFE;
      color: #0B5588;
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.88em;
      font-weight: 700;
      direction: ltr;
      unicode-bidi: isolate;
    }

    /* Lists */
    .pdf-list {
      margin: 0;
      padding: 0;
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .pdf-list-item {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      padding: 5px 9px;
      border-radius: 7px;
      background: #F8FAFC;
      font-size: 11px;
      line-height: 1.65;
      color: #0F172A;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .pdf-bullet-ic {
      margin-top: 3px;
      flex-shrink: 0;
      display: inline-flex;
    }
    .pdf-order-num {
      width: 18px;
      height: 18px;
      border-radius: 5px;
      background: #0E6BA8;
      color: #FFFFFF;
      font-size: 9.8px;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      margin-top: 1px;
    }
    .pdf-list-txt {
      flex: 1;
      min-width: 0;
    }

    /* Tables */
    .pdf-table-wrap {
      width: 100%;
      border-radius: 8px;
      border: 1px solid #CBD5E1;
      overflow: hidden;
    }
    .pdf-data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 10.5px;
      line-height: 1.55;
      font-variant-numeric: tabular-nums;
    }
    .pdf-data-table thead {
      display: table-header-group;
    }
    .pdf-data-table tr {
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .pdf-data-table th {
      padding: 6px 9px;
      background: #E6F2FA;
      color: #06254E;
      font-weight: 800;
      text-align: start;
      border-bottom: 1px solid #BFD9EB;
    }
    .pdf-data-table td {
      padding: 6px 9px;
      border-bottom: 1px solid #E2E8F0;
      color: #0F172A;
      vertical-align: top;
    }
    .pdf-data-table th.is-ltr-cell,
    .pdf-data-table td.is-ltr-cell {
      direction: ltr;
      text-align: left;
    }
    .pdf-data-table tbody tr:last-child td {
      border-bottom: none;
    }
    .pdf-data-table tbody tr:nth-child(even) {
      background: #F8FAFC;
    }

    /* Callouts */
    .pdf-callout {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      padding: 8px 11px;
      border-radius: 8px;
      font-size: 10.8px;
      line-height: 1.65;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .pdf-callout.is-info {
      background: #F0F7FB;
      border: 1px solid #BAE6FD;
    }
    .pdf-callout.is-warning {
      background: #FFFBEB;
      border: 1px solid #FDE68A;
    }
    .pdf-callout.is-example {
      background: #ECFDF5;
      border: 1px solid #A7F3D0;
    }
    .pdf-callout-ic {
      margin-top: 2px;
      flex-shrink: 0;
      display: inline-flex;
    }
    .pdf-callout-txt {
      flex: 1;
      min-width: 0;
    }

    /* Glossary Grid */
    .pdf-glossary-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 7px;
    }
    .pdf-glossary-card {
      padding: 8px 10px;
      border-radius: 8px;
      background: #F8FAFC;
      border: 1px solid #E2E8F0;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .pdf-glossary-term {
      font-size: 11px;
      font-weight: 800;
      color: #0E6BA8;
      margin-bottom: 2px;
    }
    .pdf-glossary-alt {
      direction: ltr;
      unicode-bidi: isolate;
      display: inline-block;
      margin-inline-start: 4px;
      font-size: 9.8px;
      color: #64748B;
    }
    .pdf-glossary-meaning {
      font-size: 10.5px;
      color: #0F172A;
    }
  </style>
</head>
<body>
  <table class="pdf-frame-table">
    <thead>
      <tr>
        <td>
          <div class="pdf-running-header">
            <div class="pdf-rh-brand">
              <img class="pdf-rh-logo" src="${logoDataUrl}" alt="متفوق" />
              <span class="pdf-rh-name">${isAr ? 'منصة متفوّق التعليمية' : 'Motafawweq Platform'}</span>
            </div>
            <div class="pdf-rh-title">${renderInlineHtml(lessonTitle)}</div>
          </div>
        </td>
      </tr>
    </thead>
    <tfoot>
      <tr>
        <td>
          <div class="pdf-running-footer">
            <span>${isAr ? 'منصة متفوّق للتعليم الذكي — رحلتك نحو التفوق' : 'Motafawweq Smart Learning Platform'}</span>
          </div>
        </td>
      </tr>
    </tfoot>
    <tbody>
      <tr>
        <td>
          <header class="pdf-cover">
            <div class="pdf-cover-hero">
              <div class="pdf-brand-lockup">
                <div class="pdf-logo-box">
                  <img class="pdf-logo-img" src="${logoDataUrl}" alt="Motafawweq Logo" />
                </div>
                <div>
                  <div class="pdf-brand-title">${isAr ? 'منصة متفوّق التعليمية' : 'Motafawweq Smart Learning'}</div>
                  <div class="pdf-brand-sub">${isAr ? 'ملخص شرح الحصة المنظّم — رحلتك نحو التفوق' : 'Structured Lesson Study Sheet'}</div>
                </div>
              </div>
              <h1 class="pdf-cover-title">${renderInlineHtml(lessonTitle)}</h1>
              <div class="pdf-cover-meta">
                ${subtitle ? `<span class="pdf-meta-chip">${renderInlineHtml(subtitle)}</span>` : ''}
                ${teacherName ? `<span class="pdf-meta-chip">${isAr ? `إعداد وشرح: ${escapeHtml(teacherName)}` : `By: ${escapeHtml(teacherName)}`}</span>` : ''}
              </div>
              ${overview ? `<p class="pdf-cover-overview">${renderInlineHtml(overview)}</p>` : ''}
            </div>
            ${outlineHtml}
          </header>

          ${slidesHtml}
        </td>
      </tr>
    </tbody>
  </table>
</body>
</html>`;
}

/**
 * Trigger a crisp branded A4 PDF export (Print / Save as PDF via hidden iframe)
 * with `@page { margin: 0 }` so NO browser URL, `about:blank`, or extra chrome ever prints.
 */
export async function exportLessonSummaryPdf({
  slides = [],
  lang = 'ar',
  contentDir = 'rtl',
  subjectTitle = '',
}) {
  if (!Array.isArray(slides) || slides.length === 0) return false;

  const logoDataUrl = await resolveBrandLogoDataUrl();
  const html = buildLessonSummaryPdfHtml({
    slides,
    lang,
    contentDir,
    logoDataUrl,
    subjectTitle,
  });

  const cover = slides.find((s) => s.kind === 'cover') || {};
  const pdfFileTitle = buildSafePdfFilename(cover.title, lang === 'ar');

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return false;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const previousDocTitle = document.title;

  await new Promise((resolve) => {
    let triggered = false;

    const cleanup = () => {
      document.title = previousDocTitle;
      window.setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 1200);
      resolve(true);
    };

    const triggerPrint = () => {
      if (triggered) return;
      triggered = true;
      try {
        document.title = pdfFileTitle;
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        cleanup();
      }
    };

    const waitFonts = doc.fonts?.ready
      ? doc.fonts.ready.catch(() => {})
      : Promise.resolve();

    const imgs = Array.from(doc.querySelectorAll('img'));
    const waitImages = Promise.all(
      imgs.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise((res) => {
              img.addEventListener('load', res, { once: true });
              img.addEventListener('error', res, { once: true });
            })
      )
    );

    Promise.all([waitFonts, waitImages]).then(() => {
      window.setTimeout(triggerPrint, 120);
    });

    window.setTimeout(triggerPrint, 1400);
  });

  return true;
}
