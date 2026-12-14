export function mapLesson(l) {
  return {
    id: l.id || l.uuid,
    uuid: l.id || l.uuid,
    courseId: l.courseId || '',
    title: l.titleEn || l.titleAr || l.title || '',
    titleAr: l.titleAr || l.title || '',
    descriptionAr: l.descriptionAr || l.description || '',
    unitAr: l.unitAr || l.courseTitleAr || l.subjectAr || '',
    courseTitleAr: l.courseTitleAr || '',
    subjectAr: l.subjectAr || l.subject || '',
    gradeAr: l.gradeAr || l.grade || '',
    classGroup: l.classGroup || '',
    mode: l.mode || 'audio',
    mediaType: l.mediaType || (l.mode === 'video' || l.mode === 'embed' ? 'video' : 'audio'),
    mediaDisk: l.mediaDisk || null,
    mediaStreamUrl: l.mediaStreamUrl || null,
    mediaOriginalName: l.mediaOriginalName || '',
    mediaSizeBytes: l.mediaSizeBytes || 0,
    embedUrl: l.embedUrl || '',
    videoUrl: l.videoUrl || l.embedUrl || l.mediaStreamUrl || '',
    isYoutube: Boolean(l.isYoutube),
    durationFormatted: l.durationFormatted || l.durationLabel || '00:00',
    durationSeconds: Number(l.durationSeconds || 0),
    recordedDate: (l.publishedAt || l.createdAt || '').slice(0, 10) || '',
    aiFeatures: l.aiFeatures || { speechToText: false, conceptGraph: false, chapterIndexing: false },
    chapters: Array.isArray(l.chapters) ? l.chapters : [],
    transcript: Array.isArray(l.transcript) ? l.transcript : [],
    aiExplanation: l.aiExplanation || null,
    aiSttJob: l.aiSttJob || null,
    aiAnalysisJob: l.aiAnalysisJob || null,
    notebookMindMap: l.notebookMindMap || null,
    lessonPdfs: Array.isArray(l.lessonPdfs) ? l.lessonPdfs : [],
    lessonImages: Array.isArray(l.lessonImages) ? l.lessonImages : [],
  };
}

export function lessonHasMedia(lesson) {
  if (!lesson) return false;
  return Boolean(lesson.mediaStreamUrl || lesson.embedUrl || lesson.videoUrl);
}

export function lessonHasAttachments(lesson) {
  if (!lesson) return false;
  return Boolean((lesson.lessonPdfs?.length || 0) > 0 || (lesson.lessonImages?.length || 0) > 0);
}

export function lessonHasAiSource(lesson) {
  return lessonHasMedia(lesson) || lessonHasAttachments(lesson);
}

export function countConceptNodes(node) {
  if (!node || typeof node !== 'object') return 0;
  const children = Array.isArray(node.children) ? node.children : [];
  return 1 + children.reduce((acc, child) => acc + countConceptNodes(child), 0);
}

export function formatBytesLabel(bytes) {
  const num = Number(bytes || 0);
  if (!num || num <= 0) return '';
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatSecondsToTimestamp(seconds) {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function parseTimestampToSeconds(input) {
  const raw = String(input || '').trim();
  if (!raw) return 0;
  if (/^\d+$/.test(raw)) return Math.max(0, parseInt(raw, 10));
  const parts = raw.split(':').map((p) => parseInt(p, 10));
  if (parts.some((n) => Number.isNaN(n) || n < 0)) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

const ALLOWED_EMBED_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'vimeo.com',
  'www.vimeo.com',
  'player.vimeo.com',
]);

export function getEmbedIframeSrc(url) {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return '';
  }

  if (parsed.protocol !== 'https:') return '';
  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_EMBED_HOSTS.has(host)) return '';

  if (host === 'youtu.be') {
    const id = parsed.pathname.replace(/^\/+/, '').split('/')[0];
    return /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? `https://www.youtube.com/embed/${id}` : '';
  }

  if (host.endsWith('youtube.com')) {
    const vParam = parsed.searchParams.get('v');
    if (vParam && /^[a-zA-Z0-9_-]{6,20}$/.test(vParam)) {
      return `https://www.youtube.com/embed/${vParam}`;
    }
    const pathMatch = parsed.pathname.match(/^\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{6,20})(?:\/|$)/i);
    if (pathMatch) {
      return `https://www.youtube.com/embed/${pathMatch[1]}`;
    }
    return '';
  }

  if (host.endsWith('vimeo.com')) {
    const pathMatch = parsed.pathname.match(/^\/(?:video\/)?(\d{5,15})(?:\/|$)/i);
    if (pathMatch) {
      return `https://player.vimeo.com/video/${pathMatch[1]}`;
    }
    return '';
  }

  return '';
}

export function isIframeEmbedUrl(url) {
  return getEmbedIframeSrc(url) !== '';
}

export function extractMediaDurationSeconds(file) {
  return new Promise((resolve) => {
    if (!(file instanceof File || file instanceof Blob)) {
      resolve(0);
      return;
    }
    const isVideo =
      file.type?.startsWith('video/') || /\.(mp4|webm|mov|ogv|mkv|avi)$/i.test(file.name || '');
    const el = document.createElement(isVideo ? 'video' : 'audio');
    const objectUrl = URL.createObjectURL(file);
    let settled = false;

    const cleanup = (val) => {
      if (settled) return;
      settled = true;
      URL.revokeObjectURL(objectUrl);
      el.removeAttribute('src');
      resolve(val);
    };

    const timer = setTimeout(() => cleanup(0), 6000);
    el.preload = 'metadata';
    el.onloadedmetadata = () => {
      clearTimeout(timer);
      const dur = Number.isFinite(el.duration) && el.duration > 0 ? Math.round(el.duration) : 0;
      cleanup(dur);
    };
    el.onerror = () => {
      clearTimeout(timer);
      cleanup(0);
    };
    el.src = objectUrl;
  });
}
