export const WEEKDAYS = [
  { key: 'saturday', labelAr: 'السبت', labelEn: 'Saturday' },
  { key: 'sunday', labelAr: 'الأحد', labelEn: 'Sunday' },
  { key: 'monday', labelAr: 'الاثنين', labelEn: 'Monday' },
  { key: 'tuesday', labelAr: 'الثلاثاء', labelEn: 'Tuesday' },
  { key: 'wednesday', labelAr: 'الأربعاء', labelEn: 'Wednesday' },
  { key: 'thursday', labelAr: 'الخميس', labelEn: 'Thursday' },
  { key: 'friday', labelAr: 'الجمعة', labelEn: 'Friday' },
];

export const STANDARD_CENTER_SLOTS = [
  { label: '10:00 ص - 12:00 م', startTime: '10:00', endTime: '12:00' },
  { label: '12:00 م - 02:00 م', startTime: '12:00', endTime: '14:00' },
  { label: '02:00 م - 04:00 م', startTime: '14:00', endTime: '16:00' },
  { label: '04:00 م - 06:00 م', startTime: '16:00', endTime: '18:00' },
  { label: '06:00 م - 08:00 م', startTime: '18:00', endTime: '20:00' },
  { label: '08:00 م - 10:00 م', startTime: '20:00', endTime: '22:00' },
];

export const GRADE_OPTIONS = [
  'الصف الأول الإعدادي',
  'الصف الثاني الإعدادي',
  'الصف الثالث الإعدادي',
  'الصف الأول الثانوي',
  'الصف الثاني الثانوي',
  'الصف الثالث الثانوي',
];

