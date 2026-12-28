export const EGYPT_GOVERNORATES = [
  'القاهرة',
  'الجيزة',
  'الإسكندرية',
  'القليوبية',
  'الدقهلية',
  'الشرقية',
  'المنوفية',
  'الغربية',
  'البحيرة',
  'دمياط',
  'كفر الشيخ',
  'بورسعيد',
  'الإسماعيلية',
  'السويس',
  'الفيوم',
  'بني سويف',
  'المنيا',
  'أسيوط',
  'سوهاج',
  'قنا',
  'الأقصر',
  'أسوان',
];

export const STUDENT_STAGES = [
  {
    id: 'secondary',
    labelAr: 'المرحلة الثانوية',
    labelEn: 'Secondary',
    grades: [
      { value: '1st Secondary', labelAr: 'أولى ثانوي', labelEn: '1st Secondary' },
      { value: '2nd Secondary', labelAr: 'ثانية ثانوي', labelEn: '2nd Secondary' },
      { value: '3rd Secondary (Thanawya Amma)', labelAr: 'ثالثة ثانوي', labelEn: '3rd Secondary' },
    ],
  },
  {
    id: 'prep',
    labelAr: 'المرحلة الإعدادية',
    labelEn: 'Preparatory',
    grades: [
      { value: '1st Preparatory', labelAr: 'أولى إعدادي', labelEn: '1st Prep' },
      { value: '2nd Preparatory', labelAr: 'ثانية إعدادي', labelEn: '2nd Prep' },
      { value: '3rd Preparatory (Certificate)', labelAr: 'ثالثة إعدادي', labelEn: '3rd Prep' },
    ],
  },
  {
    id: 'primary',
    labelAr: 'المرحلة الابتدائية',
    labelEn: 'Primary',
    grades: [
      { value: '1st Primary', labelAr: 'أولى ابتدائي', labelEn: '1st Primary' },
      { value: '2nd Primary', labelAr: 'ثانية ابتدائي', labelEn: '2nd Primary' },
      { value: '3rd Primary', labelAr: 'ثالثة ابتدائي', labelEn: '3rd Primary' },
      { value: '4th Primary', labelAr: 'رابعة ابتدائي', labelEn: '4th Primary' },
      { value: '5th Primary', labelAr: 'خامسة ابتدائي', labelEn: '5th Primary' },
      { value: '6th Primary', labelAr: 'سادسة ابتدائي', labelEn: '6th Primary' },
    ],
  },
];

export const TEACHER_SUBJECTS = [
  { value: 'Biology', labelAr: 'الأحياء', labelEn: 'Biology' },
  { value: 'Physics', labelAr: 'الفيزياء', labelEn: 'Physics' },
  { value: 'Chemistry', labelAr: 'الكيمياء', labelEn: 'Chemistry' },
  { value: 'Mathematics', labelAr: 'الرياضيات', labelEn: 'Mathematics' },
  { value: 'Arabic', labelAr: 'اللغة العربية', labelEn: 'Arabic' },
  { value: 'English', labelAr: 'اللغة الإنجليزية', labelEn: 'English' },
];

export function getStageForGrade(grade) {
  if (!grade) return 'secondary';
  if (grade.includes('Primary')) return 'primary';
  if (grade.includes('Preparatory')) return 'prep';
  return 'secondary';
}

export function getTracksForGrade(grade, lang) {
  if (grade?.includes('Primary') || grade?.includes('Preparatory') || grade === '1st Secondary') {
    return [
      { value: 'عام', label: lang === 'ar' ? 'عام (المنهج الموحد)' : 'General' },
      { value: 'لغات', label: lang === 'ar' ? 'مدارس لغات وتجريبي' : 'Languages' },
      { value: 'أزهر', label: lang === 'ar' ? 'تعليم أزهري' : 'Al-Azhar' },
    ];
  }
  if (grade === '2nd Secondary') {
    return [
      { value: 'علمي', label: lang === 'ar' ? 'علمي' : 'Scientific' },
      { value: 'أدبي', label: lang === 'ar' ? 'أدبي' : 'Literary' },
      { value: 'علمي لغات', label: lang === 'ar' ? 'علمي لغات' : 'Scientific (Lang)' },
      { value: 'أدبي لغات', label: lang === 'ar' ? 'أدبي لغات' : 'Literary (Lang)' },
    ];
  }
  return [
    { value: 'علمي علوم', label: lang === 'ar' ? 'علمي علوم' : 'Biology Track' },
    { value: 'علمي رياضة', label: lang === 'ar' ? 'علمي رياضة' : 'Math Track' },
    { value: 'أدبي', label: lang === 'ar' ? 'أدبي' : 'Literary' },
    { value: 'علمي علوم لغات', label: lang === 'ar' ? 'علمي علوم لغات' : 'Biology (Lang)' },
    { value: 'علمي رياضة لغات', label: lang === 'ar' ? 'علمي رياضة لغات' : 'Math (Lang)' },
  ];
}

export function getGradeLabel(grade, lang) {
  for (const stage of STUDENT_STAGES) {
    const found = stage.grades.find((g) => g.value === grade);
    if (found) return lang === 'ar' ? found.labelAr : found.labelEn;
  }
  return grade || (lang === 'ar' ? 'ثالثة ثانوي' : '3rd Secondary');
}
