import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { App as CapacitorApp } from "@capacitor/app";
import { supabase } from "../supabaseClient";
import { toast } from "../utils/toast";
import Footer from "./Footer";
import LoadingScreen from "../components/LoadingScreen";
import { useBackButton } from "../hooks/useBackButton";
import brandLogo from "../assets/logo.png";
const EMAIL_DOMAIN = "maselite";
const TEACHER_IMAGE = "/teacher.png";
const SECRET_CLICK_THRESHOLD = 5;
const SECRET_CLICK_WINDOW_MS = 1800;
const MIN_AUTH_LOADING_MS = 600;

const ADMIN_PREFERENCES_KEY = "ma-admin-preferences";
const STAFF_PORTAL_UNLOCKED_KEY = "ma-staff-portal-unlocked";

function readStaffPortalUnlocked() {
  try {
    return typeof window !== "undefined" && window.localStorage.getItem(STAFF_PORTAL_UNLOCKED_KEY) === "true";
  } catch {
    return false;
  }
}

function readSavedAdminLanguage() {
  try {
    if (typeof window === "undefined") return "ar";
    const preferences = JSON.parse(window.localStorage.getItem(ADMIN_PREFERENCES_KEY) || "{}");
    return preferences?.language === "en" ? "en" : "ar";
  } catch {
    return "ar";
  }
}

function readSavedAdminDarkMode() {
  try {
    if (typeof window === "undefined") return false;
    const preferences = JSON.parse(window.localStorage.getItem(ADMIN_PREFERENCES_KEY) || "{}");
    return Boolean(preferences?.darkMode);
  } catch {
    return false;
  }
}

const STAFF_LOGIN_TRANSLATIONS_EN = {
  "منصة الاختبارات الإلكترونية": "Online Examination Platform",
  "أ. محمد أبو سليمان": "Mr. Mohammed Abu Suleiman",
  "تعلّم، اختبر، وتقدّم بثقة": "Learn, test, and progress with confidence",
  "دخول مخصص": "STAFF ACCESS",
  "بوابة المعلمين والإدارة": "Teachers & Administration Portal",
  "سجّل الدخول للمتابعة إلى لوحة التحكم.": "Sign in to continue to your dashboard.",
  "اسم المستخدم": "Username",
  "كلمة المرور": "Password",
  "أدخل كلمة المرور": "Enter your password",
  "إخفاء كلمة المرور": "Hide password",
  "إظهار كلمة المرور": "Show password",
  "تسجيل الدخول": "Sign in",
  "يرجى الانتظار...": "Please wait...",
  "العودة إلى دخول الطلاب": "Back to student login",
  "تم فتح بوابة الدخول": "Staff login portal opened",
  "أدخل اسم المستخدم وكلمة المرور للمتابعة.": "Enter your username and password to continue.",
  "اسم المستخدم أو كلمة المرور غير صحيحة.": "Incorrect username or password.",
  "لا تمتلك صلاحيات الدخول!": "You do not have permission to access this portal.",
  "حدث خطأ أثناء التحقق من الحساب.": "An error occurred while verifying your account.",
  "مرحبًا بك": "Welcome",
  "مرحبًا بك أ.": "Welcome, Mr.",
  "جارٍ تسجيل الدخول...": "Signing in...",
  "لحظات قليلة...": "Just a moment...",
};

function translateStaffLogin(value, language) {
  if (language !== "en" || value === null || value === undefined) return value;
  const key = String(value);
  return STAFF_LOGIN_TRANSLATIONS_EN[key] || key;
}

const waitForMinimumLoading = async (startedAt) => {
  const remaining = Math.max(0, MIN_AUTH_LOADING_MS - (Date.now() - startedAt));
  if (remaining > 0) {
    await new Promise((resolve) => window.setTimeout(resolve, remaining));
  }
};

const BRANCH_OPTIONS = [
  { value: "العلمي", label: "العلمي" },
  { value: "الأدبي", label: "الأدبي" },
];

const SCHOOL_OPTIONS = [
  { value: "مدرسة بيارق الخاصة", label: "مدرسة بيارق الخاصة" },
  { value: "مركز النخبة التعليمي", label: "مركز النخبة التعليمي" },
  { value: "مركز الصخرة تل الهوا", label: "مركز الصخرة تل الهوا" },
];

const VIEW_META = {
  student: {
    eyebrow: "مرحباً بعودتك!",
    heading: "بوابة الطالب",
    description: "أدخل رقم الهوية للوصول إلى اختباراتك.",
  },
  signup: {
    eyebrow: "حساب جديد",
    heading: "إنشاء حسابك",
    description: "سجل بياناتك وابدأ اختباراتك",
  },
  staff: {
    eyebrow: "دخول مخصص",
    heading: "بوابة المعلمين والإدارة",
    description: "سجّل الدخول للمتابعة إلى لوحة التحكم.",
  },
};

