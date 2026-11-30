import {
  DAYS_CONFIG,
  NOTE_PRIORITIES,
  formatTimeTo12h,
  formatStudyHoursValue,
} from './scheduleUtils';

const escapeHtml = (value = '') =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/**
 * Print a clean, color-accurate A4 Landscape Weekly Timetable via a hidden iframe
 * so browser chrome, sidebars, and modals never leak onto the printed page.
 */
export function printStudentWeeklySchedule({
  studentName = '',
  timetableByDay = {},
  scheduleNotes = {},
  stats = {},
  lang = 'ar',
}) {
  const isAr = lang === 'ar';
  const dir = isAr ? 'rtl' : 'ltr';
  const studyHours = formatStudyHoursValue(stats.totalStudyMinutes || 0, isAr);
  const printDate = new Date().toLocaleDateString(isAr ? 'ar-EG' : 'en-GB', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const columnsHtml = DAYS_CONFIG.map((day) => {
    const items = timetableByDay[day.key] || [];
    const notes = scheduleNotes[day.key] || [];

    const itemsHtml = items.length
      ? items
          .map((item) => {
            const isCenter = item.type === 'center';
            const accent = isCenter
              ? '#0284C7'
              : item.isCompleted
                ? '#059669'
                : item.color || '#7C3AED';
            const badgeText = isCenter
              ? (isAr ? 'حصة سنتر' : 'Center Class')
              : (isAr ? 'جلسة مذاكرة' : 'Self-Study');
            const timeRange = `${formatTimeTo12h(item.startTime, isAr)} — ${formatTimeTo12h(item.endTime, isAr)}`;

            return `
              <div class="slot-card ${item.isCompleted ? 'is-completed' : ''}" style="border-${isAr ? 'right' : 'left'}: 4.5px solid ${escapeHtml(accent)};">
                <div class="slot-header-row">
                  <span class="slot-badge" style="background:${escapeHtml(accent)};">${escapeHtml(badgeText)}</span>
                  <span class="slot-time">${escapeHtml(timeRange)}</span>
                </div>
                <div class="slot-title">${escapeHtml(item.title)}</div>
                <div class="slot-subject">${escapeHtml(item.subject)}</div>
                ${
                  isCenter && (item.centerName || item.hall)
                    ? `<div class="slot-location">
                        <span class="slot-loc-dot">📍</span>
                        <span>${escapeHtml(item.centerName ? `${item.centerName}${item.hall ? ` — ${item.hall}` : ''}` : item.hall)}</span>
                      </div>`
                    : item.notes
                      ? `<div class="slot-notes">${escapeHtml(item.notes)}</div>`
                      : ''
                }
                ${
                  item.isCompleted
                    ? `<div class="slot-status-done">✓ ${isAr ? 'تمت المذاكرة بنجاح' : 'Completed'}</div>`
                    : ''
                }
              </div>
            `;
          })
          .join('')
      : `
        <div class="empty-day-card">
          <div class="empty-day-icon">☕</div>
          <div class="empty-day-text">${isAr ? 'يوم راحة ومراجعة حرة' : 'Rest & Free Revision'}</div>
        </div>
      `;

    const notesHtml = notes.length
      ? `
        <div class="notes-container">
          <div class="notes-header">${isAr ? 'ملاحظات وتذكيرات' : 'Notes'} (${notes.length})</div>
          ${notes
            .map((n) => {
              const pr = NOTE_PRIORITIES[n.priority] || NOTE_PRIORITIES.medium;
              return `
                <div class="note-row ${n.isDone ? 'note-done' : ''}">
                  <span class="note-bullet" style="background:${pr.color};"></span>
                  <span class="note-text-content">${escapeHtml(n.text)}</span>
                </div>
              `;
            })
            .join('')}
        </div>
      `
      : '';

    return `
      <div class="day-column">
        <div class="day-col-header">
          <div class="day-title">${escapeHtml(isAr ? day.ar : day.en)}</div>
          <div class="day-counter-pill">${items.length} ${isAr ? (items.length === 1 ? 'جلسة' : 'جلسات') : 'slots'}</div>
        </div>
        <div class="day-col-content">
          ${itemsHtml}
          ${notesHtml}
        </div>
      </div>
    `;
  }).join('');

  const html = `<!doctype html>
<html lang="${isAr ? 'ar' : 'en'}" dir="${dir}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(isAr ? 'الجدول الأسبوعي — منصة متفوّق' : 'Weekly Schedule — Motafawweq')}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap" rel="stylesheet" />
  <style>
    @page {
      size: A4 landscape;
      margin: 8mm 7mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #FFFFFF;
      color: #0F172A;
      font-family: 'Cairo', system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif;
      font-size: 11px;
      line-height: 1.4;
      direction: ${dir};
    }

    /* Executive Top Header */
    .print-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 18px;
      background: linear-gradient(135deg, #06254E 0%, #0B3A6F 55%, #0284C7 100%);
      color: #FFFFFF;
      border-radius: 12px;
      margin-bottom: 10px;
      border: 1px solid #06254E;
    }
    .header-main {
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .brand-title {
      font-size: 17px;
      font-weight: 900;
      letter-spacing: -0.01em;
      margin: 0;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .brand-sub {
      font-size: 11.5px;
      opacity: 0.92;
      margin: 0;
      font-weight: 600;
    }
    .student-badge-line {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: rgba(255, 255, 255, 0.16);
      padding: 2px 9px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 700;
    }

    /* Summary Stats Grid */
    .stats-pills {
      display: flex;
      gap: 8px;
    }
    .stat-pill {
      background: #FFFFFF;
      color: #06254E;
      border-radius: 10px;
      padding: 5px 12px;
      text-align: center;
      min-width: 82px;
      border: 1px solid rgba(255, 255, 255, 0.4);
    }
    .stat-pill-val {
      font-size: 15px;
      font-weight: 900;
      color: #0284C7;
      line-height: 1.15;
    }
    .stat-pill-lbl {
      font-size: 9.5px;
      font-weight: 700;
      color: #475569;
      margin-top: 1px;
      white-space: nowrap;
    }

    /* Timetable 7-Day Grid */
    .timetable-grid {
      display: grid;
      grid-template-columns: repeat(7, minmax(0, 1fr));
      gap: 7px;
      align-items: stretch;
    }
    .day-column {
      border: 1.5px solid #CBD5E1;
      border-radius: 10px;
      background: #F8FAFC;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      min-width: 0;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .day-col-header {
      background: #06254E;
      color: #FFFFFF;
      padding: 7px 9px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
      font-weight: 800;
      border-bottom: 2px solid #0284C7;
    }
    .day-title {
      font-size: 12px;
      font-weight: 800;
    }
    .day-counter-pill {
      background: rgba(255, 255, 255, 0.22);
      padding: 1px 6px;
      border-radius: 6px;
      font-size: 9.5px;
      font-weight: 700;
    }
    .day-col-content {
      padding: 7px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      flex: 1;
    }

    /* Session Ticket Cards */
    .slot-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      padding: 7px 8px;
      min-width: 0;
      position: relative;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .slot-card.is-completed {
      background: #F0FDF4;
      border-color: #BBF7D0;
    }
    .slot-header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 4px;
      margin-bottom: 4px;
    }
    .slot-badge {
      color: #FFFFFF;
      font-size: 8.5px;
      font-weight: 800;
      padding: 2px 6px;
      border-radius: 4px;
      line-height: 1.2;
      white-space: nowrap;
    }
    .slot-time {
      font-size: 9px;
      font-weight: 800;
      color: #0F172A;
      direction: ltr;
      white-space: nowrap;
      font-family: inherit;
    }
    .slot-title {
      font-size: 10.5px;
      font-weight: 800;
      color: #0F172A;
      line-height: 1.35;
      margin: 2px 0;
      word-break: break-word;
    }
    .slot-subject {
      font-size: 9.5px;
      font-weight: 700;
      color: #0284C7;
      word-break: break-word;
    }
    .slot-location {
      display: flex;
      align-items: center;
      gap: 3px;
      font-size: 8.5px;
      color: #475569;
      font-weight: 600;
      margin-top: 3px;
      word-break: break-word;
    }
    .slot-loc-dot {
      font-size: 9px;
      flex-shrink: 0;
    }
    .slot-notes {
      font-size: 8.5px;
      color: #64748B;
      margin-top: 3px;
      font-style: italic;
      word-break: break-word;
    }
    .slot-status-done {
      font-size: 8.5px;
      color: #059669;
      font-weight: 800;
      margin-top: 4px;
      padding-top: 3px;
      border-top: 1px dashed #BBF7D0;
    }

    /* Empty Day Card */
    .empty-day-card {
      text-align: center;
      padding: 16px 6px;
      color: #94A3B8;
      background: #FFFFFF;
      border: 1px dashed #CBD5E1;
      border-radius: 8px;
      margin: auto 0;
    }
    .empty-day-icon {
      font-size: 16px;
      margin-bottom: 3px;
      opacity: 0.7;
    }
    .empty-day-text {
      font-size: 9.5px;
      font-weight: 700;
    }

    /* Notes Box */
    .notes-container {
      margin-top: auto;
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 7px;
      padding: 5px 6px;
    }
    .notes-header {
      font-size: 9px;
      font-weight: 800;
      color: #475569;
      margin-bottom: 4px;
      padding-bottom: 2px;
      border-bottom: 1px dashed #E2E8F0;
    }
    .note-row {
      display: flex;
      align-items: flex-start;
      gap: 4px;
      font-size: 8.5px;
      color: #334155;
      margin-bottom: 2.5px;
    }
    .note-row.note-done .note-text-content {
      text-decoration: line-through;
      color: #94A3B8;
    }
    .note-bullet {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      flex-shrink: 0;
      margin-top: 4px;
    }
    .note-text-content {
      word-break: break-word;
    }

    /* Bottom Footer */
    .print-footer {
      margin-top: 10px;
      padding-top: 6px;
      border-top: 1px solid #E2E8F0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 9px;
      color: #64748B;
      font-weight: 600;
    }
  </style>
</head>
<body>
  <div class="print-header">
    <div class="header-main">
      <h1 class="brand-title">
        <span>📖</span>
        <span>${escapeHtml(isAr ? 'الجدول الأسبوعي وخطة المذاكرة الذكية — منصة متفوّق' : 'Weekly Study Timetable — Motafawweq')}</span>
      </h1>
      <p class="brand-sub">
        ${
          studentName
            ? `<span class="student-badge-line">${isAr ? 'اسم الطالب:' : 'Student:'} ${escapeHtml(studentName)}</span>`
            : ''
        }
        <span>• ${escapeHtml(printDate)}</span>
      </p>
    </div>
    <div class="stats-pills">
      <div class="stat-pill">
        <div class="stat-pill-val">${stats.totalCenterSessions || 0}</div>
        <div class="stat-pill-lbl">${isAr ? 'حصص السنتر' : 'Center Classes'}</div>
      </div>
      <div class="stat-pill">
        <div class="stat-pill-val">${stats.totalStudySessions || 0}</div>
        <div class="stat-pill-lbl">${isAr ? 'جلسات المذاكرة' : 'Self-Study'}</div>
      </div>
      <div class="stat-pill">
        <div class="stat-pill-val">${escapeHtml(studyHours.value)}</div>
        <div class="stat-pill-lbl">${escapeHtml(studyHours.unit)}</div>
      </div>
      <div class="stat-pill">
        <div class="stat-pill-val">${stats.completionRate || 0}%</div>
        <div class="stat-pill-lbl">${isAr ? 'نسبة الإنجاز' : 'Completion'}</div>
      </div>
    </div>
  </div>

  <div class="timetable-grid">${columnsHtml}</div>

  <div class="print-footer">
    <span>${isAr ? 'منصة متفوّق للتعليم الذكي • خطتك للتفوق والدرجة النهائية' : 'Motafawweq Smart Learning Platform'}</span>
    <span>${escapeHtml(printDate)}</span>
  </div>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const cleanup = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
    }, 800);
  };

  window.setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      cleanup();
    }
  }, 260);
}
