import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import { toast } from 'react-hot-toast';
import Footer from './Footer';

const EMAIL_DOMAIN = 'maselite';
const TEACHER_IMAGE = '/teacher.png';
const SECRET_CLICK_THRESHOLD = 5;
const SECRET_CLICK_WINDOW_MS = 1800;

const BRANCH_OPTIONS = [
  { value: 'العلمي', label: 'العلمي' },
  { value: 'الأدبي', label: 'الأدبي' },
];

const SCHOOL_OPTIONS = [
  { value: 'مدرسة بيارق الخاصة', label: 'مدرسة بيارق الخاصة' },
  { value: 'مركز النخبة التعليمي', label: 'مركز النخبة التعليمي' },
  { value: 'مركزالصخرة تل الهوى', label: 'مركزالصخرة تل الهوى' },
];

const VIEW_META = {
  student: {
    eyebrow: 'بوابة الطالب',
    heading: 'مرحبًا بعودتك',
    description: 'أدخل رقم الهوية للوصول إلى اختباراتك.',
  },
  signup: {
    eyebrow: 'حساب جديد',
    heading: 'إنشاء حسابك',
    description: 'سجل بياناتك وابدأ اختباراتك',
  },
  staff: {
    eyebrow: 'دخول مخصص',
    heading: 'بوابة المعلمين والإدارة',
    description: 'سجّل الدخول للمتابعة إلى لوحة التحكم.',
  },
};

function Icon({ name, size = 20, className = '' }) {
  const paths = {
    user: (
      <>
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 20c.6-3.2 3.1-5 7-5s6.4 1.8 7 5" />
      </>
    ),
    id: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2.5" />
        <circle cx="8" cy="11" r="1.8" />
        <path d="M6 15c.5-1.2 1.2-1.7 2-1.7s1.5.5 2 1.7M13 10h5M13 14h5" />
      </>
    ),
    graduation: (
      <>
        <path d="m2.5 9 9.5-5 9.5 5-9.5 5-9.5-5Z" />
        <path d="M6 11v5c3.8 3 8.2 3 12 0v-5M21.5 9v6" />
      </>
    ),
    school: (
      <>
        <path d="M3 21h18M5 21V8l7-4 7 4v13M9 21v-5h6v5M8 10h.01M12 10h.01M16 10h.01" />
      </>
    ),
    phone: (
      <>
        <rect x="7" y="2.5" width="10" height="19" rx="2.2" />
        <path d="M10 5h4M11 18.5h2" />
      </>
    ),
    lock: (
      <>
        <rect x="4" y="10" width="16" height="11" rx="2.2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
      </>
    ),
    eye: (
      <>
        <path d="M2.5 12s3.3-6 9.5-6 9.5 6 9.5 6-3.3 6-9.5 6-9.5-6-9.5-6Z" />
        <circle cx="12" cy="12" r="2.6" />
      </>
    ),
    eyeOff: (
      <>
        <path d="m3 3 18 18M10.6 6.2A10.8 10.8 0 0 1 12 6c6.2 0 9.5 6 9.5 6a15 15 0 0 1-3.1 3.6M6.2 6.8C3.8 8.3 2.5 12 2.5 12s3.3 6 9.5 6c1.2 0 2.3-.2 3.3-.6" />
        <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
      </>
    ),
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
    book: (
      <>
        <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5Z" />
        <path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 7h8M8 10h6" />
      </>
    ),
    chevron: <path d="m7 10 5 5 5-5" />,
    shield: (
      <>
        <path d="M12 3 20 6v5c0 5-3.4 8.5-8 10-4.6-1.5-8-5-8-10V6l8-3Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name] || paths.book}
    </svg>
  );
}

function HeroHeader({ onSecretTrigger }) {
  return (
    <header className="hero-header">
      <div className="hero-orb hero-orb-one" aria-hidden="true" />
      <div className="hero-orb hero-orb-two" aria-hidden="true" />

      <button
        type="button"
        className="teacher-frame"
        onClick={onSecretTrigger}
        aria-label="منصة الاختبارات الإلكترونية"
        title="منصة الاختبارات الإلكترونية"
      >
        <img
          src={TEACHER_IMAGE}
          alt="أ. محمد أبو سليمان"
          className="teacher-img"
          draggable="false"
        />
      </button>

      <div className="teacher-meta">
        <span className="hero-kicker">
          <span className="hero-kicker-dot" />
          منصة الاختبارات الإلكترونية
        </span>
        <h1 className="teacher-title">أ. محمد أبو سليمان</h1>
        <p className="teacher-sub">تعلّم، اختبر، وتقدّم بثقة</p>
      </div>

      <div className="hero-bottom-shade" aria-hidden="true" />
    </header>
  );
}

