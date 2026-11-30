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

const CALENDAR_SVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;
const CLOCK_SVG = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`;
const PIN_SVG = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`;
const CHECK_SVG = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;

/**
 * Print a clean, rock-solid A4 Weekly Timetable via a hidden iframe.
 * Uses a fixed-layout HTML table (Day | Sessions | Notes) so that any amount of
 * sessions, long subject names, or long notes wraps cleanly and paginates properly
 * without ever clipping or breaking layout.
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

  const rowsHtml = DAYS_CONFIG.map((day, idx) => {
    const items = timetableByDay[day.key] || [];
    const notes = scheduleNotes[day.key] || [];

    const sessionsHtml = items.length
      ? `<div class="sessions-list">${items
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
            const locationText = isCenter && (item.centerName || item.hall)
              ? (item.centerName ? `${item.centerName}${item.hall ? ` — ${item.hall}` : ''}` : item.hall)
              : '';

            return `
              <div class="slot-card ${item.isCompleted ? 'is-completed' : ''}" style="border-${isAr ? 'right' : 'left'}: 4px solid ${escapeHtml(accent)};">
                <div class="slot-top">
                  <div class="slot-tags">
                    <span class="slot-badge" style="background:${escapeHtml(accent)};">${escapeHtml(badgeText)}</span>
                    ${item.subject ? `<span class="slot-subject">${escapeHtml(item.subject)}</span>` : ''}
                    ${
                      item.isCompleted
                        ? `<span class="slot-done-pill">${CHECK_SVG}<span>${isAr ? 'مكتملة' : 'Done'}</span></span>`
                        : ''
                    }
                  </div>
                  <span class="slot-time">${CLOCK_SVG}<span>${escapeHtml(timeRange)}</span></span>
                </div>
                ${item.title ? `<div class="slot-title">${escapeHtml(item.title)}</div>` : ''}
                ${
                  locationText
                    ? `<div class="slot-meta">${PIN_SVG}<span>${escapeHtml(locationText)}</span></div>`
                    : item.notes
                      ? `<div class="slot-notes">${escapeHtml(item.notes)}</div>`
                      : ''
                }
              </div>
            `;
          })
          .join('')}</div>`
      : `<div class="empty-day">${isAr ? 'يوم راحة ومراجعة حرة' : 'Rest & Free Revision'}</div>`;

    const notesHtml = notes.length
      ? `<div class="notes-list">${notes
          .map((n) => {
            const pr = NOTE_PRIORITIES[n.priority] || NOTE_PRIORITIES.medium;
            return `
              <div class="note-item ${n.isDone ? 'is-done' : ''}">
                <span class="note-dot" style="background:${escapeHtml(pr.color)};"></span>
                <span class="note-text">${escapeHtml(n.text)}</span>
              </div>
            `;
          })
          .join('')}</div>`
      : `<div class="empty-notes">—</div>`;

    const countLabel = isAr
      ? items.length === 0
        ? 'لا توجد جلسات'
        : items.length === 1
          ? 'جلسة واحدة'
          : items.length === 2
            ? 'جلستان'
            : `${items.length} جلسات`
      : `${items.length} ${items.length === 1 ? 'slot' : 'slots'}`;

    return `
      <tr class="day-row ${idx % 2 === 1 ? 'is-alt' : ''}">
        <td class="col-day">
          <div class="day-name">${escapeHtml(isAr ? day.ar : day.en)}</div>
          <div class="day-count ${items.length > 0 ? 'has-items' : ''}">${escapeHtml(countLabel)}</div>
        </td>
        <td class="col-sessions">${sessionsHtml}</td>
        <td class="col-notes">${notesHtml}</td>
      </tr>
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
      size: A4 portrait;
      margin: 10mm 9mm;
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
      color: #0F172A;
      font-family: 'Cairo', system-ui, -apple-system, 'Segoe UI', Tahoma, sans-serif;
      font-size: 11px;
      line-height: 1.45;
      direction: ${dir};
    }

    /* Top Banner */
    .print-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px 14px;
      padding: 13px 16px;
      background: linear-gradient(135deg, #06254E 0%, #0B3A6F 55%, #0284C7 100%);
      color: #FFFFFF;
      border-radius: 12px;
      margin-bottom: 12px;
    }
    .header-main {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
      flex: 1 1 240px;
    }
    .brand-title {
      font-size: 16px;
      font-weight: 900;
      margin: 0;
      display: flex;
      align-items: center;
      gap: 8px;
      line-height: 1.25;
    }
    .brand-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 30px;
      height: 30px;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.16);
      flex-shrink: 0;
    }
    .brand-sub {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      font-size: 10.5px;
      margin: 0;
      opacity: 0.94;
      font-weight: 600;
    }
    .student-badge {
      display: inline-block;
      background: rgba(255, 255, 255, 0.18);
      padding: 1px 8px;
      border-radius: 6px;
      font-weight: 800;
      max-width: 100%;
      overflow-wrap: anywhere;
    }

    /* Summary Stats */
    .stats-strip {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      flex-shrink: 0;
    }
    .stat-box {
      background: #FFFFFF;
      color: #06254E;
      border-radius: 9px;
      padding: 5px 10px;
      text-align: center;
      min-width: 68px;
    }
    .stat-val {
      font-size: 14px;
      font-weight: 900;
      color: #0284C7;
      line-height: 1.15;
    }
    .stat-lbl {
      font-size: 9px;
      font-weight: 700;
      color: #475569;
      white-space: nowrap;
    }

    /* Rock-Solid Fixed Table */
    .schedule-table {
      width: 100%;
      table-layout: fixed;
      border-collapse: separate;
      border-spacing: 0;
      border: 1.5px solid #CBD5E1;
      border-radius: 10px;
      overflow: hidden;
    }
    .schedule-table thead {
      display: table-header-group;
    }
    .schedule-table thead th {
      background: #06254E;
      color: #FFFFFF;
      font-size: 11px;
      font-weight: 800;
      padding: 8px 10px;
      text-align: ${isAr ? 'right' : 'left'};
      border-bottom: 2px solid #0284C7;
    }
    .schedule-table thead th.th-day {
      text-align: center;
    }
    .day-row {
      background: #FFFFFF;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .day-row.is-alt {
      background: #F8FAFC;
    }
    .day-row td {
      vertical-align: top;
      padding: 8px 9px;
      border-bottom: 1px solid #E2E8F0;
      overflow-wrap: anywhere;
      word-break: break-word;
    }
    .day-row:last-child td {
      border-bottom: none;
    }

    /* Column 1: Day */
    .col-day {
      text-align: center;
      vertical-align: middle !important;
      border-${isAr ? 'left' : 'right'}: 1px solid #E2E8F0;
      background: rgba(6, 37, 78, 0.03);
    }
    .day-name {
      font-size: 12.5px;
      font-weight: 900;
      color: #06254E;
      margin-bottom: 3px;
    }
    .day-count {
      display: inline-block;
      font-size: 9px;
      font-weight: 700;
      padding: 1px 7px;
      border-radius: 999px;
      background: #E2E8F0;
      color: #475569;
    }
    .day-count.has-items {
      background: #E0F2FE;
      color: #0369A1;
    }

    /* Column 2: Sessions */
    .col-sessions {
      border-${isAr ? 'left' : 'right'}: 1px solid #E2E8F0;
    }
    .sessions-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .slot-card {
      background: #FFFFFF;
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      padding: 6px 9px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .slot-card.is-completed {
      background: #F0FDF4;
      border-color: #BBF7D0;
    }
    .slot-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px 8px;
      margin-bottom: 3px;
    }
    .slot-tags {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 5px;
      min-width: 0;
    }
    .slot-badge {
      color: #FFFFFF;
      font-size: 8.5px;
      font-weight: 800;
      padding: 1.5px 6px;
      border-radius: 4px;
      white-space: nowrap;
    }
    .slot-subject {
      font-size: 10px;
      font-weight: 800;
      color: #0369A1;
      background: #F0F9FF;
      border: 1px solid #BAE6FD;
      padding: 1px 6px;
      border-radius: 4px;
      max-width: 100%;
      overflow-wrap: anywhere;
    }
    .slot-done-pill {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      font-size: 8.5px;
      font-weight: 800;
      color: #059669;
      background: #DCFCE7;
      padding: 1px 6px;
      border-radius: 4px;
      white-space: nowrap;
    }
    .slot-time {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 9.5px;
      font-weight: 800;
      color: #0F172A;
      background: #F1F5F9;
      padding: 1.5px 7px;
      border-radius: 5px;
      direction: ltr;
      white-space: nowrap;
      flex-shrink: 0;
    }
    .slot-title {
      font-size: 11px;
      font-weight: 800;
      color: #0F172A;
      line-height: 1.4;
      margin-top: 2px;
      overflow-wrap: anywhere;
      word-break: break-word;
    }
    .slot-meta {
      display: flex;
      align-items: flex-start;
      gap: 4px;
      font-size: 9.5px;
      color: #475569;
      font-weight: 600;
      margin-top: 3px;
      overflow-wrap: anywhere;
    }
    .slot-meta svg {
      flex-shrink: 0;
      margin-top: 2px;
      color: #0284C7;
    }
    .slot-notes {
      font-size: 9.5px;
      color: #64748B;
      margin-top: 3px;
      padding-top: 3px;
      border-top: 1px dashed #E2E8F0;
      overflow-wrap: anywhere;
      word-break: break-word;
    }
    .empty-day {
      font-size: 10px;
      font-weight: 700;
      color: #94A3B8;
      padding: 6px 4px;
      text-align: center;
      border: 1px dashed #CBD5E1;
      border-radius: 7px;
      background: #FFFFFF;
    }

    /* Column 3: Notes */
    .notes-list {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .note-item {
      display: flex;
      align-items: flex-start;
      gap: 5px;
      font-size: 9.5px;
      color: #334155;
      line-height: 1.4;
    }
    .note-item.is-done .note-text {
      text-decoration: line-through;
      color: #94A3B8;
    }
    .note-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      flex-shrink: 0;
      margin-top: 5px;
    }
    .note-text {
      min-width: 0;
      overflow-wrap: anywhere;
      word-break: break-word;
    }
    .empty-notes {
      text-align: center;
      color: #CBD5E1;
      font-weight: 700;
      padding: 6px 0;
    }

    /* Footer */
    .print-footer {
      margin-top: 10px;
      padding-top: 6px;
      border-top: 1px solid #E2E8F0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      font-size: 9px;
      color: #64748B;
      font-weight: 700;
    }
  </style>
