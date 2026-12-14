import React, { useState, useRef, useEffect } from 'react';
import {
  FileText,
  Image as ImageIcon,
  UploadCloud,
  Trash2,
  Eye,
  ArrowUp,
  ArrowDown,
  X,
  Layers,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import { MAX_STORAGE_FILE_SIZE_BYTES } from '../../../services/storageService';

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp']);

function formatSize(bytes) {
  if (typeof bytes === 'string') return bytes;
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const LessonAttachmentsManager = ({
  pdfs = [],
  setPdfs,
  images = [],
  setImages,
  lang = 'ar',
}) => {
  const isAr = lang === 'ar';
  const [activeSubTab, setActiveSubTab] = useState('pdfs');
  const [previewItem, setPreviewItem] = useState(null);
  const [isDraggingPdf, setIsDraggingPdf] = useState(false);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const pdfInputRef = useRef(null);
  const imageInputRef = useRef(null);
  const createdUrlsRef = useRef(new Set());

  // Clean up all created blob URLs on unmount
  useEffect(() => {
    const urls = createdUrlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
    };
  }, []);

  // Close preview modal with Escape
  useEffect(() => {
    if (!previewItem) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setPreviewItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewItem]);

  const trackBlobUrl = (file) => {
    const u = URL.createObjectURL(file);
    createdUrlsRef.current.add(u);
    return u;
  };

  const releaseBlobUrl = (url) => {
    if (url && createdUrlsRef.current.has(url)) {
      URL.revokeObjectURL(url);
      createdUrlsRef.current.delete(url);
    }
  };

  const handlePdfUpload = (files) => {
    setUploadError('');
    if (!files || files.length === 0) return;

    const accepted = [];
    const errors = [];

    Array.from(files).forEach((file, idx) => {
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
      if (!isPdf) {
        errors.push(isAr ? `«${file.name}» ليس ملف PDF.` : `"${file.name}" is not a PDF file.`);
        return;
      }
      if (file.size > MAX_STORAGE_FILE_SIZE_BYTES) {
        errors.push(
          isAr ? `«${file.name}» يتجاوز الحد الأقصى (50 ميجابايت).` : `"${file.name}" exceeds the 50 MB limit.`
        );
        return;
      }

      accepted.push({
        id: `pdf-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        title: file.name.replace(/\.[^/.]+$/, ''),
        fileName: file.name,
        fileSize: formatSize(file.size),
        url: trackBlobUrl(file),
        fileObj: file,
      });
    });

    if (errors.length > 0) setUploadError(errors[0]);
    if (accepted.length > 0) setPdfs((prev) => [...prev, ...accepted]);
  };

  const handleRemovePdf = (id) => {
    setPdfs((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target?.url) releaseBlobUrl(target.url);
      return prev.filter((p) => p.id !== id);
    });
    if (previewItem?.item?.id === id) setPreviewItem(null);
  };

  const handleRenamePdf = (id, title) => {
    setPdfs((prev) => prev.map((p) => (p.id === id ? { ...p, title } : p)));
  };

  const handleImageUpload = (files) => {
    setUploadError('');
    if (!files || files.length === 0) return;

    const accepted = [];
    const errors = [];
    const startingOrder = images.length + 1;

    Array.from(files).forEach((file, idx) => {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const isImg = ALLOWED_IMAGE_MIMES.has(file.type) || ALLOWED_IMAGE_EXTS.has(ext);
      if (!isImg) {
        errors.push(
          isAr
            ? `«${file.name}» صيغة غير مدعومة (فقط PNG, JPG, WEBP).`
            : `"${file.name}" unsupported format (PNG, JPG, WEBP only).`
        );
        return;
      }
      if (file.size > MAX_STORAGE_FILE_SIZE_BYTES) {
        errors.push(
          isAr ? `«${file.name}» يتجاوز الحد الأقصى (50 ميجابايت).` : `"${file.name}" exceeds the 50 MB limit.`
        );
        return;
      }

      const order = startingOrder + accepted.length;
      accepted.push({
        id: `img-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        order,
        title: isAr
          ? `سبورة رقم ${order}: ${file.name.replace(/\.[^/.]+$/, '')}`
          : `Board #${order}: ${file.name.replace(/\.[^/.]+$/, '')}`,
        fileName: file.name,
        fileSize: formatSize(file.size),
        url: trackBlobUrl(file),
        caption: isAr ? 'رسم توضيحي للشرح وملاحظات السبورة' : 'Whiteboard diagram & notes',
        fileObj: file,
      });
    });

    if (errors.length > 0) setUploadError(errors[0]);
    if (accepted.length > 0) setImages((prev) => [...prev, ...accepted]);
  };

  const handleRemoveImage = (id) => {
    setImages((prev) => {
      const target = prev.find((img) => img.id === id);
      if (target?.url) releaseBlobUrl(target.url);
      return prev.filter((img) => img.id !== id).map((item, idx) => ({ ...item, order: idx + 1 }));
    });
    if (previewItem?.item?.id === id) setPreviewItem(null);
  };

  const handleMoveImage = (index, delta) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= images.length) return;
    setImages((prev) => {
      const updated = [...prev];
      [updated[index], updated[nextIdx]] = [updated[nextIdx], updated[index]];
      return updated.map((item, idx) => ({ ...item, order: idx + 1 }));
    });
  };

  const handleUpdateImageTitle = (id, title) => {
    setImages((prev) => prev.map((img) => (img.id === id ? { ...img, title } : img)));
  };

  return (
    <section className="rs-section" aria-label={isAr ? 'مرفقات وملازم الحصة' : 'Lesson Attachments'}>
      {/* Section Header */}
      <div className="rs-section-head">
        <div>
          <h2 className="rs-section-title">
            <Layers size={16} style={{ color: 'var(--primary)' }} />
            <span>{isAr ? 'الملازم وصور السبورة' : 'PDF Booklets & Whiteboards'}</span>
          </h2>
          <p className="rs-section-sub">
            {isAr
              ? 'يمكنك نشر حصة بالصور أو ملازم PDF فقط — الذكاء الاصطناعي يقرأها ويشرحها تلقائياً.'
              : 'You can publish using PDFs or whiteboard photos alone — AI reads and explains them automatically.'}
          </p>
        </div>

        {/* Subtabs */}
        <div className="rs-subtabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'pdfs'}
            className={`rs-subtab${activeSubTab === 'pdfs' ? ' is-active' : ''}`}
            onClick={() => {
              setActiveSubTab('pdfs');
              setUploadError('');
            }}
          >
            <FileText size={13} />
            <span>{isAr ? 'ملازم PDF' : 'PDFs'}</span>
            <span className="rs-subtab-badge rs-tabular">{pdfs.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'images'}
            className={`rs-subtab${activeSubTab === 'images' ? ' is-active' : ''}`}
            onClick={() => {
              setActiveSubTab('images');
              setUploadError('');
            }}
          >
            <ImageIcon size={13} />
            <span>{isAr ? 'صور السبورة' : 'Whiteboards'}</span>
            <span className="rs-subtab-badge rs-tabular">{images.length}</span>
          </button>
        </div>
      </div>

      {uploadError && (
        <div className="rs-inline-alert" style={{ marginTop: 0, marginBottom: '12px' }} role="alert">
          <AlertCircle size={15} style={{ flexShrink: 0 }} />
          <span>{uploadError}</span>
        </div>
      )}

      {/* TAB 1: PDFs */}
      {activeSubTab === 'pdfs' && (
        <div>
          <div
            role="button"
            tabIndex={0}
            className={`rs-dropzone rs-dropzone-compact${isDraggingPdf ? ' is-dragging' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingPdf(true);
            }}
            onDragLeave={() => setIsDraggingPdf(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingPdf(false);
              if (e.dataTransfer.files) handlePdfUpload(e.dataTransfer.files);
            }}
            onClick={() => pdfInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                pdfInputRef.current?.click();
              }
            }}
          >
            <input
              ref={pdfInputRef}
              type="file"
              multiple
              accept=".pdf,application/pdf"
              style={{ display: 'none' }}
              onChange={(e) => {
                if (e.target.files) handlePdfUpload(e.target.files);
                e.target.value = '';
              }}
            />
            <UploadCloud size={20} style={{ color: 'var(--primary)', margin: '0 auto 5px', display: 'block' }} />
            <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>
              {isAr ? 'اضغط لإرفاق ملفات PDF أو اسحبها إلى هنا' : 'Click or drag & drop PDF files'}
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
              {isAr ? 'حتى 50 ميجابايت لكل ملف' : 'Up to 50 MB per PDF file'}
            </div>
          </div>

          {pdfs.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {pdfs.map((pdf) => (
                <div key={pdf.id} className="rs-file-row">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                    <div className="rs-file-icon is-pdf">
                      <FileText size={16} />
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <input
                        type="text"
                        className="rs-inline-title-input"
                        value={pdf.title}
                        onChange={(e) => handleRenamePdf(pdf.id, e.target.value)}
                        aria-label={isAr ? 'عنوان الملزمة' : 'PDF title'}
                      />
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }} className="rs-tabular">
                        {pdf.fileName} · {pdf.fileSize}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <button
                      type="button"
                      className="rs-btn rs-btn-sm"
                      onClick={() => setPreviewItem({ type: 'pdf', item: pdf })}
                    >
                      <Eye size={13} />
                      <span>{isAr ? 'معاينة' : 'Preview'}</span>
                    </button>
                    <button
                      type="button"
                      className="rs-btn rs-btn-icon-sm rs-btn-danger-ghost"
                      onClick={() => handleRemovePdf(pdf.id)}
                      aria-label={isAr ? 'حذف الملزمة' : 'Delete PDF'}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Ordered Whiteboard Images */}
      {activeSubTab === 'images' && (
        <div>
          <div
            role="button"
            tabIndex={0}
            className={`rs-dropzone rs-dropzone-compact${isDraggingImage ? ' is-dragging' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingImage(true);
            }}
            onDragLeave={() => setIsDraggingImage(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingImage(false);
              if (e.dataTransfer.files) handleImageUpload(e.dataTransfer.files);
            }}
            onClick={() => imageInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                imageInputRef.current?.click();
              }
            }}
          >
            <input
              ref={imageInputRef}
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp"
              style={{ display: 'none' }}
              onChange={(e) => {
                if (e.target.files) handleImageUpload(e.target.files);
                e.target.value = '';
              }}
            />
            <ImageIcon size={20} style={{ color: 'var(--primary)', margin: '0 auto 5px', display: 'block' }} />
            <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--text-primary)' }}>
              {isAr ? 'اضغط لإرفاق صور السبورة أو اسحبها إلى هنا' : 'Click or drop whiteboard photos'}
            </div>
            <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
              {isAr ? 'PNG, JPG, WEBP — يمكنك ترتيبها بالأسهم حسب تسلسل الشرح' : 'PNG, JPG, WEBP — reorder with arrows'}
            </div>
          </div>

          {images.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {images.map((img, idx) => (
                <div key={img.id} className="rs-file-row" style={{ flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
                    <span
                      className="rs-tabular"
                      style={{
                        width: '26px',
                        height: '26px',
                        borderRadius: '7px',
                        backgroundColor: 'var(--primary)',
                        color: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '11.5px',
                        fontWeight: 800,
                        flexShrink: 0,
                      }}
                    >
                      #{img.order || idx + 1}
                    </span>

                    <button
                      type="button"
                      onClick={() => setPreviewItem({ type: 'image', item: img })}
                      aria-label={isAr ? 'معاينة الصورة' : 'Preview image'}
                      style={{
                        width: '48px',
                        height: '36px',
                        padding: 0,
                        borderRadius: '7px',
                        overflow: 'hidden',
                        flexShrink: 0,
                        cursor: 'zoom-in',
                        border: '1px solid var(--border-subtle)',
                        background: '#090d16',
                      }}
                    >
                      <img src={img.url} alt={img.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    </button>

                    <div style={{ minWidth: 0, flex: 1 }}>
                      <input
                        type="text"
                        className="rs-inline-title-input"
                        value={img.title}
                        onChange={(e) => handleUpdateImageTitle(img.id, e.target.value)}
                        aria-label={isAr ? 'عنوان الصورة' : 'Image title'}
                      />
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }} className="rs-tabular">
                        {img.fileName} · {img.fileSize}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <button
                      type="button"
                      className="rs-btn rs-btn-icon-sm"
                      disabled={idx === 0}
                      onClick={() => handleMoveImage(idx, -1)}
                      title={isAr ? 'تقديم' : 'Move up'}
                      aria-label={isAr ? 'تقديم الصورة' : 'Move image up'}
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      className="rs-btn rs-btn-icon-sm"
                      disabled={idx === images.length - 1}
                      onClick={() => handleMoveImage(idx, 1)}
                      title={isAr ? 'تأخير' : 'Move down'}
                      aria-label={isAr ? 'تأخير الصورة' : 'Move image down'}
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      className="rs-btn rs-btn-icon-sm"
                      onClick={() => setPreviewItem({ type: 'image', item: img })}
                      title={isAr ? 'معاينة' : 'Preview'}
                      aria-label={isAr ? 'معاينة' : 'Preview'}
                    >
                      <Eye size={13} />
                    </button>
                    <button
                      type="button"
                      className="rs-btn rs-btn-icon-sm rs-btn-danger-ghost"
                      onClick={() => handleRemoveImage(img.id)}
                      title={isAr ? 'حذف' : 'Delete'}
                      aria-label={isAr ? 'حذف الصورة' : 'Delete image'}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Preview Modal */}
      {previewItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={previewItem.item?.title || previewItem.item?.fileName || 'Preview'}
          className="rs-overlay"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="rs-modal-surface"
            style={{ maxWidth: '880px', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                padding: '12px 16px',
                borderBottom: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                {previewItem.type === 'pdf' ? (
                  <FileText size={16} style={{ color: 'var(--danger)', flexShrink: 0 }} />
                ) : (
                  <ImageIcon size={16} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                )}
                <span
                  style={{
                    fontSize: '14px',
                    fontWeight: 800,
                    color: 'var(--text-primary)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {previewItem.item?.title || previewItem.item?.fileName}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                {previewItem.item?.url && (
                  <a
                    href={previewItem.item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rs-btn rs-btn-sm rs-btn-primary"
                    style={{ textDecoration: 'none' }}
                  >
                    <ExternalLink size={13} />
                    <span>{isAr ? 'فتح في تبويب جديد' : 'Open'}</span>
                  </a>
                )}
                <button
                  type="button"
                  className="rs-btn rs-btn-icon-sm rs-btn-ghost"
                  onClick={() => setPreviewItem(null)}
                  aria-label={isAr ? 'إغلاق' : 'Close'}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {previewItem.type === 'pdf' ? (
              <iframe
                src={previewItem.item?.url}
                title={previewItem.item?.title || 'PDF preview'}
                style={{ width: '100%', height: '74vh', border: 'none', display: 'block', backgroundColor: '#ffffff' }}
              />
            ) : (
              <div style={{ backgroundColor: '#090d16', display: 'flex', justifyContent: 'center' }}>
                <img
                  src={previewItem.item?.url}
                  alt={previewItem.item?.title || 'Whiteboard'}
                  style={{ width: '100%', maxHeight: '76vh', objectFit: 'contain', display: 'block' }}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