function FormNotice({ notice }) {
  if (!notice) return null;

  return (
    <div
      className={`form-notice form-notice--${notice.type}`}
      role={notice.type === 'error' ? 'alert' : 'status'}
    >
      <span className="notice-mark" aria-hidden="true">
        {notice.type === 'error' ? '!' : 'i'}
      </span>
      <span>{notice.message}</span>
    </div>
  );
}

function SubmitButton({ loading, idleLabel, loadingLabel }) {
  return (
    <button type="submit" className="primary-btn" disabled={loading}>
      {loading ? (
        <>
          <span className="btn-spinner" aria-hidden="true" />
          {loadingLabel}
        </>
      ) : (
        <>
          {idleLabel}
          <Icon name="arrow" size={18} />
        </>
      )}
    </button>
  );
}

function InputField({
  id,
  label,
  icon,
  required = false,
  hint,
  hintId,
  invalid = false,
  disabled = false,
  variant = 'default',
  rightSlot = null,
  ...inputProps
}) {
  return (
    <div className="form-group">
      <label className="field-label" htmlFor={id}>
        {label}
        {required && <span className="required-star"> *</span>}
      </label>
      <div className={`input-wrap input-wrap--${variant}`}>
        <Icon name={icon} className="field-icon" />
        <input
          id={id}
          required={required}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-describedby={hintId}
          className={`styled-input styled-input--${variant}`}
          {...inputProps}
        />
        {rightSlot}
      </div>
      {hint && (
        <p id={hintId} className="field-hint">
          {hint}
        </p>
      )}
    </div>
  );
}

function SelectField({
  id,
  label,
  icon,
  value,
  placeholder,
  options,
  onChange,
  disabled = false,
  invalid = false,
}) {
  return (
    <div className="form-group">
      <label className="field-label" htmlFor={id}>
        {label}
        <span className="required-star"> *</span>
      </label>
      <div className="input-wrap input-wrap--select">
        <Icon name={icon} className="field-icon" />
        <select
          id={id}
          value={value}
          onChange={onChange}
          required
          disabled={disabled}
          aria-invalid={invalid || undefined}
          className={`styled-input styled-input--select ${value ? 'has-value' : 'is-placeholder'}`}
        >
          <option value="" disabled>
            {placeholder}
          </option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <Icon name="chevron" className="select-chevron" size={18} />
      </div>
    </div>
  );
}

