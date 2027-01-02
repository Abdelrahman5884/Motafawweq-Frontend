/**
 * Motafawweq — Registration Form Live Assistant Bridge & Zero-Token Smart Parser
 *
 * Connects the global Platform Companion widget with RegisterPage cleanly via lightweight
 * window events (zero extra top-level React re-renders) and parses natural Egyptian Arabic /
 * MSA / English utterances directly into registration form fields in <5ms with 0 AI tokens!
 */

import { EGYPT_GOVERNORATES } from '../features/auth/register/registerOptions';

export const REGISTER_STATE_EVENT = 'motafawweq:register-state';
export const REGISTER_FILL_EVENT = 'motafawweq:register-fill';

let latestRegisterState = null;

export function getLatestRegisterState() {
  return latestRegisterState;
}

export function emitRegisterState(state) {
  latestRegisterState = state;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(REGISTER_STATE_EVENT, { detail: state }));
  }
}

export function clearRegisterState() {
  latestRegisterState = null;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(REGISTER_STATE_EVENT, { detail: null }));
  }
}

export function subscribeRegisterState(callback) {
  if (typeof window === 'undefined') return () => {};
  const handler = (e) => callback(e.detail ?? null);
  window.addEventListener(REGISTER_STATE_EVENT, handler);
  return () => window.removeEventListener(REGISTER_STATE_EVENT, handler);
}

export function emitRegisterFill(payload) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(REGISTER_FILL_EVENT, { detail: payload }));
}

export function subscribeRegisterFill(callback) {
  if (typeof window === 'undefined') return () => {};
  const handler = (e) => callback(e.detail || {});
  window.addEventListener(REGISTER_FILL_EVENT, handler);
  return () => window.removeEventListener(REGISTER_FILL_EVENT, handler);
}

/* ─────────────────────────── Normalization Helpers ─────────────────────────── */

