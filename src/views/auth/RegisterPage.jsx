import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import confetti from 'canvas-confetti';
import {
  GraduationCap,
  BookOpen,
  Users,
  Building2,
  ArrowRight,
  ArrowLeft,
  Check,
} from 'lucide-react';
import { RegisterForm } from '../../features/auth/register';
import {
  clearRegisterState,
  emitRegisterState,
  subscribeRegisterFill,
} from '../../services/registerAssistantBridge';

export const RegisterPage = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { lang, t, isRtl } = useLanguage();
  const isAr = lang === 'ar';

  const [step, setStep] = useState(1);
  const [contactMode, setContactMode] = useState('phone'); // 'phone' | 'email'
  const [showExtraContact, setShowExtraContact] = useState(false);

  const [role, setRole] = useState('student');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [grade, setGrade] = useState('3rd Secondary (Thanawya Amma)');
  const [track, setTrack] = useState('علمي علوم');
  const [governorate, setGovernorate] = useState('الجيزة');
  const [parentPhone, setParentPhone] = useState('');
  const [subject, setSubject] = useState('Biology');
  const [centerName, setCenterName] = useState('');
  const [studentCode, setStudentCode] = useState('');
  const [agreedTerms, setAgreedTerms] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [aiFilledFields, setAiFilledFields] = useState({});
  const highlightTimerRef = useRef(null);

  const formRef = useRef(null);
  const latestRef = useRef({});

  // Keep latestRef synced and publish live non-secret registration state to the Platform Companion
  useEffect(() => {
    latestRef.current = {
      step,
      role,
      fullName,
      phone,
      email,
      contactMode,
      grade,
      track,
      governorate,
      parentPhone,
      subject,
      centerName,
      studentCode,
      agreedTerms,
    };
    emitRegisterState({
      step,
      role,
      contactMode,
      fullName,
      phone,
      email,
      grade,
      track,
      governorate,
      parentPhone,
      subject,
      centerName,
      studentCode,
      hasName: fullName.trim().length >= 3,
      hasContact: Boolean(phone.trim() || email.trim()),
      hasPassword: password.length > 0,
      errorMsg,
    });
  }, [
    step,
    role,
    contactMode,
    fullName,
    phone,
    email,
    grade,
    track,
    governorate,
    parentPhone,
    subject,
    centerName,
    studentCode,
    agreedTerms,
    password.length,
    errorMsg,
  ]);

  useEffect(() => {
    return () => {
      clearRegisterState();
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    };
  }, []);

  // Listen for live form-fill instructions from the Platform Companion
  useEffect(() => {
    return subscribeRegisterFill(({ fields = {}, action = null } = {}) => {
      const touched = {};
      if (fields.role && ['student', 'teacher', 'parent', 'center'].includes(fields.role)) {
        setRole(fields.role);
        touched.role = true;
      }
      if (typeof fields.fullName === 'string' && fields.fullName.trim()) {
        setFullName(fields.fullName.trim());
        touched.name = true;
      }
      if (fields.contactMode === 'phone' || fields.contactMode === 'email') {
        setContactMode(fields.contactMode);
      }
      if (typeof fields.phone === 'string' && fields.phone.trim()) {
        setPhone(fields.phone.trim());
        if (!fields.contactMode && latestRef.current.contactMode === 'email') {
          if (latestRef.current.email.trim()) setShowExtraContact(true);
          else setContactMode('phone');
        }
        touched.phone = true;
      }
      if (typeof fields.email === 'string' && fields.email.trim()) {
        setEmail(fields.email.trim());
        if (!fields.contactMode && latestRef.current.contactMode === 'phone') {
          if (latestRef.current.phone.trim()) setShowExtraContact(true);
          else setContactMode('email');
        }
        touched.email = true;
      }
      if (typeof fields.grade === 'string' && fields.grade.trim()) {
        const g = fields.grade.trim();
        setGrade(g);
        if (!fields.track) {
          if (g.includes('Primary') || g.includes('Preparatory') || g === '1st Secondary') setTrack('عام');
          else if (g === '2nd Secondary') setTrack('علمي');
          else if (g.includes('3rd Secondary')) setTrack('علمي علوم');
        }
        touched.grade = true;
      }
      if (typeof fields.track === 'string' && fields.track.trim()) {
        setTrack(fields.track.trim());
        touched.track = true;
      }
      if (typeof fields.governorate === 'string' && fields.governorate.trim()) {
        setGovernorate(fields.governorate.trim());
        touched.governorate = true;
      }
      if (typeof fields.parentPhone === 'string' && fields.parentPhone.trim()) {
        setParentPhone(fields.parentPhone.trim());
        touched.parent_phone = true;
      }
      if (typeof fields.subject === 'string' && fields.subject.trim()) {
        setSubject(fields.subject.trim());
        touched.subject = true;
      }
      if (typeof fields.centerName === 'string' && fields.centerName.trim()) {
        setCenterName(fields.centerName.trim());
        touched.center_name = true;
      }
      if (typeof fields.studentCode === 'string' && fields.studentCode.trim()) {
        setStudentCode(fields.studentCode.trim().toUpperCase());
        touched.student_code = true;
      }

      if (Object.keys(touched).length > 0) {
        setErrorMsg('');
        setFieldErrors((prev) => {
          const next = { ...prev };
          Object.keys(touched).forEach((k) => delete next[k]);
          return next;
        });
        setAiFilledFields(touched);
        if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
        highlightTimerRef.current = setTimeout(() => setAiFilledFields({}), 1800);
      }

      if (action === 'next_step') {
        setTimeout(() => {
          formRef.current?.requestSubmit?.();
        }, 120);
      } else if (action === 'prev_step') {
        setErrorMsg('');
        setStep((s) => Math.max(1, s - 1));
      } else if (action === 'go_step_1') {
        setErrorMsg('');
        setStep(1);
      } else if (action === 'go_step_2') {
        setErrorMsg('');
        setStep(2);
      } else if (action === 'go_step_3') {
        setErrorMsg('');
        setStep(3);
      } else if (action === 'focus_password') {
        setTimeout(() => {
          document.getElementById('register-password')?.focus();
        }, 100);
      }
    });
  }, []);

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!agreedTerms) return;

    setErrorMsg('');
    setFieldErrors({});

    if (password !== passwordConfirmation) {
      setErrorMsg(isAr ? 'تأكيد كلمة المرور غير متطابق.' : 'Passwords do not match.');
      return;
    }

    const submittedPhone = contactMode === 'phone' || showExtraContact ? phone : '';
    const submittedEmail = contactMode === 'email' || showExtraContact ? email : '';

    setIsLoading(true);

    try {
      const targetRoute = await register({
        role,
        fullName,
        email: submittedEmail,
        phone: submittedPhone,
        password,
        passwordConfirmation,
        parentPhone,
        grade,
        track,
        governorate,
        subject,
        centerName,
        studentCode,
      });

      try {
        confetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.6 },
        });
      } catch {
        // ignore confetti error
      }

      navigate(targetRoute);
    } catch (err) {
      const parsedErrors = err?.getFieldErrors ? err.getFieldErrors() : {};
      setFieldErrors(parsedErrors);

      // Route back to the exact step containing a backend validation error so it's never hidden
      if (parsedErrors.name || parsedErrors.phone || parsedErrors.email || parsedErrors.role) {
        setStep(1);
        if (parsedErrors.email && contactMode === 'phone') {
          if (email.trim()) setShowExtraContact(true);
          else setContactMode('email');
        } else if (parsedErrors.phone && contactMode === 'email') {
          if (phone.trim()) setShowExtraContact(true);
          else setContactMode('phone');
        }
      } else if (
        parsedErrors.student_code ||
        parsedErrors.center_name ||
        parsedErrors.governorate ||
        parsedErrors.parent_phone ||
        parsedErrors.grade ||
        parsedErrors.track ||
        parsedErrors.subject
      ) {
        setStep(2);
      }

      setErrorMsg(
        err?.message ||
          (isAr
            ? 'تعذر إنشاء الحساب، يرجى مراجعة البيانات المدخلة.'
            : 'Registration failed. Please check your input.')
      );
    } finally {
      setIsLoading(false);
    }
  };

  const roleOptions = [
    { id: 'student', label: isAr ? 'طالب' : 'Student', icon: BookOpen },
    { id: 'teacher', label: isAr ? 'معلم' : 'Teacher', icon: GraduationCap },
    { id: 'parent', label: isAr ? 'ولي أمر' : 'Parent', icon: Users },
    { id: 'center', label: isAr ? 'سنتر' : 'Center', icon: Building2 },
  ];

  const stepsMeta = [
    {
      num: 1,
      label: isAr ? 'بياناتك' : 'Your Info',
      title: t('registerTitle'),
      subtitle: isAr
        ? 'ابدأ باسمك ورقم موبايلك أو إيميلك — واحد بس يكفي'
        : 'Start with your name and phone or email — either one works',
    },
    {
      num: 2,
      label: role === 'student' ? (isAr ? 'مرحلتك' : 'Your Stage') : (isAr ? 'تفاصيلك' : 'Details'),
      title:
        role === 'student'
          ? (isAr ? 'اختر مرحلتك الدراسية' : 'Choose Your Grade & Track')
          : (isAr ? 'تفاصيل حسابك' : 'Complete Your Details'),
      subtitle:
        role === 'student'
          ? (isAr ? 'ضغطتين بس علشان نجهّزلك دروسك وامتحاناتك' : 'Two quick taps to personalize your courses and exams')
          : (isAr ? 'خطوة بسيطة لتخصيص تجربتك على المنصة' : 'A quick step to set up your workspace'),
    },
    {
      num: 3,
      label: isAr ? 'كلمة المرور' : 'Security',
      title: isAr ? 'حماية حسابك' : 'Secure Your Account',
      subtitle: isAr ? 'آخر خطوة وتدخل حسابك على طول' : 'Last step and you are ready to start',
    },
  ];

  const currentMeta = stepsMeta[step - 1] || stepsMeta[0];
  const progressPercent = step === 1 ? 33 : step === 2 ? 66 : 100;

  return (
    <div className="auth-page-container">
      <div className="auth-split-card reg-wizard-card">
        <div className="auth-split-form reg-wizard-body">
          {/* Step Heading */}
          <div style={{ textAlign: 'center', marginBottom: '18px' }}>
            <h1 style={{ fontSize: '22px', fontWeight: '900', color: 'var(--text-primary)', margin: '0 0 6px' }}>
              {currentMeta.title}
            </h1>
            <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>
              {currentMeta.subtitle}
            </p>
          </div>

          {/* 3-Step Visual Stepper */}
          <nav className="reg-stepper" aria-label={isAr ? 'خطوات إنشاء الحساب' : 'Registration steps'}>
            <div className="reg-stepper-track" aria-hidden="true">
              <div className="reg-stepper-fill" style={{ width: `${progressPercent}%` }} />
            </div>
            <div className="reg-stepper-nodes">
              {stepsMeta.map((item) => {
                const isDone = step > item.num;
                const isCurrent = step === item.num;
                const canJump = isDone && !isLoading;
                return (
                  <button
                    key={item.num}
                    type="button"
                    disabled={!canJump}
                    onClick={() => {
                      if (canJump) {
                        setErrorMsg('');
                        setStep(item.num);
                      }
                    }}
                    className={`reg-stepper-node ${isCurrent ? 'is-current' : ''} ${isDone ? 'is-done' : ''}`}
                    aria-current={isCurrent ? 'step' : undefined}
                  >
                    <span className="reg-stepper-circle">
                      {isDone ? <Check size={13} strokeWidth={3} /> : item.num}
                    </span>
                    <span className="reg-stepper-label">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>

          <RegisterForm
            formRef={formRef}
            aiFilledFields={aiFilledFields}
            step={step}
            setStep={setStep}
            contactMode={contactMode}
            setContactMode={setContactMode}
            showExtraContact={showExtraContact}
            setShowExtraContact={setShowExtraContact}
            role={role}
            roleOptions={roleOptions}
            onRoleChange={(r) => {
              setRole(r);
              setErrorMsg('');
              setFieldErrors({});
            }}
            fullName={fullName}
            setFullName={setFullName}
            email={email}
            setEmail={setEmail}
            phone={phone}
            setPhone={setPhone}
            password={password}
            setPassword={setPassword}
            passwordConfirmation={passwordConfirmation}
            setPasswordConfirmation={setPasswordConfirmation}
            grade={grade}
            setGrade={setGrade}
            track={track}
            setTrack={setTrack}
            governorate={governorate}
            setGovernorate={setGovernorate}
            parentPhone={parentPhone}
            setParentPhone={setParentPhone}
            subject={subject}
            setSubject={setSubject}
            centerName={centerName}
            setCenterName={setCenterName}
            studentCode={studentCode}
            setStudentCode={setStudentCode}
            agreedTerms={agreedTerms}
            setAgreedTerms={setAgreedTerms}
            isLoading={isLoading}
            errorMsg={errorMsg}
            setErrorMsg={setErrorMsg}
            fieldErrors={fieldErrors}
            setFieldErrors={setFieldErrors}
            onSubmit={handleRegisterSubmit}
          />

          {/* Switch to Login */}
          <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '13px', color: 'var(--text-secondary)' }}>
            {t('alreadyHaveAccount')}{' '}
            <Link to="/login" style={{ color: 'var(--primary)', fontWeight: '700', textDecoration: 'none' }}>
              {t('signInBtn')}
            </Link>
          </div>

          {/* Back to Home */}
          <div style={{ textAlign: 'center', marginTop: '12px' }}>
            <Link
              to="/"
              style={{
                color: 'var(--text-muted)',
                fontSize: '12px',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              {isRtl ? <ArrowRight size={13} /> : <ArrowLeft size={13} />}
              {isAr ? 'العودة للصفحة الرئيسية' : 'Back to Home'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
