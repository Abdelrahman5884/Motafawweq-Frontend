import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Presentation,
  ScrollText,
  ChevronRight,
  ChevronLeft,
  Maximize2,
  Minimize2,
  List,
  Play,
  Copy,
  Check,
  Download,
  Loader2,
  CheckCircle2,
  Lightbulb,
  AlertTriangle,
  BookOpen,
  Award,
  Sparkles,
  Bookmark,
  Layers,
} from 'lucide-react';
import { parseInlineTokens, detectTextDirection } from './markdownSlideParser';
import { exportLessonSummaryPdf } from './lessonSummaryPdfExporter';
import './LessonSlideDeck.css';

const renderTokenNodes = (tokens) =>
  tokens.map((tok, idx) => {
    if (tok.type === 'br') {
      return <br key={idx} />;
    }
    if (tok.type === 'ltr') {
      return (
        <bdi key={idx} dir="ltr" className="lsd-bidi-ltr">
          {tok.value}
        </bdi>
      );
    }
    if (tok.type === 'rtl') {
      return (
        <bdi key={idx} dir="rtl" className="lsd-bidi-rtl">
          {tok.value}
        </bdi>
      );
    }
    if (tok.type === 'bold') {
      const inner = tok.children ? renderTokenNodes(tok.children) : tok.value;
      return (
        <strong
          key={idx}
          dir={tok.dir === 'ltr' ? 'ltr' : undefined}
          className={`lsd-inline-bold${tok.dir === 'ltr' ? ' lsd-bidi-ltr' : ''}`}
        >
          {inner}
        </strong>
      );
    }
    if (tok.type === 'strike') {
      const inner = tok.children ? renderTokenNodes(tok.children) : tok.value;
      return (
        <del
          key={idx}
          dir={tok.dir === 'ltr' ? 'ltr' : undefined}
          className={`lsd-inline-strike${tok.dir === 'ltr' ? ' lsd-bidi-ltr' : ''}`}
        >
          {inner}
        </del>
      );
    }
    if (tok.type === 'italic') {
      const inner = tok.children ? renderTokenNodes(tok.children) : tok.value;
      return (
        <em
          key={idx}
          dir={tok.dir === 'ltr' ? 'ltr' : undefined}
          className={`lsd-inline-italic${tok.dir === 'ltr' ? ' lsd-bidi-ltr' : ''}`}
        >
          {inner}
        </em>
      );
    }
    if (tok.type === 'code') {
      return (
        <code key={idx} dir="ltr" className="lsd-inline-code">
          {tok.value}
        </code>
      );
    }
    return <React.Fragment key={idx}>{tok.value}</React.Fragment>;
  });

/**
 * Render inline tokens (`**bold**`, `*italic*`, `~~strike~~`, `` `code` ``, `<br>`, BiDi LTR/RTL) cleanly.
 */
const RichInline = ({ text, baseDir = 'rtl' }) =>
  renderTokenNodes(parseInlineTokens(text, 0, baseDir));

/**
 * Render structured slide blocks (subheadings, tables, lists, callouts, paragraphs).
 */