export default function Login() {
  const [view, setView] = useState('student');
  const [loading, setLoading] = useState(false);
  const [formNotice, setFormNotice] = useState(null);

  const [studentId, setStudentId] = useState('');
  const [fullName, setFullName] = useState('');
  const [branch, setBranch] = useState('');
  const [phone, setPhone] = useState('');
  const [school, setSchool] = useState('');

  const [staffUsername, setStaffUsername] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [showStaffPassword, setShowStaffPassword] = useState(false);

  const secretClicksRef = useRef(0);
  const secretTimerRef = useRef(null);
  const navigate = useNavigate();

  const clearNotice = useCallback(() => setFormNotice(null), []);

  const reportError = useCallback((message) => {
    setFormNotice({ type: 'error', message });
    toast.error(message);
  }, []);

  const resetAllFields = useCallback(() => {
    setStudentId('');
    setFullName('');
    setBranch('');
    setPhone('');
    setSchool('');
    setStaffUsername('');
    setStaffPassword('');
    setShowStaffPassword(false);
    setFormNotice(null);
  }, []);

  const openStaffPortal = useCallback(() => {
    resetAllFields();
    setView('staff');
    toast.success('تم فتح بوابة الدخول');
  }, [resetAllFields]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('teacher') === '1' || params.get('staff') === '1') {
      setView('staff');
    }

    const handleKeyDown = (event) => {
      if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 't') {
        event.preventDefault();
        openStaffPortal();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.clearTimeout(secretTimerRef.current);
    };
  }, [openStaffPortal]);

  const handleLogoClick = () => {
    const nextCount = secretClicksRef.current + 1;
    window.clearTimeout(secretTimerRef.current);

    if (nextCount >= SECRET_CLICK_THRESHOLD) {
      secretClicksRef.current = 0;
      openStaffPortal();
      return;
    }

    secretClicksRef.current = nextCount;
    secretTimerRef.current = window.setTimeout(() => {
      secretClicksRef.current = 0;
    }, SECRET_CLICK_WINDOW_MS);
  };

  const switchToView = (nextView) => {
    setFullName('');
    setBranch('');
    setPhone('');
    setSchool('');
    if (nextView !== 'staff') {
      setStaffUsername('');
      setStaffPassword('');
      setShowStaffPassword(false);
    }
    setFormNotice(null);
    setView(nextView);
  };

  // ============ STUDENT LOGIN ============
  const handleStudentLogin = async (event) => {
    event.preventDefault();
    clearNotice();

    const id = studentId.trim();
    if (!/^\d{9}$/.test(id)) {
      reportError('أدخل رقم هوية صحيحًا مكوّنًا من 9 أرقام.');
      return;
    }

    setLoading(true);
    try {
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id, role')
        .eq('nationalID', id)
        .maybeSingle();

      if (profileError) throw profileError;

      if (!profile) {
        setView('signup');
        setFormNotice({
          type: 'info',
          message: 'رقم الهوية غير مسجل. أكمل بياناتك لإنشاء حساب جديد.',
        });
        toast('رقم الهوية غير مسجل. أكمل بياناتك لإنشاء حساب.', { icon: '📝' });
        return;
      }

      if (profile.role !== 'student') {
        reportError('هذا الحساب غير مصرح له بالدخول كطالب.');
        return;
      }

      const email = `${id}@${EMAIL_DOMAIN}`;
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: id,
      });

      if (error || !data.user) {
        reportError('تعذّر تسجيل الدخول. تحقق من بياناتك أو تواصل مع الإدارة.');
        return;
      }

      toast.success('تم تسجيل الدخول بنجاح.');
      navigate('/dashboard', { replace: true });
    } catch (error) {
      console.error('Student login error:', error);
      reportError('حدث خطأ أثناء تسجيل الدخول. حاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

  // ============ STUDENT SIGNUP ============
  const handleStudentSignup = async (event) => {
    event.preventDefault();
    clearNotice();

    const id = studentId.trim();
    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();

    if (!/^\d{9}$/.test(id)) {
      reportError('رقم الهوية يجب أن يتكوّن من 9 أرقام.');
      return;
    }
    if (cleanName.split(/\s+/).filter(Boolean).length < 4) {
      reportError('اكتب الاسم الرباعي كاملًا كما هو مسجل.');
      return;
    }
    if (!branch) {
      reportError('اختر الفرع الدراسي للمتابعة.');
      return;
    }
    if (!school) {
      reportError('اختر المدرسة أو المركز التعليمي.');
      return;
    }
    if (!/^(059|056)\d{7}$/.test(cleanPhone)) {
      reportError('أدخل رقم جوال صحيحًا يبدأ بـ 059 أو 056.');
      return;
    }

    setLoading(true);
    try {
      const email = `${id}@${EMAIL_DOMAIN}`;
      const { data: existingProfile, error: lookupError } = await supabase
        .from('profiles')
        .select('id')
        .eq('nationalID', id)
        .maybeSingle();

      if (lookupError) throw lookupError;

      if (existingProfile) {
        setView('student');
        reportError('رقم الهوية مسجل بالفعل. انتقل إلى تسجيل الدخول.');
        return;
      }

      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email,
        password: id,
      });

      if (signUpError) {
        if (
          signUpError.message?.includes('already') ||
          signUpError.message?.includes('duplicate')
        ) {
          setView('student');
          reportError('هذا الحساب موجود بالفعل. جرّب تسجيل الدخول.');
          return;
        }
        throw signUpError;
      }

      if (!signUpData.user) throw new Error('Signup did not return a user.');

      const { error: profileInsertError } = await supabase.from('profiles').insert([
        {
          id: signUpData.user.id,
          nationalID: id,
          name: cleanName,
          role: 'student',
          branch,
          phone: cleanPhone,
          school,
        },
      ]);

      if (profileInsertError) {
        await supabase.auth.signOut();
        throw profileInsertError;
      }

      toast.success('تم إنشاء حسابك بنجاح.');
      window.setTimeout(() => navigate('/dashboard', { replace: true }), 650);
    } catch (error) {
      console.error('Signup error:', error);
      reportError('لم نتمكن من إنشاء الحساب. راجع البيانات وحاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

  // ============ STAFF LOGIN ============
  const handleStaffLogin = async (event) => {
    event.preventDefault();
    clearNotice();

    const username = staffUsername.trim();
    const password = staffPassword;

    if (!username || !password) {
      reportError('أدخل اسم المستخدم وكلمة المرور للمتابعة.');
      return;
    }

    setLoading(true);
    try {
      const email = `${username}@${EMAIL_DOMAIN}`;
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.user) {
        reportError('اسم المستخدم أو كلمة المرور غير صحيحة.');
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role, name')
        .eq('id', data.user.id)
        .maybeSingle();

      if (profileError) throw profileError;

      if (profile?.role === 'teacher') {
        toast.success(`مرحبًا بك أ. ${profile.name || ''}`);
        navigate('/teacher', { replace: true });
      } else if (profile?.role === 'admin') {
        toast.success(`مرحبًا بك ${profile.name || ''}`);
        navigate('/admin', { replace: true });
      } else {
        await supabase.auth.signOut();
        reportError('هذا الحساب غير مصرح له بالدخول إلى بوابة المعلمين والإدارة.');
      }
    } catch (error) {
      console.error('Staff login error:', error);
      await supabase.auth.signOut();
      reportError('حدث خطأ أثناء التحقق من الحساب. حاول مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

  const meta = VIEW_META[view];
  const hasErrorNotice = formNotice?.type === 'error';

  return (
    <div className="app-viewport" dir="rtl">
      <div className={`login-container view-${view}`}>
        <HeroHeader onSecretTrigger={handleLogoClick} />

        <main className="auth-card" aria-busy={loading}>
          <div className="card-topline">
            <span className="card-eyebrow">{meta.eyebrow}</span>
            <h2 className="card-heading">{meta.heading}</h2>
            <p className="card-desc">{meta.description}</p>
          </div>

          <FormNotice notice={formNotice} />

          {view === 'student' && (
            <form onSubmit={handleStudentLogin} className="auth-form" noValidate>
              <InputField
                id="student-id"
                label="رقم الهوية"
                icon="id"
                variant="numeric"
                type="text"
                inputMode="numeric"
                pattern="[0-9]{9}"
                autoComplete="username"
                enterKeyHint="go"
                value={studentId}
                onChange={(event) => {
                  setStudentId(event.target.value.replace(/\D/g, '').slice(0, 9));
                  clearNotice();
                }}
                placeholder="أدخل رقم الهوية"
                maxLength={9}
                required
                disabled={loading}
                invalid={hasErrorNotice}
                dir="ltr"
                hint="استخدم رقم الهوية المسجل في حسابك."
                hintId="student-id-hint"
              />

              <SubmitButton
                loading={loading}
                idleLabel="تسجيل الدخول"
                loadingLabel="جارٍ تسجيل الدخول"
              />

              <div className="form-assurance">
                <Icon name="shield" size={15} />
                <span>بياناتك تُستخدم للتحقق من حسابك فقط.</span>
              </div>
            </form>
          )}

          {view === 'signup' && (
            <form onSubmit={handleStudentSignup} className="auth-form auth-form--compact" noValidate>
              <InputField
                id="signup-id"
                label="رقم الهوية"
                icon="id"
                variant="numeric"
                type="text"
                inputMode="numeric"
                autoComplete="username"
                value={studentId}
                onChange={(event) => {
                  setStudentId(event.target.value.replace(/\D/g, '').slice(0, 9));
                  clearNotice();
                }}
                placeholder="123456789"
                maxLength={9}
                required
                disabled={loading}
                invalid={hasErrorNotice}
                dir="ltr"
              />

              <InputField
                id="full-name"
                label="الاسم الرباعي"
                icon="user"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(event) => {
                  setFullName(event.target.value);
                  clearNotice();
                }}
                placeholder="اكتب اسمك الرباعي"
                required
                disabled={loading}
                invalid={hasErrorNotice}
              />

              <SelectField
                id="branch"
                label="الفرع الدراسي"
                icon="graduation"
                value={branch}
                placeholder="اختر الفرع الدراسي"
                options={BRANCH_OPTIONS}
                disabled={loading}
                invalid={hasErrorNotice && !branch}
                onChange={(event) => {
                  setBranch(event.target.value);
                  clearNotice();
                }}
              />

              <SelectField
                id="school"
                label="المدرسة أو المركز التعليمي"
                icon="school"
                value={school}
                placeholder="اختر المدرسة أو المركز"
                options={SCHOOL_OPTIONS}
                disabled={loading}
                invalid={hasErrorNotice && !school}
                onChange={(event) => {
                  setSchool(event.target.value);
                  clearNotice();
                }}
              />

              <InputField
                id="phone"
                label="رقم الجوال"
                icon="phone"
                variant="numeric"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value.replace(/\D/g, '').slice(0, 10));
                  clearNotice();
                }}
                placeholder="059xxxxxxx"
                maxLength={10}
                required
                disabled={loading}
                invalid={hasErrorNotice}
                dir="ltr"
                hint="يجب أن يبدأ الرقم بـ 059 أو 056."
                hintId="phone-hint"
              />

              <SubmitButton
                loading={loading}
                idleLabel="إنشاء الحساب"
                loadingLabel="جارٍ إنشاء الحساب"
              />
            </form>
          )}

          {view === 'staff' && (
            <form onSubmit={handleStaffLogin} className="auth-form" noValidate>
              <InputField
                id="staff-username"
                label="اسم المستخدم"
                icon="user"
                variant="staff"
                type="text"
                autoComplete="username"
                value={staffUsername}
                onChange={(event) => {
                  setStaffUsername(event.target.value);
                  clearNotice();
                }}
                placeholder="اسم المستخدم"
                required
                disabled={loading}
                invalid={hasErrorNotice}
                dir="ltr"
              />

              <InputField
                id="staff-password"
                label="كلمة المرور"
                icon="lock"
                variant="password"
                type={showStaffPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={staffPassword}
                onChange={(event) => {
                  setStaffPassword(event.target.value);
                  clearNotice();
                }}
                placeholder="أدخل كلمة المرور"
                required
                disabled={loading}
                invalid={hasErrorNotice}
                rightSlot={
                  <button
                    type="button"
                    className="password-toggle"
                    disabled={loading}
                    onClick={() => setShowStaffPassword((visible) => !visible)}
                    aria-label={showStaffPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                    aria-pressed={showStaffPassword}
                  >
                    <Icon name={showStaffPassword ? 'eyeOff' : 'eye'} size={19} />
                  </button>
                }
              />

              <SubmitButton
                loading={loading}
                idleLabel="تسجيل الدخول"
                loadingLabel="جارٍ التحقق"
              />
            </form>
          )}

          <div className="switch-prompt">
            {view === 'student' && (
              <>
                <span className="prompt-text">ليس لديك حساب؟</span>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => switchToView('signup')}
                  className="prompt-link"
                >
                  إنشاء حساب جديد
                </button>
              </>
            )}
            {view === 'signup' && (
              <>
                <span className="prompt-text">لديك حساب بالفعل؟</span>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => switchToView('student')}
                  className="prompt-link"
                >
                  تسجيل الدخول
                </button>
              </>
            )}
            {view === 'staff' && (
              <button
                type="button"
                disabled={loading}
                onClick={() => switchToView('student')}
                className="prompt-link back-link"
              >
                العودة إلى دخول الطلاب
              </button>
            )}
          </div>
        </main>

        <div className="login-footer">
          <Footer />
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800;900&display=swap');

        :root {
          color-scheme: light;
          --bg-canvas: #edf2f9;
          --surface-card: #ffffff;
          --surface-field: #f8fafd;
          --surface-hero-start: #e6f0fc;
          --surface-hero-mid: #dceafb;
          --surface-hero-end: #eaf3fd;
          --border-subtle: #e0e7f0;
          --border-card: rgba(229, 235, 244, 0.96);
          --border-hero: rgba(207, 223, 243, 0.88);
          --ink-primary: #133a65;
          --ink-heading: #153b65;
          --ink-body: #294b70;
          --ink-muted: #7b8da3;
          --ink-subtle: #8c9eb3;
          --accent: #2674d5;
          --accent-grad-start: #3485e8;
          --accent-grad-end: #246dcc;
          --focus-ring: rgba(49, 125, 220, 0.14);
          --danger-bg: #fff2f2;
          --danger-border: #f5d6d9;
          --danger-ink: #a83e46;
          --info-bg: #eff6ff;
          --info-border: #dcecff;
          --info-ink: #245f9f;
          --radius-container: 26px;
          --radius-field: 15px;
          --shadow-card: 0 12px 32px rgba(27, 58, 99, 0.065), 0 2px 7px rgba(27, 58, 99, 0.025);
          --shadow-btn: 0 8px 18px rgba(37, 117, 220, 0.22);
        }

        *, *::before, *::after {
          box-sizing: border-box;
          -webkit-tap-highlight-color: transparent;
        }

        html, body, #root {
          margin: 0;
          min-height: 100%;
        }

        body {
          min-width: 320px;
          min-height: 100dvh;
          font-family: 'Cairo', sans-serif;
        }

        button, input, select {
          font: inherit;
        }

        button {
          touch-action: manipulation;
        }

        .app-viewport {
          width: 100%;
          min-height: 100dvh;
          display: flex;
          justify-content: center;
          overflow-x: hidden;
          background: var(--bg-canvas);
        }

        .login-container {
          direction: rtl;
          width: 100%;
          max-width: 480px;
          min-height: 100dvh;
          margin: 0 auto;
          padding: max(18px, env(safe-area-inset-top)) 18px max(14px, env(safe-area-inset-bottom));
          display: flex;
          flex-direction: column;
          background: linear-gradient(180deg, #f1f6fd 0%, #f5f7fb 58%, #f0f4fa 100%);
          position: relative;
        }

        /* Hero */
        .hero-header {
          width: 100%;
          min-height: 174px;
          flex: 0 0 auto;
          position: relative;
          isolation: isolate;
          overflow: hidden;
          display: flex;
          align-items: center;
          direction: rtl;
          padding: 14px 12px 13px 10px;
          margin-bottom: 14px;
          border: 1px solid var(--border-hero);
          border-radius: var(--radius-container);
          background: linear-gradient(
            125deg,
            var(--surface-hero-start) 0%,
            var(--surface-hero-mid) 55%,
            var(--surface-hero-end) 100%
          );
        }

        .hero-orb {
          position: absolute;
          z-index: -1;
          border-radius: 50%;
          pointer-events: none;
        }

        .hero-orb-one {
          width: 210px;
          height: 210px;
          right: -84px;
          top: -84px;
          background: rgba(255, 255, 255, 0.5);
        }

        .hero-orb-two {
          width: 145px;
          height: 145px;
          left: -74px;
          bottom: -95px;
          background: rgba(64, 132, 222, 0.1);
        }

        .teacher-frame {
          position: relative;
          z-index: 2;
          width: 139px;
          height: 158px;
          flex: 0 0 139px;
          align-self: flex-end;
          padding: 0;
          margin: 0 -6px -14px 4px;
          border: 0;
          outline: 0;
          background: transparent;
          cursor: pointer;
          -webkit-mask-image: linear-gradient(
            to bottom,
            #000 0%,
            #000 76%,
            rgba(0, 0, 0, 0.72) 90%,
            transparent 100%
          );
          mask-image: linear-gradient(
            to bottom,
            #000 0%,
            #000 76%,
            rgba(0, 0, 0, 0.72) 90%,
            transparent 100%
          );
        }

        .teacher-frame:focus-visible {
          outline: 3px solid rgba(37, 117, 230, 0.45);
          outline-offset: -3px;
          border-radius: 22px;
        }

        .teacher-img {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: contain;
          object-position: bottom center;
          user-select: none;
          -webkit-user-drag: none;
          filter: drop-shadow(0 8px 12px rgba(37, 79, 130, 0.11));
        }

        .teacher-meta {
          position: relative;
          z-index: 3;
          min-width: 0;
          flex: 1;
          padding: 0 0 8px 2px;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          text-align: right;
        }

        .hero-kicker {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          margin-bottom: 9px;
          color: #58799f;
          font-size: 10.5px;
          font-weight: 800;
          line-height: 1.5;
          white-space: nowrap;
        }

        .hero-kicker-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #347fe1;
          box-shadow: 0 0 0 4px rgba(52, 127, 225, 0.12);
        }

        .teacher-title {
          max-width: 100%;
          margin: 0;
          color: var(--ink-primary);
          font-size: clamp(15px, 4.3vw, 19px);
          font-weight: 900;
          line-height: 1.5;
          letter-spacing: -0.35px;
        }

        .teacher-sub {
          margin: 5px 0 0;
          color: #6b87a8;
          font-size: 11px;
          font-weight: 600;
          line-height: 1.65;
        }

        .hero-bottom-shade {
          position: absolute;
          z-index: 1;
          inset-inline: 0;
          bottom: 0;
          height: 20px;
          pointer-events: none;
          background: linear-gradient(to bottom, transparent, rgba(226, 239, 253, 0.42));
        }

        /* Auth card */
        .auth-card {
          position: relative;
          z-index: 4;
          width: 100%;
          min-width: 0;
          padding: 24px 21px 20px;
          border: 1px solid var(--border-card);
          border-radius: var(--radius-container);
          background: var(--surface-card);
          box-shadow: var(--shadow-card);
          display: flex;
          flex-direction: column;
        }

        .card-topline {
          width: 100%;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          margin-bottom: 18px;
        }

        .card-eyebrow {
          display: block;
          margin-bottom: 3px;
          color: #7d93ad;
          font-size: 10.5px;
          line-height: 1.4;
          font-weight: 800;
        }

        .card-heading {
          margin: 0;
          color: var(--ink-heading);
          font-size: 21px;
          font-weight: 900;
          line-height: 1.35;
          letter-spacing: -0.3px;
        }

        .card-desc {
          margin: 4px 0 0;
          color: var(--ink-muted);
          font-size: 11.5px;
          line-height: 1.65;
          font-weight: 500;
        }

        .form-notice {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          padding: 10px 12px;
          margin: 0 0 16px;
          border-radius: 13px;
          font-size: 11.5px;
          font-weight: 700;
          line-height: 1.65;
        }

        .form-notice--error {
          color: var(--danger-ink);
          background: var(--danger-bg);
          border: 1px solid var(--danger-border);
        }

        .form-notice--info {
          color: var(--info-ink);
          background: var(--info-bg);
          border: 1px solid var(--info-border);
        }

        .notice-mark {
          width: 18px;
          height: 18px;
          flex: 0 0 18px;
          display: grid;
          place-items: center;
          margin-top: 1px;
          border-radius: 50%;
          background: currentColor;
          color: #fff;
          font-size: 11px;
          font-weight: 900;
          line-height: 1;
        }

        .form-notice--info .notice-mark {
          background: #d8eaff;
          color: var(--info-ink);
        }

        .auth-form {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 17px;
        }

        .auth-form--compact {
          gap: 13px;
        }

        .form-group {
          width: 100%;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 7px;
        }

        .field-label {
          display: block;
          width: 100%;
          color: var(--ink-body);
          font-size: 12px;
          font-weight: 800;
          line-height: 1.5;
          text-align: right;
        }

        .required-star {
          color: #e45d69;
        }

        .input-wrap {
          width: 100%;
          position: relative;
          display: flex;
          align-items: center;
        }

        .field-icon {
          position: absolute;
          z-index: 2;
          right: 15px;
          width: 19px;
          height: 19px;
          color: #7b99ba;
          pointer-events: none;
          transition: color 0.18s ease;
        }

        .styled-input {
          display: block;
          width: 100%;
          min-width: 0;
          height: 54px;
          padding: 0 46px 0 15px;
          border: 1.5px solid var(--border-subtle);
          border-radius: var(--radius-field);
          outline: none;
          background: var(--surface-field);
          color: #183b61;
          font-family: 'Cairo', sans-serif;
          font-size: 13.5px;
          font-weight: 600;
          text-align: right;
          transition: border-color 0.18s ease, background-color 0.18s ease, box-shadow 0.18s ease;
          -webkit-appearance: none;
          appearance: none;
        }

        .styled-input::placeholder {
          color: #a2b2c5;
          opacity: 1;
          font-size: 12px;
          font-weight: 500;
        }

        .styled-input:focus {
          border-color: #4389e4;
          background: var(--surface-card);
          box-shadow: 0 0 0 3.5px var(--focus-ring);
        }

        .input-wrap:focus-within .field-icon {
          color: var(--accent);
        }

        .styled-input[aria-invalid='true'] {
          border-color: #e09da3;
          background: #fffafa;
        }

        .styled-input[aria-invalid='true']:focus {
          border-color: #c95863;
          box-shadow: 0 0 0 3.5px rgba(201, 88, 99, 0.14);
        }

        .styled-input--numeric,
        .styled-input--staff,
        .styled-input--password {
          direction: ltr;
          text-align: right;
          font-variant-numeric: tabular-nums;
        }

        .styled-input--numeric::placeholder {
          direction: rtl;
          text-align: right;
        }

        .styled-input--select {
          padding-left: 42px;
          cursor: pointer;
        }

        .styled-input--select.is-placeholder {
          color: #a2b2c5;
        }

        .styled-input--select.has-value {
          color: var(--ink-body);
        }

        .select-chevron {
          position: absolute;
          left: 14px;
          color: #8ca1b9;
          pointer-events: none;
        }

        .styled-input--password {
          padding-left: 50px;
        }

        .password-toggle {
          position: absolute;
          z-index: 3;
          left: 7px;
          width: 40px;
          height: 40px;
          display: grid;
          place-items: center;
          border: 0;
          border-radius: 11px;
          color: #8097b2;
          background: transparent;
          cursor: pointer;
          transition: background-color 0.15s ease, color 0.15s ease;
        }

        .password-toggle:hover:not(:disabled) {
          color: var(--accent);
          background: #f2f7fd;
        }

        .password-toggle:active:not(:disabled) {
          background: #e6effa;
        }

        .password-toggle:focus-visible,
        .prompt-link:focus-visible,
        .primary-btn:focus-visible {
          outline: 3px solid rgba(49, 125, 220, 0.32);
          outline-offset: 2px;
        }

        .field-hint {
          margin: -1px 2px 0;
          color: var(--ink-subtle);
          font-size: 10.5px;
          font-weight: 500;
          line-height: 1.55;
          text-align: right;
        }

        .primary-btn {
          width: 100%;
          min-height: 54px;
          margin-top: 2px;
          padding: 0 18px;
          border: 0;
          border-radius: var(--radius-field);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          color: #fff;
          background: linear-gradient(135deg, var(--accent-grad-start) 0%, var(--accent-grad-end) 100%);
          box-shadow: var(--shadow-btn);
          font-family: 'Cairo', sans-serif;
          font-size: 14px;
          font-weight: 900;
          cursor: pointer;
          transition: transform 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease;
        }

        .primary-btn:hover:not(:disabled) {
          box-shadow: 0 10px 22px rgba(37, 117, 220, 0.28);
        }

        .primary-btn:active:not(:disabled) {
          transform: scale(0.985);
          box-shadow: 0 3px 8px rgba(37, 117, 220, 0.2);
        }

        .primary-btn:disabled {
          opacity: 0.72;
          cursor: wait;
          box-shadow: none;
        }

        .btn-spinner {
          width: 17px;
          height: 17px;
          border: 2px solid rgba(255, 255, 255, 0.38);
          border-top-color: #fff;
          border-radius: 50%;
          display: inline-block;
          animation: spin 0.7s linear infinite;
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        .form-assurance {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          margin-top: -4px;
          color: #91a1b4;
          font-size: 10.5px;
          font-weight: 600;
          line-height: 1.6;
        }

        .form-assurance svg {
          color: #83a3c8;
          flex: 0 0 auto;
        }

        .switch-prompt {
          min-height: 44px;
          margin-top: 15px;
          padding-top: 13px;
          border-top: 1px solid #edf1f6;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 5px;
          text-align: center;
          font-size: 11.5px;
        }

        .prompt-text {
          color: #8192a7;
          font-weight: 600;
        }

        .prompt-link {
          min-height: 34px;
          padding: 4px 8px;
          border: 0;
          border-radius: 8px;
          color: var(--accent);
          background: transparent;
          font-family: 'Cairo', sans-serif;
          font-size: inherit;
          font-weight: 900;
          cursor: pointer;
          transition: background-color 0.15s ease;
        }

        .prompt-link:hover:not(:disabled) {
          background: #f2f7fd;
        }

        .prompt-link:active:not(:disabled) {
          background: #eff6ff;
        }

        .prompt-link:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        .back-link {
          padding-inline: 14px;
        }

        .login-footer {
          margin-top: auto;
          padding-top: 15px;
          text-align: center;
        }

        .login-footer .app-footer {
          padding-inline: 8px;
          padding-bottom: max(2px, env(safe-area-inset-bottom));
        }

        .login-footer .app-footer p {
          color: #92a2b5;
          font-size: 9.5px;
          line-height: 1.6;
        }

        @media (max-width: 370px) {
          .login-container {
            padding-inline: 13px;
          }
          .hero-header {
            min-height: 158px;
            padding-inline: 8px;
          }
          .teacher-frame {
            width: 122px;
            height: 146px;
            flex-basis: 122px;
          }
          .hero-kicker {
            font-size: 9.5px;
          }
          .teacher-title {
            font-size: 14px;
          }
          .teacher-sub {
            font-size: 10px;
          }
          .auth-card {
            padding: 20px 16px 16px;
          }
          .card-heading {
            font-size: 19px;
          }
        }

        @media (min-width: 600px) {
          .app-viewport {
            padding: 24px 0;
          }
          .login-container {
            min-height: calc(100dvh - 48px);
            border: 1px solid rgba(222, 231, 243, 0.9);
            border-radius: 30px;
            box-shadow: 0 18px 55px rgba(30, 62, 101, 0.09);
            overflow: visible;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            scroll-behavior: auto !important;
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </div>
  );
}