function Icon({ name, size = 20, className = "" }) {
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

function HeroHeader({ onSecretTrigger, language = "ar" }) {
  const t = (value) => translateStaffLogin(value, language);
  return (
    <header className="hero-header">
      <div className="hero-orb hero-orb-one" aria-hidden="true" />
      <div className="hero-orb hero-orb-two" aria-hidden="true" />

      <button
        type="button"
        className="teacher-frame"
        onClick={onSecretTrigger}
        aria-label={t("منصة الاختبارات الإلكترونية")}
        title={t("منصة الاختبارات الإلكترونية")}
      >
        <img
          src={TEACHER_IMAGE}
          alt={t("أ. محمد أبو سليمان")}
          className="teacher-img"
          draggable="false"
        />
      </button>

      <div className="teacher-meta">
        <span className="hero-kicker">
          <span className="hero-kicker-dot" />
          {t("منصة الاختبارات الإلكترونية")}
        </span>
        <h1 className="teacher-title">{t("أ. محمد أبو سليمان")}</h1>
        <p className="teacher-sub">{t("Mr. Moh'd Abu Sulieman")}</p>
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
      role={notice.type === "error" ? "alert" : "status"}
    >
      <span className="notice-mark" aria-hidden="true">
        {notice.type === "error" ? "!" : "i"}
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
  variant = "default",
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
          className={`styled-input styled-input--select ${
            value ? "has-value" : "is-placeholder"
          }`}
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
  const [staffPortalUnlocked, setStaffPortalUnlocked] = useState(readStaffPortalUnlocked);
  const [view, setView] = useState(() => readStaffPortalUnlocked() ? "staff" : "student");
  const [staffLanguage, setStaffLanguage] = useState(readSavedAdminLanguage);
  const [adminDarkMode, setAdminDarkMode] = useState(readSavedAdminDarkMode);
  const [loading, setLoading] = useState(false);
  const [formNotice, setFormNotice] = useState(null);

  const [studentId, setStudentId] = useState("");
  const [fullName, setFullName] = useState("");
  const [branch, setBranch] = useState("");
  const [phone, setPhone] = useState("");
  const [school, setSchool] = useState("");

  const [staffUsername, setStaffUsername] = useState("");
  const [staffPassword, setStaffPassword] = useState("");
  const [showStaffPassword, setShowStaffPassword] = useState(false);

  const secretClicksRef = useRef(0);
  const secretTimerRef = useRef(null);
  // Keep the loading overlay visible until React Router has left this screen.
  const navigationStartedRef = useRef(false);
  const navigate = useNavigate();

  const isEnglishStaff = view === "staff" && staffLanguage === "en";
  const trStaff = useCallback((value) => translateStaffLogin(value, isEnglishStaff ? "en" : "ar"), [isEnglishStaff]);

  const clearNotice = useCallback(() => setFormNotice(null), []);

  const reportError = useCallback((message) => {
    const localizedMessage = trStaff(message);
    setFormNotice({ type: "error", message: localizedMessage });
    // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
    toast.error(localizedMessage);
  }, [trStaff]);

  const resetAllFields = useCallback(() => {
    setStudentId("");
    setFullName("");
    setBranch("");
    setPhone("");
    setSchool("");
    setStaffUsername("");
    setStaffPassword("");
    setShowStaffPassword(false);
    setFormNotice(null);
  }, []);

  const openStaffPortal = useCallback(() => {
    const savedLanguage = readSavedAdminLanguage();
    resetAllFields();
    setStaffLanguage(savedLanguage);
    setView("staff");
    // إشعار success: يؤكد للمستخدم اكتمال الإجراء بنجاح وحفظ النتيجة.
    toast.success(translateStaffLogin("تم فتح بوابة الدخول", savedLanguage));
  }, [resetAllFields]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("teacher") === "1" || params.get("staff") === "1") {
      setStaffLanguage(readSavedAdminLanguage());
      setView("staff");
    }

    const handleStorage = (event) => {
      if (event.key === ADMIN_PREFERENCES_KEY) {
        setStaffLanguage(readSavedAdminLanguage());
        setAdminDarkMode(readSavedAdminDarkMode());
      }
      if (event.key === STAFF_PORTAL_UNLOCKED_KEY) {
        const unlocked = event.newValue === "true";
        setStaffPortalUnlocked(unlocked);
        if (unlocked) setView("staff");
      }
    };

    const handleKeyDown = (event) => {
      if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === "t") {
        event.preventDefault();
        openStaffPortal();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("storage", handleStorage);
      window.clearTimeout(secretTimerRef.current);
    };
  }, [openStaffPortal]);

  const handleLogoClick = () => {
    window.clearTimeout(secretTimerRef.current);

    // Once unlocked on this device, a single logo tap is enough to reopen staff access.
    if (staffPortalUnlocked) {
      if (view !== "staff") openStaffPortal();
      return;
    }

    const nextCount = secretClicksRef.current + 1;
    if (nextCount >= SECRET_CLICK_THRESHOLD) {
      secretClicksRef.current = 0;
      try {
        window.localStorage.setItem(STAFF_PORTAL_UNLOCKED_KEY, "true");
      } catch (error) {
        console.warn("Could not save staff portal activation:", error);
      }
      setStaffPortalUnlocked(true);
      openStaffPortal();
      return;
    }

    secretClicksRef.current = nextCount;
    secretTimerRef.current = window.setTimeout(() => {
      secretClicksRef.current = 0;
    }, SECRET_CLICK_WINDOW_MS);
  };

  const switchToView = (nextView) => {
    setFullName("");
    setBranch("");
    setPhone("");
    setSchool("");
    if (nextView !== "staff") {
      setStaffUsername("");
      setStaffPassword("");
      setShowStaffPassword(false);
    }
    setFormNotice(null);
    setView(nextView);
  };

useBackButton(() => {
  if (loading) return;

  // Close secondary login views first. Back from the main student-login screen
  // exits Android without signing out or clearing the persisted Supabase session.
  if (view !== "student") {
    switchToView("student");
    return;
  }

  return CapacitorApp.exitApp();
});

  // ============ STUDENT LOGIN ============
  const handleStudentLogin = async (event) => {
    event.preventDefault();
    clearNotice();

    const id = studentId.trim();
    if (!/^\d{9}$/.test(id)) {
      reportError("أدخل رقم هوية صحيحًا مكوّنًا من 9 أرقام.");
      return;
    }

    if (loading) return;
    navigationStartedRef.current = false;
    const startTime = Date.now();
    setLoading(true);

    try {
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("id, role")
        .eq("nationalID", id)
        .maybeSingle();

      if (profileError) throw profileError;

      if (!profile) {
        setView("signup");
        setFormNotice({
          type: "info",
          message: "رقم الهوية غير مسجل.",
        });
        // إشعار info: يعرض معلومة أو حالة لا تمثل نجاحًا أو خطأً في النظام.
        toast("أكمل بياناتك لإنشاء حساب.", { icon: "" });
        return;
      }

      if (profile.role !== "student") {
        reportError("هذا الحساب غير مصرح له بالدخول كطالب.");
        return;
      }

      const email = `${id}@${EMAIL_DOMAIN}`;
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: id,
      });

      if (error || !data.user) {
        reportError("تعذّر تسجيل الدخول!");
        return;
      }

      if (!data.session?.user) {
        throw new Error("Authentication session was not created.");
      }

      // إشعار success: يؤكد للمستخدم اكتمال الإجراء بنجاح وحفظ النتيجة.
      toast.success("تم تسجيل الدخول بنجاح.");
      navigationStartedRef.current = true;
      navigate("/dashboard", { replace: true });
    } catch (error) {
      console.error("Student login error:", error);
      reportError("حدث خطأ أثناء تسجيل الدخول.");
    } finally {
      // Do not uncover the login form while the destination route is mounting.
      if (!navigationStartedRef.current) {
        await waitForMinimumLoading(startTime);
        setLoading(false);
      }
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
      reportError("رقم الهوية يجب أن يتكوّن من 9 أرقام.");
      return;
    }
    if (cleanName.split(/\s+/).filter(Boolean).length < 4) {
      reportError("اكتب الاسم الرباعي كاملًا كما هو مسجل.");
      return;
    }
    if (!branch) {
      reportError("اختر الفرع الدراسي للمتابعة.");
      return;
    }
    if (!school) {
      reportError("اختر المدرسة أو المركز التعليمي.");
      return;
    }
    if (!/^(059|056)\d{7}$/.test(cleanPhone)) {
      reportError("أدخل رقم جوال صحيحًا يبدأ بـ 059 أو 056.");
      return;
    }

    if (loading) return;
    navigationStartedRef.current = false;
    const startTime = Date.now();
    setLoading(true);

    try {
      const email = `${id}@${EMAIL_DOMAIN}`;
      const { data: existingProfile, error: lookupError } = await supabase
        .from("profiles")
        .select("id")
        .eq("nationalID", id)
        .maybeSingle();

      if (lookupError) throw lookupError;

      if (existingProfile) {
        setView("student");
        reportError("رقم الهوية مسجل بالفعل.");
        return;
      }

      const { data: signUpData, error: signUpError } =
        await supabase.auth.signUp({
          email,
          password: id,
        });

      if (signUpError) {
        if (
          signUpError.message?.includes("already") ||
          signUpError.message?.includes("duplicate")
        ) {
          setView("student");
          reportError("هذا الحساب موجود بالفعل.");
          return;
        }
        throw signUpError;
      }

      if (!signUpData.user) throw new Error("Signup did not return a user.");

      const { error: profileInsertError } = await supabase
        .from("profiles")
        .insert([
          {
            id: signUpData.user.id,
            nationalID: id,
            name: cleanName,
            role: "student",
            branch,
            phone: cleanPhone,
            school,
          },
        ]);

      if (profileInsertError) {
        await supabase.auth.signOut();
        throw profileInsertError;
      }

      if (!signUpData.session?.user) {
        setView("student");
        setFormNotice({
          type: "info",
          message: "سجل الدخول برقم الهوية للمتابعة.",
        });
        // إشعار success: يؤكد للمستخدم اكتمال الإجراء بنجاح وحفظ النتيجة.
        toast.success("تم إنشاء الحساب بنجاح.");
        return;
      }

      // إشعار success: يؤكد للمستخدم اكتمال الإجراء بنجاح وحفظ النتيجة.
      toast.success("تم إنشاء حسابك بنجاح.");
      navigationStartedRef.current = true;
      navigate("/dashboard", { replace: true });
    } catch (error) {
      console.error("Signup error:", error);
      reportError("لم نتمكن من إنشاء الحساب.");
    } finally {
      if (!navigationStartedRef.current) {
        await waitForMinimumLoading(startTime);
        setLoading(false);
      }
    }
  };

  // ============ STAFF LOGIN ============
  const handleStaffLogin = async (event) => {
    event.preventDefault();
    clearNotice();

    const username = staffUsername.trim();
    const password = staffPassword;

    if (!username || !password) {
      reportError("أدخل اسم المستخدم وكلمة المرور للمتابعة.");
      return;
    }

    if (loading) return;
    navigationStartedRef.current = false;
    const startTime = Date.now();
    setLoading(true);

    try {
      const email = `${username}@${EMAIL_DOMAIN}`;
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data.user || !data.session?.user) {
        reportError("اسم المستخدم أو كلمة المرور غير صحيحة.");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role, name")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profileError) throw profileError;

      if (profile?.role === "teacher") {
        // إشعار success: يؤكد للمستخدم اكتمال الإجراء بنجاح وحفظ النتيجة.
        toast.success(isEnglishStaff ? `${trStaff("مرحبًا بك أ.")} ${profile.name || ""}` : `مرحبًا بك أ. ${profile.name || ""}`);
        navigationStartedRef.current = true;
        navigate("/teacher", { replace: true });
      } else if (profile?.role === "admin") {
        // إشعار success: يؤكد للمستخدم اكتمال الإجراء بنجاح وحفظ النتيجة.
        toast.success(isEnglishStaff ? `${trStaff("مرحبًا بك")} ${profile.name || ""}` : `مرحبًا بك ${profile.name || ""}`);
        navigationStartedRef.current = true;
        navigate("/admin", { replace: true });
      } else {
        await supabase.auth.signOut();
        reportError("لا تمتلك صلاحيات الدخول!");
      }
    } catch (error) {
      console.error("Staff login error:", error);
      await supabase.auth.signOut();
      reportError("حدث خطأ أثناء التحقق من الحساب.");
    } finally {
      if (!navigationStartedRef.current) {
        await waitForMinimumLoading(startTime);
        setLoading(false);
      }
    }
  };

  const meta = isEnglishStaff
    ? { eyebrow: "STAFF ACCESS", heading: "Teachers & Administration Portal", description: "Sign in to continue to your dashboard." }
    : VIEW_META[view];
  const hasErrorNotice = formNotice?.type === "error";

  return (
    <div
      className={`app-viewport ${adminDarkMode ? "is-theme-dark" : ""} ${isEnglishStaff ? "is-admin-english" : ""}`}
      data-theme={adminDarkMode ? "dark" : "light"}
      dir={isEnglishStaff ? "ltr" : "rtl"}
      lang={isEnglishStaff ? "en" : "ar"}
    >
      <div className={`login-container view-${view} ${isEnglishStaff ? "staff-english" : ""}`}>
        <HeroHeader onSecretTrigger={handleLogoClick} language={isEnglishStaff ? "en" : "ar"} />

        <main className="auth-card" aria-busy={loading}>
<div className="card-topline">
<img
  key={view}
  src={brandLogo}
  alt="Maselite"
  className="brand-mark-float"
  draggable="false"
/>
  <span className="card-eyebrow">{meta.eyebrow}</span>
  <h2 className="card-heading">{meta.heading}</h2>
  <p className="card-desc">{meta.description}</p>
</div>

          <FormNotice notice={formNotice} />

          {view === "student" && (
            <form
              onSubmit={handleStudentLogin}
              className="auth-form"
              noValidate
            >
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
                  setStudentId(
                    event.target.value.replace(/\D/g, "").slice(0, 9),
                  );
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

          {view === "signup" && (
            <form
              onSubmit={handleStudentSignup}
              className="auth-form auth-form--compact"
              noValidate
            >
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
                  setStudentId(
                    event.target.value.replace(/\D/g, "").slice(0, 9),
                  );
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
                  setPhone(event.target.value.replace(/\D/g, "").slice(0, 10));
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

          {view === "staff" && (
            <form onSubmit={handleStaffLogin} className="auth-form" noValidate>
              <InputField
                id="staff-username"
                label={trStaff("اسم المستخدم")}
                icon="user"
                variant="staff"
                type="text"
                autoComplete="username"
                value={staffUsername}
                onChange={(event) => {
                  setStaffUsername(event.target.value);
                  clearNotice();
                }}
                placeholder={trStaff("اسم المستخدم")}
                required
                disabled={loading}
                invalid={hasErrorNotice}
                dir="ltr"
              />

              <InputField
                id="staff-password"
                label={trStaff("كلمة المرور")}
                icon="lock"
                variant="password"
                type={showStaffPassword ? "text" : "password"}
                autoComplete="current-password"
                value={staffPassword}
                onChange={(event) => {
                  setStaffPassword(event.target.value);
                  clearNotice();
                }}
                placeholder={trStaff("أدخل كلمة المرور")}
                required
                disabled={loading}
                invalid={hasErrorNotice}
                rightSlot={
                  <button
                    type="button"
                    className="password-toggle"
                    disabled={loading}
                    onClick={() => setShowStaffPassword((visible) => !visible)}
                    aria-label={
                      showStaffPassword
                        ? trStaff("إخفاء كلمة المرور")
                        : trStaff("إظهار كلمة المرور")
                    }
                    aria-pressed={showStaffPassword}
                  >
                    <Icon
                      name={showStaffPassword ? "eyeOff" : "eye"}
                      size={19}
                    />
                  </button>
                }
              />

              <SubmitButton
                loading={loading}
                idleLabel={trStaff("تسجيل الدخول")}
                loadingLabel={trStaff("يرجى الانتظار...")}
              />
            </form>
          )}

          <div className="switch-prompt">
            {view === "student" && (
              <>
                <span className="prompt-text">ليس لديك حساب؟</span>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => switchToView("signup")}
                  className="prompt-link"
                >
                  إنشاء حساب جديد
                </button>
              </>
            )}
            {view === "signup" && (
              <>
                <span className="prompt-text">لديك حساب بالفعل؟</span>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => switchToView("student")}
                  className="prompt-link"
                >
                  تسجيل الدخول
                </button>
              </>
            )}
            {view === "staff" && (
              <button
                type="button"
                disabled={loading}
                onClick={() => switchToView("student")}
                className="prompt-link back-link"
              >
                {trStaff("العودة إلى دخول الطلاب")}
              </button>
            )}
          </div>
        </main>

        <div className="login-footer">
          <Footer />
        </div>
      </div>

      {loading && (
        <div
          className={isEnglishStaff ? "admin-english-loading" : "admin-arabic-loading"}
          dir={isEnglishStaff ? "ltr" : "rtl"}
          lang={isEnglishStaff ? "en" : "ar"}
        >
          <LoadingScreen title={trStaff("جارٍ تسجيل الدخول...")} subtitle={trStaff("لحظات قليلة...")} />
        </div>
      )}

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
          min-height: 190px;
          flex: 0 0 auto;
          position: relative;
          isolation: isolate;
          overflow: hidden;
          display: flex;
          align-items: center;
          direction: rtl;
          padding: 14px 13px 12px 10px;
          margin-bottom: 16px;
          border: 1px solid rgba(190, 214, 242, 0.96);
          border-radius: var(--radius-container);
          background:
            radial-gradient(ellipse at 18% 100%, rgba(92, 153, 225, 0.16), transparent 48%),
            linear-gradient(128deg, #eaf3fd 0%, #dceafb 54%, #edf5fe 100%);
          box-shadow:
            0 12px 26px rgba(35, 91, 151, 0.09),
            inset 0 1px 0 rgba(255, 255, 255, 0.88);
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
          width: 157px;
          height: 177px;
          flex: 0 0 157px;
          align-self: flex-end;
          padding: 0;
          margin: 0 -7px -13px 5px;
          border: 0;
          outline: 0;
          border-radius: 48% 48% 16px 16px;
          background:
            radial-gradient(ellipse at 50% 42%, rgba(255, 255, 255, 0.96) 0%, rgba(255, 255, 255, 0.64) 47%, rgba(255, 255, 255, 0) 76%);
          cursor: pointer;

          transition: transform 180ms ease, filter 180ms ease;
        }

        .teacher-frame::before {
          content: "";
          position: absolute;
          z-index: -1;
          width: 116px;
          height: 116px;
          left: 50%;
          top: 22px;
          transform: translateX(-50%);
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.58);
          box-shadow: 0 8px 24px rgba(65, 117, 180, 0.12);
        }

        .teacher-frame:active {
          transform: scale(0.975);
        }

        .teacher-frame:focus-visible {
          outline: 3px solid rgba(37, 117, 230, 0.45);
          outline-offset: -3px;
          border-radius: 24px;
        }

        .teacher-img {
          position: relative;
          z-index: 1;
          display: block;
          width: 100%;
          height: 100%;
          object-fit: contain;
          object-position: bottom center;
          user-select: none;
          -webkit-user-drag: none;
          filter:
            drop-shadow(0 12px 13px rgba(27, 67, 116, 0.2))
            saturate(1.04)
            contrast(1.025);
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
          margin-top: 4%;
        }

        .hero-kicker {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          margin-bottom: 9px;
          color: #58799f;
          font-size: 10.5px;
          font-weight: 800;
          line-height: 0.5;
          white-space: nowrap;
                    margin-right: 4%;
          margin-bottom: 5%;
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
    margin: 4px 0 0;
    color: var(--ink-muted);
    font-size: 10.5px;
    line-height: 1.55;
    letter-spacing: 0;
    font-weight: 700;
    margin-right: 4%;
    letter-spacing: 13%;
        }

        .hero-bottom-shade {
          position: absolute;
          z-index: 1;
          inset-inline: 0;
          bottom: 0;
          height: 24px;
          pointer-events: none;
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
@keyframes brandMarkEnter {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.95);
    filter: drop-shadow(0 2px 4px rgba(21, 59, 101, 0.08));
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
    filter:
      drop-shadow(0 8px 14px rgba(21, 59, 101, 0.18))
      drop-shadow(0 2px 4px rgba(38, 116, 213, 0.16));
  }
}

@keyframes brandMarkFloat {
  0%, 100% {
    transform: translateY(0);
    filter:
      drop-shadow(0 8px 14px rgba(21, 59, 101, 0.18))
      drop-shadow(0 2px 4px rgba(38, 116, 213, 0.16));
  }
  50% {
    transform: translateY(-4px);
    filter:
      drop-shadow(0 12px 18px rgba(21, 59, 101, 0.22))
      drop-shadow(0 4px 8px rgba(38, 116, 213, 0.2));
  }
}

.brand-mark-float {
  display: block;
  width: 150px;
  height: 54px;
  margin: 0 auto 8px;
  object-fit: contain;
  background: transparent;
  border: 0;
  border-radius: 0;
  user-select: none;
  -webkit-user-drag: none;
  will-change: transform, filter;
  animation:
    brandMarkEnter 520ms cubic-bezier(0.22, 1, 0.36, 1) both,
    brandMarkFloat 3.8s ease-in-out 560ms infinite;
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
.app-viewport .styled-input--password::placeholder,
.app-viewport .styled-input--staff::placeholder {
  direction: rtl;
  text-align: right;
}
.app-viewport .styled-input--numeric::placeholder {
  direction: rtl;
  text-align: right;
}

        .styled-input--numeric,
        .styled-input--staff,
        .styled-input--password {
          direction: rtl;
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

        .login-footer .app-footer p {

        }
.brand-mark-float {
  display: block;
  width: 150px;
  height: 54px;
  margin: 0 auto 8px;
  object-fit: contain;
  background: transparent;
  border: 0;
  border-radius: 0;
  user-select: none;
  -webkit-user-drag: none;
  filter:
    drop-shadow(0 8px 14px rgba(21, 59, 101, 0.18))
    drop-shadow(0 2px 4px rgba(38, 116, 213, 0.16))
    contrast(1.04);
}

        @media (max-width: 370px) {
          .login-container {
            padding-inline: 13px;
          }
          .hero-header {
            min-height: 168px;
            padding-inline: 8px;
          }
          .teacher-frame {
            width: 137px;
            height: 157px;
            flex-basis: 137px;
          }
          .teacher-frame::before {
            width: 102px;
            height: 102px;
            top: 20px;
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


        /* English is enabled only for the staff/admin portal. Student access and signup remain RTL Arabic. */
        .app-viewport.is-admin-english .login-container {
          direction: ltr;
        }
        .app-viewport.is-admin-english .hero-header {
          direction: rtl;
        }
        /* Keep the teacher hero's Arabic-first placement unchanged in English mode.
           Only the copy changes language; the image/text spacing and alignment do not move. */
        .app-viewport.is-admin-english .teacher-meta {
          direction: rtl;
          align-items: flex-start;
          text-align: right;
        }
        .app-viewport.is-admin-english .auth-card,
        .app-viewport.is-admin-english .form-notice,
        .app-viewport.is-admin-english .auth-form,
        .app-viewport.is-admin-english .switch-prompt {
          direction: ltr;
          text-align: left;
        }
        .app-viewport.is-admin-english .field-label,
        .app-viewport.is-admin-english .field-hint,
        .app-viewport.is-admin-english .styled-input {
          text-align: left;
        }
        .app-viewport.is-admin-english .field-icon {
          right: auto;
          left: 15px;
        }
        .app-viewport.is-admin-english .styled-input {
          padding-left: 46px;
          padding-right: 15px;
        }
        .app-viewport.is-admin-english .styled-input--staff,
        .app-viewport.is-admin-english .styled-input--password {
          direction: ltr;
          text-align: left;
        }
        .app-viewport.is-admin-english .styled-input--password {
          padding-left: 46px;
          padding-right: 50px;
        }
        .app-viewport.is-admin-english .password-toggle {
          left: auto;
          right: 7px;
        }
        .app-viewport.is-admin-english .form-notice {
          align-items: center;
        }
        .app-viewport.is-admin-english .login-footer {
          direction: ltr;
        }
        .admin-english-loading {
          direction: ltr !important;
          text-align: left !important;
        }
        .admin-english-loading :is(h1, h2, h3, p, span, [class*="title"], [class*="subtitle"]) {
          direction: ltr !important;
          text-align: left !important;
        }
        .admin-english-loading :is(h1, h2, h3, p, [class*="title"], [class*="subtitle"]) {
          align-self: flex-start;
        }


        /* ============================================================
           ELITE LOGIN — shared AdminDashboard visual system
           The login screen reads the same saved light/dark preference.
        ============================================================ */
        .app-viewport {
          --bg-canvas: #F5F8FD;
          --surface-card: #FFFFFF;
          --surface-field: #EDF2F9;
          --surface-hero-start: #EDF2F9;
          --surface-hero-mid: #E6EFFD;
          --surface-hero-end: #F5F8FD;
          --border-subtle: #C7D3E4;
          --border-card: #E3EAF3;
          --border-hero: #C7D3E4;
          --ink-primary: #14233B;
          --ink-heading: #10213A;
          --ink-body: #465A75;
          --ink-muted: #667892;
          --ink-subtle: #667892;
          --accent: #315FA8;
          --accent-hover: #264D89;
          --accent-on: #FFFFFF;
          --accent-grad-start: #315FA8;
          --accent-grad-end: #264D89;
          --focus-ring: rgba(49, 95, 168, 0.22);
          --danger-bg: #FEE4E2;
          --danger-border: #F3C7C3;
          --danger-ink: #912018;
          --info-bg: #E6EFFD;
          --info-border: #C7D3E4;
          --info-ink: #163B70;
          --radius-container: 25px;
          --radius-field: 16px;
          --shadow-card: 0 8px 24px rgba(25, 48, 79, 0.065);
          --shadow-btn: 0 6px 16px rgba(49, 95, 168, 0.20);
          color-scheme: light;
          min-height: 100dvh;
          color: var(--ink-primary);
          background: var(--bg-canvas);
          font-family: 'Cairo', 'Noto Sans Arabic', -apple-system, BlinkMacSystemFont, sans-serif;
          -webkit-font-smoothing: antialiased;
          text-rendering: optimizeLegibility;
        }

        .app-viewport.is-theme-dark {
          --bg-canvas: #161F2D;
          --surface-card: #202D3F;
          --surface-field: #1B293A;
          --surface-hero-start: #202D3F;
          --surface-hero-mid: #26364A;
          --surface-hero-end: #1B293A;
          --border-subtle: #40516A;
          --border-card: #34465C;
          --border-hero: #40516A;
          --ink-primary: #E5EAF2;
          --ink-heading: #F1F4F8;
          --ink-body: #B4C0CE;
          --ink-muted: #91A0B4;
          --ink-subtle: #91A0B4;
          --accent: #A9C4F0;
          --accent-hover: #BBD0F2;
          --accent-on: #1B3152;
          --accent-grad-start: #A9C4F0;
          --accent-grad-end: #BBD0F2;
          --focus-ring: rgba(169, 196, 240, 0.28);
          --danger-bg: #593937;
          --danger-border: #744640;
          --danger-ink: #F5DEDB;
          --info-bg: #385273;
          --info-border: #526B8B;
          --info-ink: #E3ECF9;
          --shadow-card: 0 8px 24px rgba(4, 10, 20, 0.18);
          --shadow-btn: 0 6px 16px rgba(4, 10, 20, 0.22);
          color-scheme: dark;
        }

        .app-viewport,
        .app-viewport * {
          box-sizing: border-box;
        }

        .app-viewport {
          align-items: stretch;
          justify-content: center;
          overflow-x: hidden;
          overflow-y: auto;
          overscroll-behavior-y: contain;
          scrollbar-color: var(--border-subtle) transparent;
        }

        .app-viewport .login-container {
          width: 100%;
          max-width: 480px;
          min-height: 100dvh;
          height: auto;
          padding: max(18px, env(safe-area-inset-top)) 18px max(16px, env(safe-area-inset-bottom));
          gap: 0;
          background: var(--bg-canvas);
          color: var(--ink-primary);
        }

        .app-viewport .hero-header {
          min-height: 188px;
          margin-bottom: 16px;
          padding: 14px 13px 12px 10px;
          border: 1px solid var(--border-hero);
          border-radius: var(--radius-container);
          background:
            radial-gradient(ellipse at 14% 100%, color-mix(in srgb, var(--accent) 11%, transparent), transparent 48%),
            linear-gradient(132deg, var(--surface-hero-start) 0%, var(--surface-hero-mid) 56%, var(--surface-hero-end) 100%);
          box-shadow: 0 8px 22px rgba(25, 48, 79, 0.055), inset 0 1px 0 rgba(255, 255, 255, 0.55);
        }

        .app-viewport.is-theme-dark .hero-header {
          box-shadow: 0 8px 22px rgba(4, 10, 20, 0.14), inset 0 1px 0 rgba(229, 234, 242, 0.035);
        }

        .app-viewport .hero-orb-one {
          background: color-mix(in srgb, var(--surface-card) 72%, transparent);
        }

        .app-viewport .hero-orb-two {
          background: color-mix(in srgb, var(--accent) 15%, transparent);
        }

        .app-viewport .teacher-frame {
          width: 154px;
          height: 174px;
          flex-basis: 154px;
          margin: 0 -7px -13px 5px;
          background: radial-gradient(ellipse at 50% 42%, color-mix(in srgb, var(--surface-card) 94%, transparent) 0%, color-mix(in srgb, var(--surface-card) 62%, transparent) 48%, transparent 76%);
        }

        .app-viewport .teacher-frame::before {
          background: color-mix(in srgb, var(--surface-card) 76%, transparent);
          box-shadow: 0 8px 22px rgba(25, 48, 79, 0.10);
        }

        .app-viewport .teacher-img {
          filter: drop-shadow(0 10px 12px rgba(20, 35, 59, 0.15)) saturate(1.02) contrast(1.02);
        }

        .app-viewport .teacher-meta {
          margin-top: 0;
          padding: 0 0 8px 2px;
          gap: 0;
        }

        .app-viewport .hero-kicker {
          min-height: 27px;
          margin: 0 0 10px 0;
          padding: 5px 9px;
          border: 1px solid color-mix(in srgb, var(--accent) 14%, transparent);
          border-radius: 999px;
          color: var(--ink-body);
          background: color-mix(in srgb, var(--surface-card) 64%, transparent);
          font-size: 10px;
          font-weight: 800;
          line-height: 1.35;
        }

        .app-viewport .hero-kicker-dot {
          width: 7px;
          height: 7px;
          flex: 0 0 7px;
          background: var(--accent);
          box-shadow: 0 0 0 4px color-mix(in srgb, var(--accent) 13%, transparent);
        }

        .app-viewport .teacher-title {
          color: var(--ink-heading);
          font-size: clamp(15px, 4.2vw, 19px);
          line-height: 1.45;
          letter-spacing: -0.25px;
        }

        .app-viewport .teacher-sub {
    margin: 4px 0 0;
    color: var(--ink-muted);
    font-size: 10.5px;
    line-height: 1.55;
    letter-spacing: 0;
    font-weight: 700;
    /* text-align: center; */
    margin-right: 4%;
    letter-spacing: 13%;
        }

        .app-viewport .hero-bottom-shade {
          height: 22px;
          background: linear-gradient(to bottom, transparent, color-mix(in srgb, var(--surface-hero-end) 62%, transparent));
        }

        .app-viewport .auth-card {
          padding: 23px 21px 18px;
          border: 1px solid var(--border-card);
          border-radius: var(--radius-container);
          background: var(--surface-card);
          box-shadow: var(--shadow-card);
          color: var(--ink-primary);
        }

        .app-viewport .card-topline {
          margin-bottom: 20px;
        }

        .app-viewport .brand-mark-float {
          width: 148px;
          height: 52px;
          margin-bottom: 10px;
          filter: drop-shadow(0 5px 10px rgba(20, 35, 59, 0.12));
          animation: brandMarkEnter 420ms cubic-bezier(0.22, 1, 0.36, 1) both;
          will-change: transform, opacity;
        }

        .app-viewport .card-eyebrow {
          margin-bottom: 5px;
          color: var(--accent);
          font-size: 10.5px;
          font-weight: 800;
          letter-spacing: 0;
        }

        .app-viewport .card-heading {
          color: var(--ink-heading);
          font-size: 22px;
          line-height: 1.4;
          letter-spacing: -0.35px;
        }

        .app-viewport .card-desc {
          max-width: 31ch;
          margin-top: 6px;
          color: var(--ink-muted);
          font-size: 12px;
          line-height: 1.75;
        }

        .app-viewport .form-notice {
          align-items: center;
          padding: 11px 13px;
          margin-bottom: 17px;
          border-radius: 15px;
          color: var(--danger-ink);
          background: var(--danger-bg);
          border: 1px solid var(--danger-border);
        }

        .app-viewport .form-notice--info {
          color: var(--info-ink);
          background: var(--info-bg);
          border-color: var(--info-border);
        }

        .app-viewport .notice-mark {
          color: var(--surface-card);
          background: var(--danger-ink);
        }

        .app-viewport .form-notice--info .notice-mark {
          color: var(--info-ink);
          background: color-mix(in srgb, var(--info-ink) 12%, var(--surface-card));
        }

        .app-viewport .auth-form {
          gap: 18px;
        }

        .app-viewport .auth-form--compact {
          gap: 14px;
        }

        .app-viewport .form-group {
          gap: 7px;
        }

        .app-viewport .field-label {
          color: var(--ink-body);
          font-size: 12px;
          font-weight: 800;
        }

        .app-viewport .required-star {
          color: var(--danger-ink);
        }

        .app-viewport .field-icon {
          color: var(--ink-muted);
          width: 19px;
          height: 19px;
        }

        .app-viewport .styled-input {
          height: 56px;
          padding-inline: 46px 15px;
          border: 1px solid var(--border-subtle);
          border-radius: var(--radius-field);
          background: var(--surface-field);
          color: var(--ink-primary);
          font-family: inherit;
          font-size: 14px;
          font-weight: 700;
          transition: border-color 160ms ease, background-color 160ms ease, box-shadow 160ms ease;
        }

        .app-viewport .styled-input::placeholder {
          color: var(--ink-muted);
          opacity: 0.78;
          font-size: 12px;
          font-weight: 500;
        }

        .app-viewport .styled-input:focus {
          border-color: var(--accent);
          background: var(--surface-card);
          box-shadow: 0 0 0 3px var(--focus-ring);
        }

        .app-viewport .input-wrap:focus-within .field-icon {
          color: var(--accent);
        }

        .app-viewport .styled-input[aria-invalid='true'] {
          border-color: var(--danger-ink);
          background: var(--danger-bg);
        }

        .app-viewport .styled-input[aria-invalid='true']:focus {
          border-color: var(--danger-ink);
          box-shadow: 0 0 0 3px color-mix(in srgb, var(--danger-ink) 18%, transparent);
        }

        .app-viewport .styled-input--select {
          padding-left: 43px;
        }

        .app-viewport .styled-input--select.is-placeholder {
          color: var(--ink-muted);
        }

        .app-viewport .styled-input--select.has-value {
          color: var(--ink-primary);
        }

        .app-viewport .select-chevron {
          color: var(--ink-muted);
        }

        .app-viewport .password-toggle {
          width: 44px;
          height: 44px;
          left: 6px;
          border-radius: 12px;
          color: var(--ink-muted);
        }

        .app-viewport .password-toggle:active:not(:disabled) {
          color: var(--accent);
          background: color-mix(in srgb, var(--accent) 12%, transparent);
        }

        .app-viewport .field-hint {
          margin-top: 0;
          color: var(--ink-muted);
          font-size: 10.5px;
          line-height: 1.6;
        }

        .app-viewport .primary-btn {
          min-height: 56px;
          margin-top: 1px;
          border: 1px solid var(--accent);
          border-radius: 16px;
          color: var(--accent-on);
          background: linear-gradient(135deg, var(--accent-grad-start) 0%, var(--accent-grad-end) 100%);
          box-shadow: var(--shadow-btn);
          font-size: 14px;
          font-weight: 900;
          letter-spacing: 0;
        }

        .app-viewport .primary-btn:hover:not(:disabled) {
          background: var(--accent-hover);
          box-shadow: var(--shadow-btn);
        }

        .app-viewport .primary-btn:active:not(:disabled) {
          transform: scale(0.988);
          box-shadow: none;
        }

        .app-viewport .primary-btn:disabled {
          color: var(--ink-muted);
          background: var(--surface-field);
          border-color: var(--border-subtle);
          opacity: 1;
        }

        .app-viewport .primary-btn:disabled .btn-spinner {
          border-color: color-mix(in srgb, var(--ink-muted) 30%, transparent);
          border-top-color: var(--accent);
        }

        .app-viewport .form-assurance {
          margin-top: -3px;
          color: var(--ink-muted);
          font-size: 10.5px;
        }

        .app-viewport .form-assurance svg {
          color: var(--accent);
        }

        .app-viewport .switch-prompt {
          min-height: 48px;
          margin-top: 16px;
          padding-top: 12px;
          border-top: 1px solid var(--border-card);
          color: var(--ink-muted);
          gap: 4px 7px;
          font-size: 12px;
        }

        .app-viewport .prompt-text {
          color: var(--ink-muted);
          font-weight: 600;
        }

        .app-viewport .prompt-link {
          min-height: 42px;
          padding: 6px 11px;
          border-radius: 11px;
          color: var(--accent);
          font-weight: 900;
          transition: background-color 150ms ease, transform 150ms ease;
        }

        .app-viewport .prompt-link:hover:not(:disabled),
        .app-viewport .prompt-link:active:not(:disabled) {
          color: var(--accent);
          background: color-mix(in srgb, var(--accent) 10%, transparent);
        }

        .app-viewport .prompt-link:active:not(:disabled) {
          transform: scale(0.98);
        }

        .app-viewport .login-footer {
          padding-top: 14px;
          color: var(--ink-muted);
        }

        .app-viewport button:focus-visible,
        .app-viewport input:focus-visible,
        .app-viewport select:focus-visible {
          outline: 2px solid color-mix(in srgb, var(--accent) 72%, transparent);
          outline-offset: 2px;
        }

        .app-viewport button:disabled {
          cursor: not-allowed;
        }

        .app-viewport.is-theme-dark .brand-mark-float {
          filter: drop-shadow(0 5px 12px rgba(0, 0, 0, 0.24)) brightness(0.98);
        }

        .app-viewport.is-theme-dark .teacher-img {
          filter: drop-shadow(0 10px 13px rgba(0, 0, 0, 0.28)) saturate(0.96) contrast(1.02);
        }

        .app-viewport.is-theme-dark .form-assurance svg {
          color: var(--accent);
        }

        @media (max-width: 370px) {
          .app-viewport .login-container {
            padding-inline: 13px;
          }
          .app-viewport .hero-header {
            min-height: 164px;
            padding-inline: 8px;
          }
          .app-viewport .teacher-frame {
            width: 133px;
            height: 153px;
            flex-basis: 133px;
          }
          .app-viewport .teacher-frame::before {
            width: 100px;
            height: 100px;
          }
          .app-viewport .hero-kicker {
            font-size: 9px;
          }
          .app-viewport .teacher-title {
            font-size: 14px;
          }
          .app-viewport .teacher-sub {
            font-size: 9.5px;
          }
          .app-viewport .auth-card {
            padding: 20px 15px 16px;
          }
          .app-viewport .styled-input,
          .app-viewport .primary-btn {
            min-height: 54px;
            height: 54px;
          }
        }

        @media (max-height: 760px) {
          .app-viewport .login-container {
            padding-top: max(12px, env(safe-area-inset-top));
            padding-bottom: max(12px, env(safe-area-inset-bottom));
          }
          .app-viewport .hero-header {
            min-height: 158px;
            margin-bottom: 13px;
          }
          .app-viewport .teacher-frame {
            width: 137px;
            height: 153px;
            flex-basis: 137px;
          }
          .app-viewport .auth-card {
            padding-top: 19px;
            padding-bottom: 16px;
          }
          .app-viewport .brand-mark-float {
            height: 46px;
            margin-bottom: 7px;
          }
          .app-viewport .card-topline {
            margin-bottom: 15px;
          }
          .app-viewport .auth-form {
            gap: 14px;
          }
          .app-viewport .auth-form--compact {
            gap: 12px;
          }
        }

        @media (min-width: 600px) {
          .app-viewport {
            padding: 24px 16px;
            align-items: center;
          }
          .app-viewport .login-container {
            min-height: calc(100dvh - 48px);
            border: 1px solid var(--border-card);
            border-radius: 30px;
            box-shadow: var(--shadow-card);
            overflow: visible;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .app-viewport *,
          .app-viewport *::before,
          .app-viewport *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
            scroll-behavior: auto !important;
          }
        }

        /* Final input alignment: reserve space on the same side as each icon. */
        .app-viewport .input-wrap {
          min-width: 0;
        }

        .app-viewport .styled-input {
          min-width: 0;
          padding-left: 15px;
          padding-right: 51px;
          text-overflow: ellipsis;
        }

        /* Numeric inputs keep LTR values, but their leading icon remains on the RTL side. */
        .app-viewport .styled-input--numeric {
          direction: ltr;
          text-align: right;
          padding-left: 15px;
          padding-right: 51px;
        }

        /* Selects have an icon on the right and a chevron on the left. */
        .app-viewport .styled-input--select {
          padding-left: 47px;
          padding-right: 51px;
        }

        /* Password fields reserve room for both the field icon and visibility control. */
.app-viewport .styled-input--staff {
  direction: auto;
  text-align: start;
  padding-left: 51px;
  padding-right: 51px;
}

        .app-viewport .styled-input::placeholder {
          max-width: 100%;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .app-viewport.is-admin-english .styled-input {
          padding-left: 51px;
          padding-right: 15px;
          text-align: left;
        }
.app-viewport .styled-input--staff:placeholder-shown {
  direction: auto;
  text-align: auto;
}

.app-viewport .styled-input--staff:not(:placeholder-shown) {
  direction: auto;
  text-align: start;
}

        .app-viewport.is-admin-english .styled-input--staff {
          padding-left: 51px;
          padding-right: 15px;
        }

        .app-viewport.is-admin-english .styled-input--password {
          padding-left: 51px;
          padding-right: 51px;
        }

        .app-viewport.is-admin-english .styled-input--select {
          padding-left: 51px;
          padding-right: 47px;
        }

        .app-viewport.is-admin-english .styled-input::placeholder {
          direction: ltr;
          text-align: left;
        }

        @media (max-width: 370px) {
          .app-viewport .styled-input,
          .app-viewport .styled-input--numeric,
          .app-viewport .styled-input--select {
            padding-right: 48px;
          }

          .app-viewport .styled-input--select {
            padding-left: 43px;
          }

          .app-viewport .styled-input--password {
            padding-left: 48px;
            padding-right: 48px;
          }

          .app-viewport.is-admin-english .styled-input,
          .app-viewport.is-admin-english .styled-input--staff {
            padding-left: 48px;
            padding-right: 13px;
          }

          .app-viewport.is-admin-english .styled-input--password {
            padding-left: 48px;
            padding-right: 48px;
          }
        }
      `}</style>
    </div>
  );
}