export function formatTimeTo12h(t24, isAr = true) {
  if (!t24 || typeof t24 !== 'string') return '';
  const parts = t24.split(':');
  if (parts.length < 2) return t24;
  const h = Number.parseInt(parts[0], 10);
  const m = Number.parseInt(parts[1], 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return t24;
  const isPm = h >= 12;
  const period = isAr ? (isPm ? 'م' : 'ص') : (isPm ? 'PM' : 'AM');
  const h12 = h % 12 || 12;
  const mStr = m < 10 ? `0${m}` : String(m);
  return `${h12}:${mStr} ${period}`;
}

const MONTHS_AR = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

const MONTHS_EN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatSessionDateShort(dateStr, isAr = true) {
  if (!dateStr || typeof dateStr !== 'string') return '';
  const parts = dateStr.split('-').map((n) => Number.parseInt(n, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return dateStr;
  const [, month, day] = parts;
  const monthLabel = isAr ? MONTHS_AR[month - 1] : MONTHS_EN[month - 1];
  return monthLabel ? `${day} ${monthLabel}` : dateStr;
}

export function formatSessionDateNumeric(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return '';
  const parts = dateStr.split('-').map((n) => Number.parseInt(n, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return dateStr;
  const [, month, day] = parts;
  return `${day}/${month}`;
}

export function formatExactTime(isoStr, isAr = true) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat(isAr ? 'ar-EG' : 'en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
}

export function formatExactDateTime(isoStr, isAr = true) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat(isAr ? 'ar-EG' : 'en-US', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(d);
}

export function formatDurationLabel(minutes, isAr = true) {
  if (minutes === null || minutes === undefined || Number.isNaN(Number(minutes))) return '';
  const mins = Math.max(0, Math.round(Number(minutes)));
  if (mins < 1) return isAr ? 'أقل من دقيقة' : '< 1m';
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hrs === 0) return isAr ? `${rem} د` : `${rem}m`;
  if (rem === 0) return isAr ? `${hrs} س` : `${hrs}h`;
  return isAr ? `${hrs} س ${rem} د` : `${hrs}h ${rem}m`;
}

export function generateScheduleSummary(sessions = [], isAr = true) {
  if (!Array.isArray(sessions) || sessions.length === 0) return '';
  const dayLabels = sessions.map((s) => {
    const found = WEEKDAYS.find((w) => w.key === s.day);
    return found ? (isAr ? found.labelAr : found.labelEn) : s.day;
  });
  const uniqueDays = Array.from(new Set(dayLabels));
  const firstSess = sessions[0];
  if (isAr) {
    return `${uniqueDays.join(' و')} من ${formatTimeTo12h(firstSess.startTime, true)} إلى ${formatTimeTo12h(firstSess.endTime, true)}`;
  }
  return `${uniqueDays.join(', ')} (${formatTimeTo12h(firstSess.startTime, false)} - ${formatTimeTo12h(firstSess.endTime, false)})`;
}

export function getSlotAvailabilityForSession(
  dayKey,
  hallName,
  currentSessionIdx,
  sessions = [],
  checkScheduleConflict,
  excludeGroupId = null,
  teacherHint = null
) {
  const dayObj = WEEKDAYS.find((w) => w.key === dayKey);
  const dayAr = dayObj?.labelAr || dayKey;

  return STANDARD_CENTER_SLOTS.map((slot) => {
    const extConflict = checkScheduleConflict
      ? checkScheduleConflict(
          {
            day: dayKey,
            dayAr,
            startTime: slot.startTime,
            endTime: slot.endTime,
            hall: hallName,
          },
          null,
          excludeGroupId,
          teacherHint
        )
      : { hasConflict: false };

    let internalConflict = false;
    let internalReason = '';
    sessions.forEach((otherSess, otherIdx) => {
      if (
        otherIdx !== currentSessionIdx &&
        otherSess.day === dayKey &&
        (otherSess.hall || '').trim() === (hallName || '').trim()
      ) {
        const overlap = slot.startTime < otherSess.endTime && slot.endTime > otherSess.startTime;
        if (overlap) {
          internalConflict = true;
          internalReason = `الحصة رقم ${otherIdx + 1} محجوزة في نفس التوقيت`;
        }
      }
    });

    const isAvailable = !extConflict?.hasConflict && !internalConflict;
    const conflictMsg = extConflict?.hasConflict
      ? extConflict.conflictingGroup
        ? `محجوز لـ «${extConflict.conflictingGroup.nameAr}»`
        : extConflict.messageAr || 'محجوز لمجموعة أخرى'
      : internalConflict
      ? internalReason
      : '';

    return {
      ...slot,
      isAvailable,
      conflictMsg,
    };
  });
}

export function computeSessionConflicts(
  sessions = [],
  checkScheduleConflict,
  excludeGroupId = null,
  teacherHint = null
) {
  return sessions.map((sess, idx) => {
    const dayObj = WEEKDAYS.find((w) => w.key === sess.day);
    const conflictResult = checkScheduleConflict
      ? checkScheduleConflict(
          {
            day: sess.day,
            dayAr: dayObj?.labelAr || sess.day,
            startTime: sess.startTime,
            endTime: sess.endTime,
            hall: sess.hall,
          },
          null,
          excludeGroupId,
          teacherHint
        )
      : { hasConflict: false };

    let internalConflict = false;
    let internalConflictMsg = '';
    sessions.forEach((otherSess, otherIdx) => {
      if (otherIdx !== idx && otherSess.day === sess.day) {
        const overlap = sess.startTime < otherSess.endTime && sess.endTime > otherSess.startTime;
        if (overlap) {
          const sameHall =
            (otherSess.hall || '').trim() !== '' &&
            (otherSess.hall || '').trim() === (sess.hall || '').trim();
          internalConflict = true;
          internalConflictMsg = sameHall
            ? `تعارض داخلي: يتطابق توقيت هذه الحصة مع الحصة رقم ${otherIdx + 1} في نفس القاعة!`
            : `تعارض داخلي: لا يمكن جدولة حصتين لنفس المجموعة في نفس التوقيت يوم ${dayObj?.labelAr || sess.day}!`;
        }
      }
    });

    const hasConflict = Boolean(conflictResult?.hasConflict || internalConflict);
    const messageAr = conflictResult?.hasConflict ? conflictResult.messageAr : internalConflictMsg;

    return {
      session: sess,
      dayLabel: dayObj?.labelAr || sess.day,
      hasConflict,
      messageAr,
    };
  });
}

export function playScannerBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const audioCtx = new AudioCtx();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.15);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.15);
  } catch {
    // AudioContext not permitted or unsupported
  }
}