const SlideBlocks = ({ blocks = [], contentDir = 'rtl' }) => {
  if (!Array.isArray(blocks) || blocks.length === 0) return null;
  const baseDir = contentDir === 'ltr' ? 'ltr' : 'rtl';

  return (
    <div className="lsd-blocks" dir={baseDir}>
      {blocks.map((blk, idx) => {
        if (blk.type === 'subheading') {
          const d = detectTextDirection(blk.text, baseDir);
          return (
            <h5 key={idx} className="lsd-subheading" dir={d}>
              <Layers size={15} />
              <span>
                <RichInline text={blk.text} baseDir={d} />
              </span>
            </h5>
          );
        }

        if (blk.type === 'table') {
          return (
            <div key={idx} className="lsd-table-wrap">
              <table className="lsd-table">
                {Array.isArray(blk.headers) && blk.headers.length > 0 && (
                  <thead>
                    <tr>
                      {blk.headers.map((h, hIdx) => {
                        const d = detectTextDirection(h, baseDir);
                        return (
                          <th key={hIdx} dir={d} className={d === 'ltr' ? 'is-ltr-cell' : undefined}>
                            <RichInline text={h} baseDir={d} />
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                )}
                <tbody>
                  {(blk.rows || []).map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => {
                        const d = detectTextDirection(cell, baseDir);
                        return (
                          <td key={cIdx} dir={d} className={d === 'ltr' ? 'is-ltr-cell' : undefined}>
                            <RichInline text={cell} baseDir={d} />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (blk.type === 'bullets') {
          return (
            <ul key={idx} className="lsd-list">
              {(blk.items || []).map((item, iIdx) => {
                const d = detectTextDirection(item, baseDir);
                return (
                  <li key={iIdx} className="lsd-list-item">
                    <CheckCircle2 size={15} className="lsd-bullet-icon" />
                    <span dir={d} className={`lsd-list-text${d === 'ltr' ? ' is-ltr-text' : ''}`}>
                      <RichInline text={item} baseDir={d} />
                    </span>
                  </li>
                );
              })}
            </ul>
          );
        }

        if (blk.type === 'ordered') {
          return (
            <ol key={idx} className="lsd-list">
              {(blk.items || []).map((entry, iIdx) => {
                const itemText = typeof entry === 'string' ? entry : entry.text;
                const itemNum = typeof entry === 'string' ? iIdx + 1 : entry.num;
                const d = detectTextDirection(itemText, baseDir);
                return (
                  <li key={iIdx} className="lsd-list-item">
                    <span className="lsd-order-num">{itemNum}</span>
                    <span dir={d} className={`lsd-list-text${d === 'ltr' ? ' is-ltr-text' : ''}`}>
                      <RichInline text={itemText} baseDir={d} />
                    </span>
                  </li>
                );
              })}
            </ol>
          );
        }

        if (blk.type === 'callout') {
          const tone = blk.tone || 'info';
          const d = detectTextDirection(blk.text, baseDir);
          const IconComp =
            tone === 'warning'
              ? AlertTriangle
              : tone === 'example'
                ? Lightbulb
                : Sparkles;
          return (
            <div key={idx} className={`lsd-callout is-${tone}`}>
              <IconComp size={17} className="lsd-callout-icon" />
              <div dir={d} className={`lsd-list-text${d === 'ltr' ? ' is-ltr-text' : ''}`}>
                <RichInline text={blk.text} baseDir={d} />
              </div>
            </div>
          );
        }

        const pDir = detectTextDirection(blk.text, baseDir);
        return (
          <p key={idx} dir={pDir} className={`lsd-paragraph${pDir === 'ltr' ? ' is-ltr-text' : ''}`}>
            <RichInline text={blk.text} baseDir={pDir} />
          </p>
        );
      })}
    </div>
  );
};

/**
 * Interactive Presentation Slide Deck for Lesson Explanations.
 * Defaults to clean single-slide presenter view with full keyboard, swipe,
 * fullscreen, filmstrip outline, and 1-click continuous-sheet reader toggle.
 */
export const LessonSlideDeck = ({
  slides = [],
  lang = 'ar',
  contentDir = 'rtl',
  contentFont = 'var(--font-arabic)',
  onJumpToTime = null,
  onCopyAll = null,
  copied = false,
  toolbarExtras = null,
  deckKey = '',
  subjectTitle = '',
}) => {
  const isAr = lang === 'ar';
  const isRtl = contentDir === 'rtl' || (contentDir === 'auto' && isAr);

  const [viewMode, setViewMode] = useState('slides'); // 'slides' | 'sheet'
  const [slideState, setSlideState] = useState(() => ({ key: deckKey, index: 0 }));
  const [showOutline, setShowOutline] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const shellRef = useRef(null);
  const canvasRef = useRef(null);
  const touchStartXRef = useRef(null);

  const total = slides.length;
  const activeIndex = slideState.key === deckKey ? slideState.index : 0;
  const safeIndex = Math.min(Math.max(0, activeIndex), Math.max(0, total - 1));
  const activeSlide = slides[safeIndex] || null;

  const setActiveIndex = useCallback(
    (nextOrUpdater) => {
      setSlideState((prev) => {
        const currentIdx = prev.key === deckKey ? prev.index : 0;
        const nextIdx =
          typeof nextOrUpdater === 'function' ? nextOrUpdater(currentIdx) : nextOrUpdater;
        return { key: deckKey, index: nextIdx };
      });
    },
    [deckKey]
  );

  // Scroll canvas back to top on slide change
  useEffect(() => {
    if (canvasRef.current) {
      canvasRef.current.scrollTop = 0;
    }
  }, [safeIndex, deckKey]);

  // Keep fullscreen state synced with native browser Fullscreen API
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement && document.fullscreenElement === shellRef.current));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => Math.max(0, prev - 1));
  }, [setActiveIndex]);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => Math.min(total - 1, prev + 1));
  }, [setActiveIndex, total]);

  const toggleFullscreen = useCallback(() => {
    const el = shellRef.current;
    if (!el) return;
    if (document.fullscreenElement === el) {
      document.exitFullscreen?.();
      setIsFullscreen(false);
      return;
    }
    if (isFullscreen) {
      setIsFullscreen(false);
      return;
    }
    if (el.requestFullscreen) {
      el.requestFullscreen()
        .then(() => setIsFullscreen(true))
        .catch(() => setIsFullscreen(true));
    } else {
      // iOS Safari fallback: fixed full-viewport presentation overlay
      setIsFullscreen(true);
    }
  }, [isFullscreen]);

  // Lock body scroll & support Escape when CSS fullscreen overlay is active (iOS Safari fallback)
  useEffect(() => {
    if (!isFullscreen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onEsc = (e) => {
      if (e.key === 'Escape' && !document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('keydown', onEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onEsc);
    };
  }, [isFullscreen]);

  const handleDownloadPdf = useCallback(async () => {
    if (isExportingPdf || slides.length === 0) return;
    setIsExportingPdf(true);
    try {
      await exportLessonSummaryPdf({
        slides,
        lang,
        contentDir,
        subjectTitle,
      });
    } finally {
      setIsExportingPdf(false);
    }
  }, [isExportingPdf, slides, lang, contentDir, subjectTitle]);

  const handleKeyDown = (e) => {
    if (viewMode !== 'slides') return;
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

    if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (isRtl) goPrev();
      else goNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (isRtl) goNext();
      else goPrev();
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveIndex(total - 1);
    }
  };

  const handleTouchStart = (e) => {
    touchStartXRef.current = e.changedTouches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches?.[0]?.clientX ?? null;
    if (endX === null) return;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;

    if (Math.abs(delta) < 48) return;
    if (isRtl) {
      if (delta > 0) goNext();
      else goPrev();
    } else {
      if (delta < 0) goNext();
      else goPrev();
    }
  };

  if (total === 0) return null;

  const progressPct = total > 1 ? Math.round(((safeIndex + 1) / total) * 100) : 100;

  const renderSlideBody = (slide, slideIdx, inSheet = false) => {
    if (!slide) return null;

    if (slide.kind === 'cover') {
      return (
        <div className="lsd-slide-frame" style={{ fontFamily: contentFont }}>
          <div className="lsd-cover-header">
            {(slide.subtitle || slide.teacherName) && (
              <div className="lsd-cover-meta-row">
                {slide.subtitle && (
                  <span className="lsd-cover-chip">
                    <BookOpen size={13} />
                    <span>{slide.subtitle}</span>
                  </span>
                )}
                {slide.teacherName && (
                  <span className="lsd-cover-chip">
                    <span>{slide.teacherName}</span>
                  </span>
                )}
              </div>
            )}

            <h3 className="lsd-cover-title">
              <RichInline text={slide.title} />
            </h3>

            {slide.overview && (
              <p className="lsd-cover-overview">
                <RichInline text={slide.overview} />
              </p>
            )}
          </div>

          {!inSheet && Array.isArray(slide.outline) && slide.outline.length > 0 && (
            <div className="lsd-cover-toc">
              <div className="lsd-cover-toc-label">
                <Presentation size={14} />
                <span>
                  {isAr
                    ? `محاور العرض (${total} شريحة) — اضغط على أي محور للانتقال إليه مباشرة`
                    : `Deck Contents (${total} slides) — Click any topic to jump directly`}
                </span>
              </div>
              <div className="lsd-cover-toc-grid">
                {slide.outline.map((entry, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="lsd-cover-toc-btn"
                    onClick={() => setActiveIndex(Math.min(total - 1, entry.slideIndex))}
                  >
                    <span className="lsd-cover-toc-num">{idx + 1}</span>
                    <span style={{ flex: 1 }}>
                      <RichInline text={entry.title} />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    }

    const badgeClass =
      slide.kind === 'exam'
        ? 'lsd-slide-badge is-exam'
        : slide.kind === 'summary'
          ? 'lsd-slide-badge is-summary'
          : 'lsd-slide-badge';

    return (
      <div className="lsd-slide-frame" style={{ fontFamily: contentFont }}>
        <div className="lsd-slide-head">
          <div className="lsd-slide-head-main">
            <span className={badgeClass}>
              {slide.kind === 'exam' ? (
                <Award size={17} />
              ) : slide.kind === 'glossary' ? (
                <Bookmark size={16} />
              ) : (
                slideIdx
              )}
            </span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <h4 className="lsd-slide-title">
                <RichInline text={slide.title} />
              </h4>
              {slide.subtitle && (
                <div className="lsd-slide-subtitle">
                  <RichInline text={slide.subtitle} />
                </div>
              )}
            </div>
          </div>

          {slide.timestamp && onJumpToTime && (
            <button
              type="button"
              className="lsd-time-btn"
              onClick={() => onJumpToTime(Number(slide.startSeconds || 0))}
            >
              <Play size={11} fill="currentColor" />
              <span>{slide.timestamp}</span>
            </button>
          )}
        </div>

        {slide.kind === 'glossary' && Array.isArray(slide.terms) && (
          <div className="lsd-glossary-grid" dir={contentDir}>
            {slide.terms.map((item, tIdx) => (
              <div key={tIdx} className="lsd-glossary-card">
                <div className="lsd-glossary-term">
                  {item.term}
                  {item.altTerm && (
                    <span dir="ltr" style={{ marginInlineStart: '6px', opacity: 0.78, fontSize: '12px' }}>
                      ({item.altTerm})
                    </span>
                  )}
                </div>
                <div className="lsd-glossary-meaning">{item.meaning}</div>
              </div>
            ))}
          </div>
        )}

        {Array.isArray(slide.examTips) && slide.examTips.length > 0 && (
          <SlideBlocks
            blocks={[{ type: 'bullets', items: slide.examTips }]}
            contentDir={contentDir}
          />
        )}

        {slide.takeaway && (
          <SlideBlocks
            blocks={[{ type: 'callout', tone: 'example', text: slide.takeaway }]}
            contentDir={contentDir}
          />
        )}

        <SlideBlocks blocks={slide.blocks} contentDir={contentDir} />
      </div>
    );
  };

  return (
    <div
      ref={shellRef}
      dir={isRtl ? 'rtl' : 'ltr'}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className={`lsd-shell${isFullscreen ? ' lsd-is-fullscreen' : ''}`}
      aria-label={isAr ? 'عرض شرائح شرح الحصة' : 'Lesson explanation slides'}
    >
      {/* Top Presenter Toolbar */}
      <div className="lsd-toolbar">
        <div className="lsd-toolbar-left">
          <div className="lsd-mode-pills" role="tablist" aria-label={isAr ? 'طريقة العرض' : 'View mode'}>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'slides'}
              className={`lsd-mode-btn${viewMode === 'slides' ? ' is-active' : ''}`}
              onClick={() => setViewMode('slides')}
            >
              <Presentation size={14} />
              <span>{isAr ? 'عرض شرائح' : 'Slides'}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'sheet'}
              className={`lsd-mode-btn${viewMode === 'sheet' ? ' is-active' : ''}`}
              onClick={() => setViewMode('sheet')}
            >
              <ScrollText size={14} />
              <span>{isAr ? 'ملخص كامل' : 'Full Sheet'}</span>
            </button>
          </div>

          {viewMode === 'slides' && (
            <span className="lsd-counter-pill">
              {isAr ? `شريحة ${safeIndex + 1} من ${total}` : `Slide ${safeIndex + 1} / ${total}`}
            </span>
          )}
        </div>

        <div className="lsd-toolbar-right">
          {toolbarExtras}

          <button
            type="button"
            className="lsd-pdf-btn"
            disabled={isExportingPdf}
            onClick={handleDownloadPdf}
            title={isAr ? 'تحميل ملخص الشرح كملف PDF منسّق بشعار منصة متفوق' : 'Download branded PDF summary'}
          >
            {isExportingPdf ? <Loader2 size={14} className="lw-spin spin" /> : <Download size={14} />}
            <span>
              {isExportingPdf
                ? isAr
                  ? 'جاري التجهيز...'
                  : 'Preparing...'
                : isAr
                  ? 'تحميل PDF'
                  : 'PDF'}
            </span>
          </button>

          {viewMode === 'slides' && (
            <>
              <button
                type="button"
                className="lsd-action-btn"
                onClick={toggleFullscreen}
                title={isAr ? 'ملء الشاشة' : 'Fullscreen'}
              >
                {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                <span>{isFullscreen ? (isAr ? 'تصغير' : 'Exit') : isAr ? 'ملء الشاشة' : 'Present'}</span>
              </button>

              <button
                type="button"
                className={`lsd-action-btn${showOutline ? ' is-active' : ''}`}
                onClick={() => setShowOutline((v) => !v)}
              >
                <List size={14} />
                <span>{isAr ? 'الفهرس' : 'Index'}</span>
              </button>
            </>
          )}

          {onCopyAll && (
            <button type="button" className="lsd-action-btn" onClick={onCopyAll}>
              {copied ? <Check size={14} color="var(--success)" /> : <Copy size={14} />}
              <span>{copied ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ' : 'Copy'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Mode 1: Interactive Presentation Slide Stage */}
      {viewMode === 'slides' ? (
        <div
          className="lsd-stage-wrap"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div className="lsd-progress-track" aria-hidden="true">
            <div className="lsd-progress-fill" style={{ width: `${progressPct}%` }} />
          </div>

          <div
            ref={canvasRef}
            key={activeSlide?.id || safeIndex}
            className={`lsd-slide-canvas${activeSlide?.kind === 'cover' ? ' lsd-cover-canvas' : ''}`}
          >
            {renderSlideBody(activeSlide, safeIndex, false)}
          </div>

          {/* Clickable Slide Filmstrip / Outline */}
          {showOutline && total > 1 && (
            <div className="lsd-outline-strip" aria-label={isAr ? 'شرائح الدرس' : 'Slide list'}>
              {slides.map((sl, idx) => (
                <button
                  key={sl.id || idx}
                  type="button"
                  className={`lsd-outline-item${idx === safeIndex ? ' is-active' : ''}`}
                  onClick={() => setActiveIndex(idx)}
                >
                  <span className="lsd-outline-num">{idx + 1}.</span>
                  <span>
                    {idx === 0
                      ? isAr
                        ? 'الغلاف والفهرس'
                        : 'Cover'
                      : sl.title.length > 34
                        ? `${sl.title.slice(0, 34)}…`
                        : sl.title}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Bottom Presenter Navigation Bar */}
          <div className="lsd-footer">
            <button
              type="button"
              className="lsd-nav-btn"
              disabled={safeIndex === 0}
              onClick={goPrev}
            >
              {isRtl ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
              <span>{isAr ? 'السابقة' : 'Previous'}</span>
            </button>

            <div className="lsd-dots" role="navigation" aria-label={isAr ? 'التنقل بين الشرائح' : 'Slide dots'}>
              {slides.map((sl, idx) => (
                <button
                  key={sl.id || idx}
                  type="button"
                  className={`lsd-dot-btn${idx === safeIndex ? ' is-active' : ''}`}
                  onClick={() => setActiveIndex(idx)}
                  title={`${idx + 1}. ${sl.title}`}
                  aria-label={`${isAr ? 'شريحة' : 'Slide'} ${idx + 1}: ${sl.title}`}
                />
              ))}
            </div>

            <span className="lsd-mobile-page-counter" aria-live="polite">
              {safeIndex + 1} / {total}
            </span>

            <button
              type="button"
              className="lsd-nav-btn is-primary"
              disabled={safeIndex >= total - 1}
              onClick={goNext}
            >
              <span>
                {safeIndex === 0
                  ? isAr
                    ? 'ابدأ العرض'
                    : 'Start'
                  : isAr
                    ? 'التالية'
                    : 'Next'}
              </span>
              {isRtl ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
            </button>
          </div>
        </div>
      ) : (
        /* Mode 2: Clean Continuous Sheet View (all slides rendered cleanly in sequence) */
        <div className="lsd-sheet-stack">
          {slides.map((sl, idx) => (
            <section
              key={sl.id || idx}
              className={`lsd-sheet-section${sl.kind === 'cover' ? ' lsd-cover-canvas' : ''}`}
            >
              {renderSlideBody(sl, idx, true)}
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
