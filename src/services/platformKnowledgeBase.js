/**
 * Motafawweq — Complete Zero-Token Platform Knowledge Base
 *
 * Memorizes every real feature, role, pricing plan, payment method, registration step,
 * and workflow across Motafawweq so the Platform Companion can explain the entire platform
 * instantaneously in <3ms with ZERO AI tokens and ZERO network calls.
 *
 * Also serves as the instant backing store for the `get_platform_info` tool during
 * live voice conversations, keeping system prompts ultra-compact and token-efficient.
 */

function normalizeQuery(text) {
  return String(text || '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[؟?!،,.]/g, ' ')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function hasAny(haystack, needles) {
  return needles.some((n) => n && haystack.includes(n));
}

const AUDIO_VER = '?v=2';

export const STATIC_AUDIO_MANIFEST = {
  welcome: {
    ar: {
      female: `/audio/companion/welcome-ar-female.mp3${AUDIO_VER}`,
      male: `/audio/companion/welcome-ar-male.mp3${AUDIO_VER}`,
    },
    en: {
      female: `/audio/companion/welcome-en-female.mp3${AUDIO_VER}`,
      male: `/audio/companion/welcome-en-male.mp3${AUDIO_VER}`,
    },
  },
  welcome_student: {
    ar: {
      female: `/audio/companion/welcome-student-ar-female.mp3${AUDIO_VER}`,
      male: `/audio/companion/welcome-student-ar-male.mp3${AUDIO_VER}`,
    },
  },
  welcome_teacher: {
    ar: {
      female: `/audio/companion/welcome-teacher-ar-female.mp3${AUDIO_VER}`,
      male: `/audio/companion/welcome-teacher-ar-male.mp3${AUDIO_VER}`,
    },
  },
  welcome_center: {
    ar: {
      female: `/audio/companion/welcome-center-ar-female.mp3${AUDIO_VER}`,
      male: `/audio/companion/welcome-center-ar-male.mp3${AUDIO_VER}`,
    },
  },
  welcome_parent: {
    ar: {
      female: `/audio/companion/welcome-parent-ar-female.mp3${AUDIO_VER}`,
      male: `/audio/companion/welcome-parent-ar-male.mp3${AUDIO_VER}`,
    },
  },
  register_step1: {
    ar: {
      female: `/audio/companion/register-step1-ar-female.mp3${AUDIO_VER}`,
      male: `/audio/companion/register-step1-ar-male.mp3${AUDIO_VER}`,
    },
    en: {
      female: `/audio/companion/register-step1-en-female.mp3${AUDIO_VER}`,
      male: `/audio/companion/register-step1-en-male.mp3${AUDIO_VER}`,
    },
  },
  register_step2: {
    ar: {
      female: `/audio/companion/register-step2-ar-female.mp3${AUDIO_VER}`,
      male: `/audio/companion/register-step2-ar-male.mp3${AUDIO_VER}`,
    },
  },
  register_step3: {
    ar: {
      female: `/audio/companion/register-step3-ar-female.mp3${AUDIO_VER}`,
      male: `/audio/companion/register-step3-ar-male.mp3${AUDIO_VER}`,
    },
  },
  overview: {
    ar: {
      female: `/audio/companion/overview-ar-female.mp3${AUDIO_VER}`,
      male: `/audio/companion/overview-ar-male.mp3${AUDIO_VER}`,
    },
  },
  pricing: {
    ar: {
      female: `/audio/companion/pricing-ar-female.mp3${AUDIO_VER}`,
      male: `/audio/companion/pricing-ar-male.mp3${AUDIO_VER}`,
    },
  },
  student: {
    ar: {
      female: `/audio/companion/student-ar-female.mp3${AUDIO_VER}`,
      male: `/audio/companion/student-ar-male.mp3${AUDIO_VER}`,
    },
  },
  teacher: {
    ar: {
      female: `/audio/companion/teacher-ar-female.mp3${AUDIO_VER}`,
      male: `/audio/companion/teacher-ar-male.mp3${AUDIO_VER}`,
    },
  },
  parent: {
    ar: {
      female: `/audio/companion/parent-ar-female.mp3${AUDIO_VER}`,
      male: `/audio/companion/parent-ar-male.mp3${AUDIO_VER}`,
    },
  },
  center: {
    ar: {
      female: `/audio/companion/center-ar-female.mp3${AUDIO_VER}`,
      male: `/audio/companion/center-ar-male.mp3${AUDIO_VER}`,
    },
  },
};

export function getStaticAudioUrl(clipKey, lang = 'ar', voiceGender = 'female') {
  const entry = STATIC_AUDIO_MANIFEST[clipKey];
  if (!entry) return null;
  const langKey = lang === 'en' ? 'en' : 'ar';
  const genderKey = voiceGender === 'male' ? 'male' : 'female';
  return entry[langKey]?.[genderKey] || entry[langKey]?.female || null;
}

export const PLATFORM_KNOWLEDGE = {
  overview: {
    id: 'overview',
    audioKey: 'overview',
    titleAr: 'عن منصة متفوّق',
    titleEn: 'About Motafawweq',
    replyAr:
      'منصة متفوّق هي منصة تعليمية متكاملة لكل المراحل الدراسية في مصر (ابتدائي، إعدادي، وثانوي — عام ولغات وأزهر)، وتعمل مباشرة من المتصفح على الموبايل وتابلت الوزارة والكمبيوتر بدون تحميل برامج. تجمع 4 بوابات متكاملة: بوابة الطالب (حصص، ملخصات، امتحانات بابل شيت، محاضرات ذكية بالذكاء الاصطناعي، جدول مذاكرة، دوري المتفوقين وشهادات QR)، وبوابة المعلم (استوديو حصص، مقررات، امتحانات وواجبات بتصحيح تلقائي، مجموعات، أرباح)، وبوابة ولي الأمر المجانية لمتابعة الحضور والدرجات، وبوابة السنتر التعليمي لإدارة القاعات والباركود والحسابات.',
    replyEn:
      'Motafawweq is an all-in-one Egyptian educational platform for Primary, Preparatory, and Secondary stages (General, Languages, and Al-Azhar). It runs directly in any browser on phones, school tablets, and desktops with no app download. It unites 4 portals: Students (organized lessons, Ministry curricula, instant bubble-sheet exams, AI Smart Lectures, leagues & QR certificates), Teachers (courses, recording studio, auto-graded exams & homework, cohorts & financials), Parents (free attendance & grade tracking), and Learning Centers (halls, QR gate check-in & commission splits).',
    actionUrl: '/features',
    actionLabelAr: 'استكشف المميزات',
    actionLabelEn: 'Explore Features',
    suggestionsAr: ['جولة الطالب', 'جولة المعلم', 'جولة السنتر', 'جولة ولي الأمر'],
    suggestionsEn: ['Student tour', 'Teacher tour', 'Center tour', 'Parent tour'],
  },
  admin: {
    id: 'admin',
    audioKey: 'overview',
    titleAr: 'بوابة إدارة المنصة (السوبر أدمن)',
    titleEn: 'Admin Executive Portal',
    replyAr:
      'لوحة السوبر أدمن بتديك إدارة شاملة لمنصة متفوّق: متابعة المستخدمين وطلبات التوثيق المعلقة، مراجعة المقررات، إدارة مناهج وزارة التربية والتعليم، الباقات والماليات والاشتراكات، أبطال ودوري الجمهورية، نشر الإعلانات العامة، وحضور البوابات وسجلات الأمان.',
    replyEn:
      'The Admin Executive Portal gives complete oversight of Motafawweq: user management and verification approvals, course moderation, official Ministry curricula, plans & financials, Republic League champions, platform announcements, gate attendance, and security logs.',
    actionUrl: '/admin/dashboard',
    actionLabelAr: 'لوحة الإدارة',
    actionLabelEn: 'Admin Dashboard',
    suggestionsAr: ['قولي ملخص إحصائيات المنصة', 'افتح الإشعارات'],
    suggestionsEn: ['Platform summary', 'Open notifications'],
  },
  student: {
    id: 'student',
    audioKey: 'student',
    titleAr: 'مميزات الطالب على متفوّق',
    titleEn: 'Student Features',
    replyAr:
      'الطالب على متفوّق بيستمتع بكل أدوات التفوق في مكان واحد: مقررات المعلمين ومناهج وزارة التربية والتعليم منظمة بالوحدات، امتحانات بابل شيت بتصحيح فوري مع بنك أخطاء وتشخيص نقاط الضعف، واجبات وجدول مذاكرة أسبوعي ومجموعات بكود حضور QR، تحويل المحاضرات (صوت أو فيديو أو PDF) إلى ملخصات وخرائط ذهنية وكويزات بالذكاء الاصطناعي، بالإضافة لدوري المتفوّقين ونقاط XP وأوسمة وشهادات معتمدة بكود QR.',
    replyEn:
      'Students get organized teacher courses and official Egyptian Ministry curricula by unit, instant-graded bubble-sheet exams with a Mistake Bank and Weak Areas Hub, homework and weekly study schedules, study groups with QR attendance passes, AI Smart Lecture conversion (audio/video/PDF into summaries, mind maps & quizzes), plus XP streaks, Honors Leagues, and QR-verified certificates.',
    actionUrl: '/features',
    actionLabelAr: 'شاهد بوابة الطالب',
    actionLabelEn: 'View Student Tools',
    suggestionsAr: ['باقات الطالب والأسعار', 'إيه هي المحاضرة الذكية؟', 'سجّل كطالب دلوقتي'],
    suggestionsEn: ['Student plans & pricing', 'What is Smart Lecture?', 'Sign up as Student'],
  },
  teacher: {
    id: 'teacher',
    audioKey: 'teacher',
    titleAr: 'مميزات المعلم على متفوّق',
    titleEn: 'Teacher Features',
    replyAr:
      'المعلم على متفوّق يقدر ينشئ مقرراته ويرفع أو يسجّل حصصه من الاستوديو مع توليد فصول وملخصات وخرائط ذهنية، يعمل امتحانات إلكترونية بأسئلة وبنك أسئلة وتصحيح تلقائي وواجبات منزلية، يدير مجموعات السنتر والأونلاين بأكواد انضمام وباركود حضور، يتابع رادار الطلاب المتعثرين، وينظّم مدفوعاته المباشرة وأرباحه وحسابات السحب بسهولة.',
    replyEn:
      'Teachers can build structured courses, record or upload studio lessons with AI chapters and summaries, run auto-graded online exams and homework, manage center & online study groups with join codes and QR attendance, monitor at-risk students, issue QR certificates, and track direct payments and earnings in one ledger.',
    actionUrl: '/features',
    actionLabelAr: 'شاهد بوابة المعلم',
    actionLabelEn: 'View Teacher Tools',
    suggestionsAr: ['باقات المعلم والأسعار', 'سجّل كمعلم دلوقتي', 'سوق المعلمين'],
    suggestionsEn: ['Teacher plans & pricing', 'Sign up as Teacher', 'Browse Marketplace'],
  },
  parent: {
    id: 'parent',
    audioKey: 'parent',
    titleAr: 'مميزات ولي الأمر على متفوّق',
    titleEn: 'Parent Portal Features',
    replyAr:
      'بوابة ولي الأمر مجانية 100%! كل اللي تحتاجه هو كود الطالب (موجود داخل إعدادات حساب ابنك بصيغة STD-XXXXXX) علشان تربط ابنك أو أكثر من ابن في حساب واحد، وتتابع حضورهم وغيابهم لحظة بلحظة، ودرجاتهم في الامتحانات والواجبات، وتبعت استفسارات مباشرة للمعلم أو السنتر.',
    replyEn:
      'The Parent Portal is 100% free! Just use your child’s Student Link Code (found in their Account Settings as STD-XXXXXX) to link one or multiple children in a single account, monitor live attendance and absence alerts, view exam scores and homework, and message teachers or centers directly.',
    actionUrl: '/register',
    actionLabelAr: 'سجّل كولي أمر مجاناً',
    actionLabelEn: 'Sign Up Free as Parent',
    suggestionsAr: ['أجيب كود الطالب منين؟', 'سجّل حساب جديد', 'إيه مميزات المنصة؟'],
    suggestionsEn: ['Where is the student code?', 'Create account', 'Platform overview'],
  },
  center: {
    id: 'center',
    audioKey: 'center',
    titleAr: 'مميزات السنتر التعليمي على متفوّق',
    titleEn: 'Learning Center Features',
    replyAr:
      'متفوّق بتحول إدارة السنتر بالكامل لنظام رقمي ذكي: إدارة الفروع والقاعات مع منع تعارض المواعيد تلقائياً، تسجيل حضور الطلاب على البوابة بمسح الباركود في ثوانٍ مع إشعار فوري لولي الأمر، إدارة المدرسين والمساعدين والمجموعات والامتحانات والواجبات، وحساب تلقائي لنسب أرباح السنتر والمدرسين وتسوية الخزينة اليومية.',
    replyEn:
      'Learning Centers get multi-branch and classroom scheduling with automatic clash prevention, rapid QR/Barcode gate check-in with instant parent notifications, coordinated teacher/assistant rosters and synced group exams/homework, plus automated commission splits and daily cash reconciliation.',
    actionUrl: '/pricing',
    actionLabelAr: 'باقات السناتر',
    actionLabelEn: 'Center Plans',
    suggestionsAr: ['باقات السنتر والأسعار', 'سجّل سنتر جديد', 'طرق الدفع'],
    suggestionsEn: ['Center pricing', 'Register a Center', 'Payment methods'],
  },
  pricing: {
    id: 'pricing',
    audioKey: 'pricing',
    titleAr: 'الباقات والأسعار على متفوّق',
    titleEn: 'Plans & Pricing',
    replyAr:
      'كل دور في متفوّق يبدأ بباقة مجانية دائمة! • الطالب: مجاني (كل الحصص والواجبات والجدول والدوري والشهادات)، بلس 75 ج.م/شهر (150 وحدة ذكاء اصطناعي)، برو 149 ج.م/شهر (300 وحدة + بنك أخطاء متقدم). • المعلم: مجاني (كورس، 3 حصص، مجموعة 50 طالب)، بلس 199 ج.م/شهر (حتى 12 مجموعة + 150 وحدة AI + امتحانات وواجبات وماليات)، برو 299 ج.م/شهر (مجموعات مفتوحة + 300 وحدة AI). • السنتر: مجاني (100 مستخدم، 3 مدرسين، قاعتين)، بلس 200 ج.م/شهر (500 مستخدم، 12 مدرس، 8 قاعات + باركود وتسويات)، برو 400 ج.م/شهر (مفتوح + واتساب وهوية خاصة). • ولي الأمر: مجاني بالكامل!',
    replyEn:
      'Every role starts with a Forever Free plan! • Student: Free (lessons, homework, schedule, leagues, certificates), Plus 75 EGP/mo (150 AI credits), Pro 149 EGP/mo (300 AI credits). • Teacher: Free (1 course, 3 lessons, 1 group up to 50 students), Plus 199 EGP/mo (12 groups + 150 AI credits + exams/homework/financials), Pro 299 EGP/mo (unlimited groups + 300 AI credits). • Center: Free (100 users, 3 teachers, 2 halls), Plus 200 EGP/mo (500 users, 8 halls, QR gate & splits), Pro 400 EGP/mo (unlimited + WhatsApp & white-label). • Parents: 100% Free!',
    actionUrl: '/pricing',
    actionLabelAr: 'افتح صفحة الأسعار',
    actionLabelEn: 'View Pricing Page',
    suggestionsAr: ['إيه طرق الدفع المتاحة؟', 'سجّل حساب مجاني', 'مميزات الطالب'],
    suggestionsEn: ['Payment methods', 'Create free account', 'Student features'],
  },
  payments: {
    id: 'payments',
    audioKey: null,
    titleAr: 'طرق الدفع في مصر',
    titleEn: 'Egyptian Payment Methods',
    replyAr:
      'منصة متفوّق بتدعم كل طرق الدفع السهلة في مصر: إنستاباي (InstaPay)، المحافظ الإلكترونية (فودافون كاش، أورانج كاش، اتصالات كاش، WE Pay)، فوري (Fawry)، والبطاقات البنكية وكروت ميزة. وتقدر تغيّر باقتك أو تلغيها في أي وقت بدون أي التزام.',
    replyEn:
      'Motafawweq supports all major Egyptian payment methods: InstaPay, mobile wallets (Vodafone, Orange, Etisalat Cash & WE Pay), Fawry, and bank/Meeza cards. You can upgrade or cancel anytime with no lock-in.',
    actionUrl: '/pricing',
    actionLabelAr: 'عرض الباقات',
    actionLabelEn: 'View Plans',
    suggestionsAr: ['الباقات والأسعار', 'سجّل حساب مجاني'],
    suggestionsEn: ['Plans & pricing', 'Create free account'],
  },
  registration: {
    id: 'registration',
    audioKey: 'register_step1',
    titleAr: 'طريقة إنشاء حساب جديد',
    titleEn: 'How to Register',
    replyAr:
      'التسجيل على متفوّق بياخد أقل من دقيقة في 3 خطوات بس! 1) اختار دورك (طالب، معلم، ولي أمر، أو سنتر) واكتب اسمك ورقم موبايلك أو إيميلك — واحد بس يكفي! 2) اختار مرحلتك وصفك وشعبتك (أو مادتك لو معلم، أو كود الطالب لو ولي أمر، أو اسم السنتر والمحافظة). 3) اكتب كلمة مرور قوية (10 حروف فيها حرف كبير وصغير ورقم ورمز). ولو فتحت صفحة التسجيل أنا هملاك البيانات معاك خطوة بخطوة!',
    replyEn:
      'Signing up takes under a minute in 3 easy steps: 1) Pick your role (Student, Teacher, Parent, or Center) and enter your name plus either your mobile number or email. 2) Select your grade & track (or subject for teachers, student code for parents, center name & governorate for centers). 3) Set a strong password (10+ chars with upper, lower, number, and symbol). Open the Register page and I will fill it out with you!',
    actionUrl: '/register',
    actionLabelAr: 'ابدأ التسجيل الآن',
    actionLabelEn: 'Start Registration',
    suggestionsAr: ['افتح صفحة التسجيل', 'الباقات والأسعار', 'أجيب كود الطالب منين؟'],
    suggestionsEn: ['Open Register page', 'Plans & pricing', 'Where is student code?'],
  },
  smart_lecture: {
    id: 'smart_lecture',
    audioKey: null,
    titleAr: 'المحاضرة الذكية بالذكاء الاصطناعي',
    titleEn: 'AI Smart Lecture Converter',
    replyAr:
      'ميزة المحاضرة الذكية بتخليك ترفع أي تسجيل صوتي أو فيديو أو ملف PDF للدرس، والذكاء الاصطناعي يحوله في دقائق لملخص منظم، وخريطة ذهنية تفاعلية، وأسئلة تدريبية وبطاقات مراجعة، وتتحفظ في أرشيف محاضراتك المحولة للمراجعة السريعة قبل الامتحان.',
    replyEn:
      'Smart Lecture lets you upload any audio, video, or PDF lecture and automatically turns it into structured notes, an interactive mind map, practice quizzes, and flashcards saved in your Converted Lectures archive.',
    actionUrl: '/features',
    actionLabelAr: 'تعرّف على المميزات',
    actionLabelEn: 'Explore Features',
    suggestionsAr: ['باقات الطالب والأسعار', 'مميزات الطالب', 'سجّل حساب جديد'],
    suggestionsEn: ['Student plans', 'Student features', 'Create account'],
  },
  certificates: {
    id: 'certificates',
    audioKey: null,
    titleAr: 'الشهادات المعتمدة والتحقق بـ QR',
    titleEn: 'QR-Verified Certificates',
    replyAr:
      'كل شهادة إتمام أو تفوق بتصدر على منصة متفوّق بتحمل رقم تسلسلي فريد وكود QR. أي شخص أو ولي أمر يقدر يتحقق من صحة الشهادة فوراً من صفحة التحقق من الشهادات (/verify) بالرقم التسلسلي أو مسح الكود.',
    replyEn:
      'Every completion or honors certificate issued on Motafawweq includes a unique serial number and QR code that anyone can verify instantly at the Certificate Verification page (/verify).',
    actionUrl: '/verify',
    actionLabelAr: 'التحقق من شهادة',
    actionLabelEn: 'Verify Certificate',
    suggestionsAr: ['افتح صفحة التحقق', 'مميزات الطالب'],
    suggestionsEn: ['Open Verification', 'Student features'],
  },
  marketplace: {
    id: 'marketplace',
    audioKey: null,
    titleAr: 'سوق المعلمين والمقررات',
    titleEn: 'Teachers & Courses Marketplace',
    replyAr:
      'في سوق المعلمين والمقررات تقدر تتصفح أشهر المدرسين والكورسات لكل المراحل والمواد في مصر، تفلتر بالمادة أو الصف الدراسي، وتشوف تفاصيل المقرر وتنضم فوراً.',
    replyEn:
      'In the Marketplace you can browse top Egyptian teachers and courses, filter by subject or grade level, inspect course details, and enroll right away.',
    actionUrl: '/marketplace',
    actionLabelAr: 'تصفّح سوق المعلمين',
    actionLabelEn: 'Open Marketplace',
    suggestionsAr: ['افتح سوق المعلمين', 'سجّل حساب جديد'],
    suggestionsEn: ['Open Marketplace', 'Create account'],
  },
  devices: {
    id: 'devices',
    audioKey: null,
    titleAr: 'الأجهزة المدعومة وتابلت الوزارة',
    titleEn: 'Supported Devices & Tablets',
    replyAr:
      'أيوة! منصة متفوّق مصممة لتعمل بسلاسة تامة مباشرة من المتصفح على الموبايل (أندرويد وآيفون)، وتابلت وزارة التربية والتعليم، والكمبيوتر واللابتوب، وبتدعم الوضع الداكن والفاتح واللغتين العربية والإنجليزية بدون تحميل أي تطبيق.',
    replyEn:
      'Yes! Motafawweq runs smoothly right in the browser on Android & iOS phones, Ministry school tablets, laptops, and desktops—with Light/Dark themes and full Arabic/English support, no app download required.',
    actionUrl: '/register',
    actionLabelAr: 'جرّبها الآن مجاناً',
    actionLabelEn: 'Try Free Now',
    suggestionsAr: ['سجّل حساب جديد', 'اشرحلي المنصة'],
    suggestionsEn: ['Create account', 'Explain the platform'],
  },
  contact: {
    id: 'contact',
    audioKey: null,
    titleAr: 'التواصل والدعم الفني',
    titleEn: 'Contact & Support',
    replyAr:
      'تقدر تتواصل مع فريق دعم منصة متفوّق مباشرة على واتساب أو التليفون على الرقم 01093159370، أو من خلال صفحات متفوّق الرسمية على فيسبوك وإنستجرام الموجودة في أسفل الصفحة الرئيسية.',
    replyEn:
      'You can reach the Motafawweq support team directly via WhatsApp or phone at +20 109 315 9370, or through our official Facebook and Instagram pages linked at the bottom of the home page.',
    actionUrl: '/',
    actionLabelAr: 'الصفحة الرئيسية',
    actionLabelEn: 'Home Page',
    suggestionsAr: ['الباقات والأسعار', 'سجّل حساب جديد'],
    suggestionsEn: ['Plans & pricing', 'Create account'],
  },
  student_code: {
    id: 'student_code',
    audioKey: null,
    titleAr: 'أين أجد كود الطالب لولي الأمر؟',
    titleEn: 'Where to Find the Student Link Code',
    replyAr:
      'الطالب يفتح حسابه على متفوّق ويدخل على صفحة "إعدادات الحساب" — هيلاقي كود الطالب الخاص بيه بصيغة STD-XXXXXX، يبعته لولي الأمر علشان يربط حسابه ويتابع الحضور والدرجات مجاناً.',
    replyEn:
      'The student opens Account Settings in their Motafawweq portal to find their unique link code (STD-XXXXXX) and shares it with their parent for free attendance and grade tracking.',
    actionUrl: '/register',
    actionLabelAr: 'صفحة التسجيل',
    actionLabelEn: 'Register Page',
    suggestionsAr: ['مميزات ولي الأمر', 'سجّل كولي أمر'],
    suggestionsEn: ['Parent features', 'Register as Parent'],
  },
  assistant_help: {
    id: 'assistant_help',
    audioKey: null,
    titleAr: 'كيف أساعدك؟',
    titleEn: 'How I Can Help You',
    replyAr:
      'أنا رفيق متفوّق الذكي! أقدر أشرحلك كل حاجة في المنصة والباقات والمميزات، أساعدك تملى بيانات التسجيل خطوة بخطوة بالصوت أو الكتابة، أتنقل بيك بين الصفحات، أغيّر المظهر للداكن أو الفاتح واللغة عربي/إنجليزي، وبعد ما تسجّل دخولك بنفذلك أوامرك جوه حسابك زي إنشاء مقررات وامتحانات وجلسات مذاكرة ومتابعة جدولك ودرجاتك!',
    replyEn:
      'I am your Motafawweq platform companion! I can explain every feature and plan, fill your registration form step by step by voice or text, navigate pages, switch light/dark mode or language, and once you sign in I execute real actions inside your portal like creating courses, exams, study sessions, and checking your stats!',
    actionUrl: null,
    actionLabelAr: null,
    actionLabelEn: null,
    suggestionsAr: ['اشرحلي المنصة', 'الباقات والأسعار', 'سجّل حساب جديد'],
    suggestionsEn: ['Explain Motafawweq', 'Plans & pricing', 'Create an account'],
  },
};

/**
 * Retrieve structured platform knowledge for a specific topic key (0 tokens, <1ms).
 */
export function getPlatformKnowledgeTopic(topic, lang = 'ar') {
  const isAr = lang !== 'en';
  const key = String(topic || 'overview').trim().toLowerCase();
  const aliasMap = {
    about: 'overview',
    platform: 'overview',
    general: 'overview',
    students: 'student',
    teachers: 'teacher',
    parents: 'parent',
    centers: 'center',
    plans: 'pricing',
    prices: 'pricing',
    cost: 'pricing',
    payment: 'payments',
    pay: 'payments',
    register: 'registration',
    signup: 'registration',
    sign_up: 'registration',
    ai: 'smart_lecture',
    lecture: 'smart_lecture',
    certificate: 'certificates',
    verify: 'certificates',
    qr: 'certificates',
    market: 'marketplace',
    courses: 'marketplace',
    mobile: 'devices',
    tablet: 'devices',
    support: 'contact',
    whatsapp: 'contact',
    phone: 'contact',
    code: 'student_code',
    help: 'assistant_help',
  };

  const resolvedKey = PLATFORM_KNOWLEDGE[key] ? key : aliasMap[key] || 'overview';
  const entry = PLATFORM_KNOWLEDGE[resolvedKey];

  return {
    ok: true,
    topic: entry.id,
    title: isAr ? entry.titleAr : entry.titleEn,
    reply: isAr ? entry.replyAr : entry.replyEn,
    audioKey: entry.audioKey,
    action_url: entry.actionUrl,
    action_label: isAr ? entry.actionLabelAr : entry.actionLabelEn,
    suggestions: isAr ? entry.suggestionsAr : entry.suggestionsEn,
  };
}

/**
 * Zero-Token Instant Knowledge Matcher — Role-Aware (<3ms, 0 HTTP calls, 0 AI tokens).
 * When the user asks "اشرحلي المنصة" (Explain the platform), automatically tailors the
 * explanation and studio voice clip to the role they are currently in (student, teacher,
 * center, parent, admin), while still honoring any explicit request about another role!
 */
export function matchPlatformKnowledgeQuery(rawText, lang = 'ar', activeRole = 'guest') {
  const norm = normalizeQuery(rawText);
  if (!norm) return null;

  // Don't intercept personal-data queries or account write actions
  const personalWriteIndicators = [
    'انشئ', 'انشا', 'اعمل لي', 'اعملي', 'ضيفلي', 'اضف لي', 'احذف', 'امسح', 'شيل', 'عدل', 'غير اسم',
    'جدولي', 'درجاتي', 'مقرراتي', 'مجموعاتي', 'امتحاناتي', 'واجباتي', 'ارباحي', 'فروعي', 'قاعاتي', 'ابنائي',
    'create a ', 'add a ', 'delete ', 'my courses', 'my schedule', 'my grades', 'my stats',
  ];
  if (hasAny(norm, personalWriteIndicators)) {
    return null;
  }

  let matchedTopic = null;
  const roleNormalized = ['student', 'teacher', 'parent', 'center', 'admin'].includes(activeRole)
    ? activeRole
    : 'guest';

  // 1. Student code for parents
  if (hasAny(norm, ['كود الطالب', 'كود ابني', 'اجيب الكود', 'student code', 'link code'])) {
    matchedTopic = 'student_code';
  }
  // 2. Payment methods
  else if (hasAny(norm, ['طرق الدفع', 'الدفع', 'انستاباي', 'فودافون كاش', 'فوري', 'فيزا', 'ميزه', 'ادفع ازاي', 'payment', 'instapay', 'fawry', 'vodafone cash'])) {
    matchedTopic = 'payments';
  }
  // 3. Pricing & Plans
  else if (hasAny(norm, ['اسعار', 'السعر', 'سعر', 'باقات', 'الباقات', 'باقه', 'اشتراك', 'بكام', 'مجاني', 'مجانا', 'بفلوس', 'بلس', 'برو', 'pricing', 'plans', 'price', 'cost', 'free', 'subscription'])) {
    matchedTopic = 'pricing';
  }
  // 4. How to register
  else if (hasAny(norm, ['ازاي اسجل', 'كيف اسجل', 'طريقه التسجيل', 'انشاء حساب', 'اعمل حساب', 'اسجل ازاي', 'سجل حساب', 'how to register', 'how do i sign up', 'create account'])) {
    matchedTopic = 'registration';
  }
  // 5. Smart lecture AI
  else if (hasAny(norm, ['محاضره ذكيه', 'تحويل المحاضره', 'خريطه ذهنيه', 'ملخصات بالذكاء', 'smart lecture', 'mind map', 'lecture converter'])) {
    matchedTopic = 'smart_lecture';
  }
  // 6. Certificates & QR verify
  else if (hasAny(norm, ['شهادات', 'شهاده', 'تحقق من شهاده', 'كيو ار', 'certificate', 'verify'])) {
    matchedTopic = 'certificates';
  }
  // 7. Marketplace
  else if (hasAny(norm, ['سوق المعلمين', 'المعلمين والكورسات', 'تصفح المعلمين', 'marketplace', 'browse teachers'])) {
    matchedTopic = 'marketplace';
  }
  // 8. Devices / Tablet / App
  else if (hasAny(norm, ['تابلت', 'تليفون', 'موبايل', 'تطبيق', 'ابلكيشن', 'تحميل برنامج', 'tablet', 'mobile app', 'download'])) {
    matchedTopic = 'devices';
  }
  // 9. Contact / Support
  else if (hasAny(norm, ['تواصل', 'دعم فني', 'واتساب', 'رقم المنصه', 'خدمه العملاء', 'contact', 'support', 'whatsapp'])) {
    matchedTopic = 'contact';
  }
  // 10. Explicit role-specific tour/explanation requests (always override activeRole)
  else if (hasAny(norm, ['ولي امر', 'ولي الامر', 'الاهل', 'الاباء', 'ابني', 'بنتي', 'جوله ولي الامر', 'parent tour', 'parent', 'parents'])) {
    matchedTopic = 'parent';
  } else if (hasAny(norm, ['جوله السنتر', 'بوابه السنتر', 'سنتر', 'السنتر', 'السناتر', 'قاعات', 'مركز تعليمي', 'center tour', 'center', 'centers', 'halls'])) {
    matchedTopic = 'center';
  } else if (hasAny(norm, ['جوله المعلم', 'بوابه المعلم', 'teacher tour']) || (hasAny(norm, ['معلم', 'المعلم', 'المدرس', 'مدرسين', 'استاذ', 'teacher', 'teachers']) && hasAny(norm, ['مميزات', 'بيعمل', 'ايه', 'شرح', 'فائده', 'بوابه', 'جوله', 'features', 'for teacher', 'about']))) {
    matchedTopic = 'teacher';
  } else if (hasAny(norm, ['جوله الطالب', 'بوابه الطالب', 'student tour']) || (hasAny(norm, ['طالب', 'الطالب', 'الطلاب', 'مذاكره', 'دوري المتفوقين', 'student', 'students']) && hasAny(norm, ['مميزات', 'بيعمل', 'ايه', 'شرح', 'فائده', 'بوابه', 'جوله', 'دوري', 'features', 'for student', 'about']))) {
    matchedTopic = 'student';
  }
  // 11. What can this assistant do?
  else if (hasAny(norm, ['بتعمل ايه', 'انت مين', 'تقدر تساعدني', 'تعمل ايه', 'who are you', 'what can you do', 'help me'])) {
    matchedTopic = 'assistant_help';
  }
  // 12. General "Explain the Platform" -> Role-Aware! Tailors automatically to student/teacher/center/parent/admin!
  else if (
    hasAny(norm, [
      'اشرحلي المنصه', 'اشرح المنصه', 'عن المنصه', 'ايه هي متفوق', 'ايه هي المنصه', 'ايه متفوق',
      'مميزات المنصه', 'المنصه بتعمل ايه', 'معلومات عن متفوق', 'تعريف بالمنصه', 'جوله في المنصه',
      'شرح المنصه', 'كلمني عن المنصه', 'المميزات', 'اشرحلي هنا', 'اشرحلي البوابه', 'اشرحلي ادواتي',
      'explain the platform', 'explain motafawweq', 'what is motafawweq', 'about motafawweq', 'platform features', 'platform overview', 'tour',
    ])
  ) {
    matchedTopic = roleNormalized !== 'guest' ? roleNormalized : 'overview';
  }

  if (!matchedTopic) return null;

  const info = getPlatformKnowledgeTopic(matchedTopic, lang);
  const isAr = lang !== 'en';
  const actions = info.action_url
    ? [
        {
          ok: true,
          tool: 'get_platform_info',
          title_ar: info.title,
          title_en: info.title,
          summary_ar: info.action_label || (isAr ? 'معلومات المنصة' : 'Platform Info'),
          summary_en: info.action_label || 'Platform Info',
          action_url: info.action_url,
        },
      ]
    : [];

  return {
    instant: true,
    topic: info.topic,
    audioKey: info.audioKey,
    reply: info.reply,
    spoken_reply: info.reply,
    actions,
    ui_effects: [],
    suggestions: info.suggestions || [],
  };
}