</head>
<body>
  <div class="print-header">
    <div class="header-main">
      <h1 class="brand-title">
        <span class="brand-icon">${CALENDAR_SVG}</span>
        <span>${escapeHtml(isAr ? 'الجدول الأسبوعي وخطة المذاكرة — منصة متفوّق' : 'Weekly Study Timetable — Motafawweq')}</span>
      </h1>
      <p class="brand-sub">
        ${
          studentName
            ? `<span class="student-badge">${isAr ? 'الطالب:' : 'Student:'} ${escapeHtml(studentName)}</span>`
            : ''
        }
        <span>${escapeHtml(printDate)}</span>
      </p>
    </div>
    <div class="stats-strip">
      <div class="stat-box">
        <div class="stat-val">${stats.totalCenterSessions || 0}</div>
        <div class="stat-lbl">${isAr ? 'حصص السنتر' : 'Center'}</div>
      </div>
      <div class="stat-box">
        <div class="stat-val">${stats.totalStudySessions || 0}</div>
        <div class="stat-lbl">${isAr ? 'جلسات المذاكرة' : 'Self-Study'}</div>
      </div>
      <div class="stat-box">
        <div class="stat-val">${escapeHtml(studyHours.value)}</div>
        <div class="stat-lbl">${escapeHtml(studyHours.unit)}</div>
      </div>
      <div class="stat-box">
        <div class="stat-val">${stats.completionRate || 0}%</div>
        <div class="stat-lbl">${isAr ? 'نسبة الإنجاز' : 'Completion'}</div>
      </div>
    </div>
  </div>

  <table class="schedule-table">
    <colgroup>
      <col style="width: 15%;" />
      <col style="width: 63%;" />
      <col style="width: 22%;" />
    </colgroup>
    <thead>
      <tr>
        <th class="th-day">${isAr ? 'اليوم' : 'Day'}</th>
        <th>${isAr ? 'مواعيد الحصص وجلسات المذاكرة' : 'Classes & Study Sessions'}</th>
        <th>${isAr ? 'ملاحظات وتذكيرات' : 'Notes & Reminders'}</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <div class="print-footer">
    <span>${isAr ? 'منصة متفوّق للتعليم الذكي — جدول أسبوعي منظم' : 'Motafawweq Smart Learning Platform'}</span>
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
    }, 1000);
  };

  let printed = false;
  const triggerPrint = () => {
    if (printed) return;
    printed = true;
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      cleanup();
    }
  };

  // Wait for Cairo font to finish loading (with a 600ms safety fallback)
  if (doc.fonts?.ready) {
    doc.fonts.ready.then(() => window.setTimeout(triggerPrint, 100)).catch(triggerPrint);
  }
  window.setTimeout(triggerPrint, 600);
}