function toWesternDigits(str) {
  return String(str || '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
}

function normAr(str) {
  return toWesternDigits(str)
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

const GRADE_MATCHERS = [
  { value: '3rd Secondary (Thanawya Amma)', labelAr: 'ثالثة ثانوي', labelEn: '3rd Secondary', keys: ['ثالثه ثانوي', 'تالته ثانوي', 'الثالث الثانوي', 'ثانويه عامه', 'تالته ثانوى', '3 ثانوي', '3rd secondary', 'thanawya', 'grade 12'] },
  { value: '2nd Secondary', labelAr: 'ثانية ثانوي', labelEn: '2nd Secondary', keys: ['ثانيه ثانوي', 'تانيه ثانوي', 'الثاني الثانوي', '2 ثانوي', '2nd secondary', 'grade 11'] },
  { value: '1st Secondary', labelAr: 'أولى ثانوي', labelEn: '1st Secondary', keys: ['اولي ثانوي', 'الاول الثانوي', '1 ثانوي', '1st secondary', 'grade 10'] },
  { value: '3rd Preparatory (Certificate)', labelAr: 'ثالثة إعدادي', labelEn: '3rd Prep', keys: ['ثالثه اعدادي', 'تالته اعدادي', 'الثالث الاعدادي', 'شهاده اعداديه', '3 اعدادي', '3rd prep', 'grade 9'] },
  { value: '2nd Preparatory', labelAr: 'ثانية إعدادي', labelEn: '2nd Prep', keys: ['ثانيه اعدادي', 'تانيه اعدادي', 'الثاني الاعدادي', '2 اعدادي', '2nd prep', 'grade 8'] },
  { value: '1st Preparatory', labelAr: 'أولى إعدادي', labelEn: '1st Prep', keys: ['اولي اعدادي', 'الاول الاعدادي', '1 اعدادي', '1st prep', 'grade 7'] },
  { value: '6th Primary', labelAr: 'سادسة ابتدائي', labelEn: '6th Primary', keys: ['سادسه ابتدائي', 'ساته ابتدائي', 'السادس الابتدائي', '6 ابتدائي', '6th primary', 'grade 6'] },
  { value: '5th Primary', labelAr: 'خامسة ابتدائي', labelEn: '5th Primary', keys: ['خامسه ابتدائي', 'الخامس الابتدائي', '5 ابتدائي', '5th primary', 'grade 5'] },
  { value: '4th Primary', labelAr: 'رابعة ابتدائي', labelEn: '4th Primary', keys: ['رابعه ابتدائي', 'الرابع الابتدائي', '4 ابتدائي', '4th primary', 'grade 4'] },
  { value: '3rd Primary', labelAr: 'ثالثة ابتدائي', labelEn: '3rd Primary', keys: ['ثالثه ابتدائي', 'تالته ابتدائي', 'الثالث الابتدائي', '3 ابتدائي', '3rd primary', 'grade 3'] },
  { value: '2nd Primary', labelAr: 'ثانية ابتدائي', labelEn: '2nd Primary', keys: ['ثانيه ابتدائي', 'تانيه ابتدائي', 'الثاني الابتدائي', '2 ابتدائي', '2nd primary', 'grade 2'] },
  { value: '1st Primary', labelAr: 'أولى ابتدائي', labelEn: '1st Primary', keys: ['اولي ابتدائي', 'الاول الابتدائي', '1 ابتدائي', '1st primary', 'grade 1'] },
];

const SUBJECT_MATCHERS = [
  { value: 'Biology', labelAr: 'الأحياء', keys: ['احياء', 'بيولوجي', 'biology'] },
  { value: 'Physics', labelAr: 'الفيزياء', keys: ['فيزياء', 'فزياء', 'فيزيكس', 'physics'] },
  { value: 'Chemistry', labelAr: 'الكيمياء', keys: ['كيمياء', 'كمياء', 'كيمستري', 'chemistry'] },
  { value: 'Mathematics', labelAr: 'الرياضيات', keys: ['رياضيات', 'رياضه', 'ماث', 'جبر', 'هندسه', 'تفاضل', 'math', 'mathematics'] },
  { value: 'Arabic', labelAr: 'اللغة العربية', keys: ['لغه عربيه', 'عربي', 'نحو', 'arabic'] },
  { value: 'English', labelAr: 'اللغة الإنجليزية', keys: ['لغه انجليزيه', 'انجليزي', 'انجلش', 'english'] },
];

const GOV_ALIASES = {
  القاهره: 'القاهرة',
  قاهره: 'القاهرة',
  cairo: 'القاهرة',
  الجيزه: 'الجيزة',
  جيزه: 'الجيزة',
  الدقي: 'الجيزة',
  المهندسين: 'الجيزة',
  اكتوبر: 'الجيزة',
  giza: 'الجيزة',
  الاسكندريه: 'الإسكندرية',
  اسكندريه: 'الإسكندرية',
  alexandria: 'الإسكندرية',
  alex: 'الإسكندرية',
  القليوبيه: 'القليوبية',
  بنها: 'القليوبية',
  شبرا: 'القليوبية',
  الدقهليه: 'الدقهلية',
  المنصوره: 'الدقهلية',
  منصوره: 'الدقهلية',
  الشرقيه: 'الشرقية',
  الزقازيق: 'الشرقية',
  المنوفيه: 'المنوفية',
  شبين: 'المنوفية',
  الغربيه: 'الغربية',
  طنطا: 'الغربية',
  البحيره: 'البحيرة',
  دمنهور: 'البحيرة',
  دمياط: 'دمياط',
  'كفر الشيخ': 'كفر الشيخ',
  بورسعيد: 'بورسعيد',
  الاسماعيليه: 'الإسماعيلية',
  اسماعيليه: 'الإسماعيلية',
  السويس: 'السويس',
  الفيوم: 'الفيوم',
  فيوم: 'الفيوم',
  'بني سويف': 'بني سويف',
  المنيا: 'المنيا',
  منيا: 'المنيا',
  اسيوط: 'أسيوط',
  سوهاج: 'سوهاج',
  قنا: 'قنا',
  الاقصر: 'الأقصر',
  اقصر: 'الأقصر',
  اسوان: 'أسوان',
};

export function resolveRoleValue(raw) {
  const n = normAr(raw);
  if (!n) return null;
  if (/(^|\s)(طالب|طالبه|student)(\s|$)/.test(n)) return 'student';
  if (/(^|\s)(معلم|معلمه|مدرس|مدرسه|استاذ|مستر|دكتور|teacher)(\s|$)/.test(n)) return 'teacher';
  if (/(^|\s)(ولي امر|ولي الامر|وليه امر|اب |ام |والد|والده|parent)(\s|$)/.test(n)) return 'parent';
  if (/(^|\s)(سنتر|السنتر|مركز تعليمي|اكاديميه|center)(\s|$)/.test(n)) return 'center';
  return null;
}

export function resolveGradeValue(raw) {
  const n = normAr(raw);
  if (!n) return null;
  for (const g of GRADE_MATCHERS) {
    if (normAr(g.value) === n || g.keys.some((k) => n.includes(k))) {
      return g.value;
    }
  }
  return null;
}

export function resolveTrackValue(raw, grade = '') {
  const n = normAr(raw);
  if (!n) return null;
  const g = String(grade || '');
  const isLower = g.includes('Primary') || g.includes('Preparatory') || g === '1st Secondary';
  const isSec2 = g === '2nd Secondary';

  if (n.includes('علمي علوم لغات') || (n.includes('علوم') && n.includes('لغات'))) return 'علمي علوم لغات';
  if (n.includes('علمي رياضه لغات') || (n.includes('رياضه') && n.includes('لغات'))) return 'علمي رياضة لغات';
  if (n.includes('علمي علوم') || n.includes('biology track')) return 'علمي علوم';
  if (n.includes('علمي رياضه') || n.includes('علمي رياضيات') || n.includes('math track')) return 'علمي رياضة';
  if (n.includes('علمي لغات')) return isSec2 ? 'علمي لغات' : 'علمي علوم لغات';
  if (n.includes('ادبي لغات')) return 'أدبي لغات';
  if (n.includes('ادبي') || n.includes('literary')) return 'أدبي';
  if (n.includes('علمي') || n.includes('scientific')) return isSec2 ? 'علمي' : 'علمي علوم';
  if (n.includes('ازهر') || n.includes('ازهري') || n.includes('azhar')) return 'أزهر';
  if (n.includes('لغات') || n.includes('تجريبي') || n.includes('languages')) return isLower ? 'لغات' : 'علمي علوم لغات';
  if (n.includes('عام') || n.includes('general')) return 'عام';
  return null;
}

export function resolveSubjectValue(raw) {
  const n = normAr(raw);
  if (!n) return null;
  for (const s of SUBJECT_MATCHERS) {
    if (normAr(s.value) === n || s.keys.some((k) => n.includes(k))) {
      return s.value;
    }
  }
  return null;
}

export function resolveGovernorateValue(raw) {
  const n = normAr(raw);
  if (!n) return null;
  for (const [alias, canonical] of Object.entries(GOV_ALIASES)) {
    if (n.includes(alias)) return canonical;
  }
  for (const gov of EGYPT_GOVERNORATES) {
    if (n.includes(normAr(gov))) return gov;
  }
  return null;
}

function cleanPhoneCandidate(raw) {
  const digits = toWesternDigits(raw).replace(/[^\d+]/g, '');
  if (/^\+?20(1[0125]\d{8})$/.test(digits)) {
    return `0${digits.replace(/^\+?20/, '')}`;
  }
  if (/^01[0125]\d{8}$/.test(digits)) return digits;
  if (/^\+?\d{10,15}$/.test(digits)) return digits;
  return null;
}

/**
 * Normalize arguments from Gemini Live's `fill_registration_form` tool into exact RegisterPage values.
 */
export function normalizeRegistrationToolArgs(args = {}, currentState = {}) {
  const fields = {};
  const nextGrade = args.grade ? resolveGradeValue(args.grade) || args.grade : currentState?.grade;

  if (args.role) {
    const r = resolveRoleValue(args.role) || (['student', 'teacher', 'parent', 'center'].includes(args.role) ? args.role : null);
    if (r) fields.role = r;
  }
  if (args.full_name || args.fullName) {
    const name = String(args.full_name || args.fullName).trim();
    if (name.length >= 2) fields.fullName = name;
  }
  if (args.contact_mode === 'phone' || args.contact_mode === 'email') {
    fields.contactMode = args.contact_mode;
  }
  if (args.phone) {
    const ph = cleanPhoneCandidate(args.phone) || toWesternDigits(args.phone).replace(/[\s\-()]+/g, '');
    if (ph) {
      fields.phone = ph;
      if (!fields.contactMode && !args.email) fields.contactMode = 'phone';
    }
  }
  if (args.email) {
    const em = String(args.email).trim().toLowerCase();
    if (em.includes('@')) {
      fields.email = em;
      if (!fields.contactMode && !args.phone) fields.contactMode = 'email';
    }
  }
  if (args.grade) {
    const g = resolveGradeValue(args.grade);
    if (g) fields.grade = g;
  }
  if (args.track) {
    const tr = resolveTrackValue(args.track, nextGrade);
    if (tr) fields.track = tr;
  }
  if (args.governorate) {
    const gov = resolveGovernorateValue(args.governorate) || String(args.governorate).trim();
    if (gov) fields.governorate = gov;
  }
  if (args.parent_phone || args.parentPhone) {
    const pph = cleanPhoneCandidate(args.parent_phone || args.parentPhone) || toWesternDigits(args.parent_phone || args.parentPhone).replace(/[\s\-()]+/g, '');
    if (pph) fields.parentPhone = pph;
  }
  if (args.subject) {
    const subj = resolveSubjectValue(args.subject);
    if (subj) fields.subject = subj;
  }
  if (args.center_name || args.centerName) {
    const cn = String(args.center_name || args.centerName).trim();
    if (cn.length >= 2) fields.centerName = cn;
  }
  if (args.student_code || args.studentCode) {
    const sc = toWesternDigits(String(args.student_code || args.studentCode)).trim().toUpperCase().replace(/\s+/g, '');
    if (sc) fields.studentCode = sc;
  }

  const validActions = ['next_step', 'prev_step', 'go_step_1', 'go_step_2', 'go_step_3', 'focus_password'];
  const action = validActions.includes(args.step_action) ? args.step_action : null;

  return { fields, action };
}

/**
 * Zero-Token Deterministic Registration Utterance Parser (<5ms, 0 AI tokens!).
 * Extracts role, full name, phone, parent phone, email, grade, track, governorate,
 * teacher subject, parent student code, center name, and wizard step commands.
 */
export function parseRegistrationUtterance(rawText, currentState = {}, lang = 'ar') {
  const original = String(rawText || '').trim();
  if (!original) return null;

  const isAr = lang !== 'en';
  const western = toWesternDigits(original);
  const norm = normAr(original);
  const fields = {};
  const filledLabelsAr = [];
  const filledLabelsEn = [];
  let action = null;

  // 1. Step navigation commands
  if (/^(التالي|كمل|اكمل|الخطوه اللي بعدها|الخطوه التاليه|الخطوه الاخيره|يلا كمل|بعده|next|continue|proceed)$/.test(norm)) {
    action = 'next_step';
  } else if (/^(رجوع|ارجع|الخطوه السابقه|السابق|back|previous)$/.test(norm)) {
    action = 'prev_step';
  } else if (/(?:بدل|غير|سجل|استخدم).*(?:ايميل|بريد)|switch to email|use email/.test(norm)) {
    fields.contactMode = 'email';
    filledLabelsAr.push('التسجيل بالبريد الإلكتروني');
    filledLabelsEn.push('Email sign-up mode');
  } else if (/(?:بدل|غير|سجل|استخدم).*(?:موبايل|تليفون|رقم)|switch to phone|use phone/.test(norm)) {
    fields.contactMode = 'phone';
    filledLabelsAr.push('التسجيل برقم الموبايل');
    filledLabelsEn.push('Phone sign-up mode');
  }

  // 2. Role detection
  const detectedRole = resolveRoleValue(norm);
  if (detectedRole && !norm.includes('كود الطالب') && !norm.includes('رقم ولي الامر')) {
    fields.role = detectedRole;
    const rMap = {
      student: ['طالب', 'Student'],
      teacher: ['معلم', 'Teacher'],
      parent: ['ولي أمر', 'Parent'],
      center: ['سنتر تعليمي', 'Learning Center'],
    };
    filledLabelsAr.push(`الدور: ${rMap[detectedRole][0]}`);
    filledLabelsEn.push(`Role: ${rMap[detectedRole][1]}`);
  }
  const activeRole = fields.role || currentState?.role || 'student';

  // 3. Email extraction
  const emailMatch = western.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  if (emailMatch) {
    fields.email = emailMatch[0].toLowerCase();
    if (!fields.contactMode) fields.contactMode = 'email';
    filledLabelsAr.push(`الإيميل: ${fields.email}`);
    filledLabelsEn.push(`Email: ${fields.email}`);
  }

  // 4. Phone & Parent Phone extraction
  const parentPhoneMatch = western.match(/(?:ولي\s*(?:ال)?[أاإ]مر|والد[ييه]?|بابا|ماما|parent\s*phone)\D*(\+?\d[\d\s\-()]{7,18}\d)/i);
  if (parentPhoneMatch) {
    const cleaned = cleanPhoneCandidate(parentPhoneMatch[1]);
    if (cleaned) {
      fields.parentPhone = cleaned;
      filledLabelsAr.push(`رقم ولي الأمر: ${cleaned}`);
      filledLabelsEn.push(`Parent phone: ${cleaned}`);
    }
  }

  const allPhoneMatches = [...western.matchAll(/(?:\+?20|0)1[0125](?:[\s-]?\d){8}/g)];
  for (const m of allPhoneMatches) {
    const cleaned = cleanPhoneCandidate(m[0]);
    if (cleaned && cleaned !== fields.parentPhone) {
      fields.phone = cleaned;
      if (!fields.contactMode && !fields.email) fields.contactMode = 'phone';
      filledLabelsAr.push(`رقم الموبايل: ${cleaned}`);
      filledLabelsEn.push(`Phone: ${cleaned}`);
      break;
    }
  }

  // 5. Student Link Code (for Parents)
  const codeMatch = western.match(/\b(STD-[A-Z0-9]{4,12})\b/i);
  if (codeMatch) {
    fields.studentCode = codeMatch[1].toUpperCase();
    filledLabelsAr.push(`كود الطالب: ${fields.studentCode}`);
    filledLabelsEn.push(`Student code: ${fields.studentCode}`);
  }

  // 6. Full Name extraction ("اسمي أحمد محمد ..." or "my name is ...")
  const namePatterns = [
    /(?:اسمي|اسمى|الاسم(?:\s+بالكامل)?)\s*(?:هو\s*)?[:-]?\s*([^\d@،,.]+?)(?=\s+(?:ورقم|رقم|وموبايل|موبايل|وتليفون|تليفون|وايميل|ايميل|وبريد|بريد|انا|طالب|معلم|مدرس|ولي|سنتر|تالته|ثالثه|تانيه|ثانيه|اولي|فيزياء|احياء|كيمياء|رياضيات|محافظه|من\s)|$)/i,
    /(?:my name is|name is|i am|i'm)\s+([a-zA-Z\u0600-\u06FF\s]{3,45}?)(?=\s+(?:and|phone|mobile|email|student|teacher|parent|center|grade|\d)|$)/i,
  ];
  for (const rx of namePatterns) {
    const m = western.match(rx);
    if (m && m[1]) {
      const candidate = m[1]
        .replace(/^(انا|أنا|طالب|معلم|مدرس|ولي أمر|سنتر)\s+/i, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (candidate.length >= 3 && candidate.length <= 60) {
        fields.fullName = candidate;
        filledLabelsAr.push(`الاسم: ${candidate}`);
        filledLabelsEn.push(`Name: ${candidate}`);
        break;
      }
    }
  }

  // 7. Center Name extraction
  const centerPatterns = [
    /(?:اسم السنتر|سنتر|اكاديميه|أكاديمية|مركز)\s*[:-]?\s*([^\d@،,.]{2,45}?)(?=\s+(?:في|فى|محافظه|بمحافظه|ورقم|رقم|وايميل)|$)/i,
  ];
  if (activeRole === 'center' || activeRole === 'teacher') {
    for (const rx of centerPatterns) {
      const m = western.match(rx);
      if (m && m[1]) {
        const cname = m[1].trim();
        if (cname.length >= 2 && !['تعليمي', 'جديد'].includes(normAr(cname))) {
          fields.centerName = cname;
          filledLabelsAr.push(`السنتر: ${cname}`);
          filledLabelsEn.push(`Center: ${cname}`);
          break;
        }
      }
    }
  }

  // 8. Grade & Track (Student)
  const detectedGrade = resolveGradeValue(norm);
  if (detectedGrade) {
    fields.grade = detectedGrade;
    const gm = GRADE_MATCHERS.find((x) => x.value === detectedGrade);
    filledLabelsAr.push(`الصف: ${gm ? gm.labelAr : detectedGrade}`);
    filledLabelsEn.push(`Grade: ${gm ? gm.labelEn : detectedGrade}`);
  }

  const detectedTrack = resolveTrackValue(norm, detectedGrade || currentState?.grade);
  if (detectedTrack && (activeRole === 'student' || detectedGrade)) {
    fields.track = detectedTrack;
    filledLabelsAr.push(`الشعبة: ${detectedTrack}`);
    filledLabelsEn.push(`Track: ${detectedTrack}`);
  }

  // 9. Teacher Subject
  if (activeRole === 'teacher') {
    const detectedSubject = resolveSubjectValue(norm);
    if (detectedSubject) {
      fields.subject = detectedSubject;
      const sm = SUBJECT_MATCHERS.find((x) => x.value === detectedSubject);
      filledLabelsAr.push(`المادة: ${sm ? sm.labelAr : detectedSubject}`);
      filledLabelsEn.push(`Subject: ${detectedSubject}`);
    }
  }

  // 10. Governorate
  const detectedGov = resolveGovernorateValue(norm);
  if (detectedGov) {
    fields.governorate = detectedGov;
    filledLabelsAr.push(`المحافظة: ${detectedGov}`);
    filledLabelsEn.push(`Governorate: ${detectedGov}`);
  }

  // 11. Password inquiry (guide privately — never fill passwords by voice/chat)
  if (/(كلمه المرور|الباسورد|باسورد|كلمه السر|password)/.test(norm) && Object.keys(fields).length === 0 && !action) {
    return {
      matched: true,
      fields: {},
      action: currentState?.step === 3 ? 'focus_password' : null,
      reply: isAr
        ? 'لحماية حسابك، اكتب كلمة المرور بنفسك في الخانة مباشرة: لازم تكون 10 حروف على الأقل، فيها حرف كبير (A) وحرف صغير (a) ورقم (0-9) ورمز خاص زي (@ أو ! أو #).'
        : 'For your security, type your password directly in the field: at least 10 characters with an uppercase letter, lowercase letter, number, and symbol (like @, !, or #).',
      filledLabels: [],
    };
  }

  // Did the user ALSO ask to continue right after dictating?
  if (!action && Object.keys(fields).length > 0 && /(?:وكمل|والتالي|الخطوه اللي بعدها|then next|and continue)/.test(norm)) {
    action = 'next_step';
  }

  if (Object.keys(fields).length === 0 && !action) {
    return null;
  }

  const filledLabels = isAr ? filledLabelsAr : filledLabelsEn;
  let reply = '';

  if (filledLabels.length > 0) {
    const joined = filledLabels.join(isAr ? '، ' : ', ');
    if (action === 'next_step') {
      reply = isAr
        ? `تم ملء (${joined}) ونقلتك للخطوة التالية!`
        : `Filled (${joined}) and moved to the next step!`;
    } else {
      // Suggest what's still missing on the current step!
      const mergedName = fields.fullName || currentState?.fullName || '';
      const mergedPhone = fields.phone || currentState?.phone || '';
      const mergedEmail = fields.email || currentState?.email || '';
      const curStep = currentState?.step || 1;

      if (curStep === 1) {
        if (!mergedName.trim()) {
          reply = isAr ? `تمام! سجلتلك (${joined}). قولي اسمك بالكامل عشان أكتبهولك.` : `Got it! Filled (${joined}). What's your full name?`;
        } else if (!mergedPhone.trim() && !mergedEmail.trim()) {
          reply = isAr ? `ممتاز! سجلتلك (${joined}). باقي بس رقم موبايلك أو إيميلك.` : `Great! Filled (${joined}). Now tell me your mobile number or email.`;
        } else {
          reply = isAr ? `ممتاز! مليتلك (${joined}). بيانات الخطوة الأولى جاهزة — قولي "التالي" أو اضغط التالي علشان نكمّل!` : `Awesome! Filled (${joined}). Step 1 is ready — say "Continue" or tap Continue!`;
        }
      } else if (curStep === 2) {
        reply = isAr ? `تمام! اخترتلك (${joined}). لو كل حاجة صح اضغط "الخطوة الأخيرة" أو قولي "التالي".` : `Done! Selected (${joined}). Say "Continue" or tap Final Step when ready.`;
      } else {
        reply = isAr ? `تمام! حدّثتلك (${joined}).` : `Updated (${joined})!`;
      }
    }
  } else if (action === 'next_step') {
    reply = isAr ? 'تمام، بنقلك للخطوة التالية!' : 'Moving to the next step!';
  } else if (action === 'prev_step') {
    reply = isAr ? 'رجعتك للخطوة السابقة.' : 'Returned to the previous step.';
  }

  return {
    matched: true,
    fields,
    action,
    reply,
    filledLabels,
  };
}
