import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { toast } from "../utils/toast";
import LoadingScreen from "../components/LoadingScreen";
import { useBackButton } from "../hooks/useBackButton";
import { triggerHaptic } from "../utils/haptics";

const LOGO_URL = "https://i.imgur.com/U5iofms.png";

const ORDINALS = [
  "الأول", "الثاني", "الثالث", "الرابع", "الخامس",
  "السادس", "السابع", "الثامن", "التاسع", "العاشر",
];
const OPTION_LETTERS = ["a", "b", "c", "d"];
const OPTION_LABELS = ["A", "B", "C", "D"];
const isEnglish = (text) => typeof text === "string" && /[a-zA-Z]/.test(text);

function Icon({ name, size = 20, strokeWidth = 2 }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  const paths = {
    back: <><path d="m15 18-6-6 6-6" /><path d="M9 12h11" /></>,
    grid: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    close: <><path d="m18 6-12 12" /><path d="m6 6 12 12" /></>,
    minus: <path d="M5 12h14" />,
    chevron: <path d="m6 9 6 6 6-6" />,
    expand: <><path d="M8 3H5a2 2 0 0 0-2 2v3" /><path d="M16 3h3a2 2 0 0 1 2 2v3" /><path d="M21 16v3a2 2 0 0 1-2 2h-3" /><path d="M3 16v3a2 2 0 0 0 2 2h3" /></>,
    collapse: <><path d="M8 3v5H3" /><path d="M16 3v5h5" /><path d="M3 16h5v5" /><path d="M21 16h-5v5" /></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z" /><path d="M4 5.5v13A2.5 2.5 0 0 1 6.5 16H20" /></>,
    logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></>,
    award: <><circle cx="12" cy="8" r="6" /><path d="m8.2 13-1.1 8L12 18l4.9 3-1.1-8" /></>,
  };

  return <svg {...common}>{paths[name] || null}</svg>;
}

function ResultArtwork({ kind = "review", size = 76, className = "" }) {
  const shared = {
    width: size,
    height: size,
    viewBox: "0 0 112 88",
    fill: "none",
    role: "presentation",
    "aria-hidden": true,
    className,
  };

  const artwork = {
    correct: (
      <>
        <ellipse cx="55" cy="75" rx="34" ry="5" fill="#176F67" opacity=".08" />
        <path d="M22 21 68 12l17 13-8 48-49 4-7-56Z" fill="#D9F0EC" opacity=".9" />
        <path d="m67 12 1 14 17-1" fill="#B8DED5" />
        <rect x="27" y="17" width="48" height="55" rx="8" fill="#FFFFFF" stroke="#B7D9CE" strokeWidth="1.7" />
        <path d="M37 32h26M37 40h19M37 48h15" stroke="#9CC8B9" strokeWidth="3" strokeLinecap="round" />
        <circle cx="75" cy="60" r="17" fill="#176F67" opacity=".12" />
        <circle cx="72" cy="56" r="15" fill="#D9F0EC" stroke="#83C9B4" strokeWidth="1.6" />
        <path d="m65 56 5 5 9-11" stroke="#176F67" strokeWidth="3.3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="m20 13 2.5 5 5 2.5-5 2.5-2.5 5-2.5-5-5-2.5 5-2.5 2.5-5Z" fill="#82C7B2" />
        <circle cx="91" cy="28" r="3" fill="#A9D9C9" />
      </>
    ),
    wrong: (
      <>
        <ellipse cx="55" cy="75" rx="34" ry="5" fill="#B42318" opacity=".07" />
        <path d="m25 18 49-5 10 12-5 47-49 4-5-58Z" fill="#FEE4E2" />
        <rect x="27" y="16" width="49" height="56" rx="8" fill="#FFFFFF" stroke="#EDC5C1" strokeWidth="1.7" />
        <path d="M37 31h25M37 40h19M37 49h12" stroke="#E6B6B1" strokeWidth="3" strokeLinecap="round" />
        <circle cx="75" cy="58" r="17" fill="#FEE4E2" stroke="#E9B5AF" strokeWidth="1.6" />
        <path d="m69 52 12 12m0-12L69 64" stroke="#B42318" strokeWidth="3.2" strokeLinecap="round" />
        <path d="m19 16 2 4 4 2-4 2-2 4-2-4-4-2 4-2 2-4Z" fill="#E7AAA4" />
        <circle cx="91" cy="29" r="3" fill="#F0C2BD" />
      </>
    ),
    unanswered: (
      <>
        <ellipse cx="55" cy="75" rx="34" ry="5" fill="#9A5B0B" opacity=".07" />
        <rect x="26" y="14" width="49" height="59" rx="8" fill="#FFFFFF" stroke="#EBD7B2" strokeWidth="1.7" />
        <path d="M37 29h26M37 38h19M37 47h12" stroke="#E9D3A9" strokeWidth="3" strokeLinecap="round" />
        <circle cx="74" cy="57" r="18" fill="#FFF0D2" stroke="#E7C98F" strokeWidth="1.7" />
        <path d="M74 46v12l8 5" stroke="#9A5B0B" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="m20 16 2 4 4 2-4 2-2 4-2-4-4-2 4-2 2-4Z" fill="#E9C98C" />
        <circle cx="91" cy="28" r="3" fill="#F1D9A9" />
      </>
    ),
    score: (
      <>
        <ellipse cx="55" cy="77" rx="37" ry="5" fill="#315FA8" opacity=".08" />
        <path d="m37 49-7 27 18-8 7 11 7-11 18 8-7-27" fill="#AFC8EB" />
        <path d="m37 49-7 27 18-8 7 11V49" fill="#D2E1F4" />
        <path d="m75 49 7 27-18-8-7 11V49" fill="#8DAEDC" />
        <circle cx="56" cy="35" r="25" fill="#E6EFFD" stroke="#B7CBE8" strokeWidth="2" />
        <circle cx="56" cy="35" r="18" fill="#FFFFFF" stroke="#7DA1D2" strokeWidth="1.7" />
        <path d="m56 22 4 8 9 1-6.5 6.2 1.6 9-8.1-4.3-8.1 4.3 1.6-9-6.5-6.2 9-1 4-8Z" fill="#4A77C7" />
        <path d="m18 23 2 4 4 2-4 2-2 4-2-4-4-2 4-2 2-4Z" fill="#9EBBE4" />
        <circle cx="91" cy="18" r="3" fill="#AFC8EB" />
      </>
    ),
    review: (
      <>
        <ellipse cx="56" cy="75" rx="39" ry="5" fill="#315FA8" opacity=".08" />
        <path d="M13 25c13-7 27-5 43 3v39c-16-8-30-10-43-3V25Z" fill="#D8E6F8" stroke="#AFC5E4" strokeWidth="1.5" />
        <path d="M99 25c-13-7-27-5-43 3v39c16-8 30-10 43-3V25Z" fill="#E1F1ED" stroke="#B8D9D0" strokeWidth="1.5" />
        <path d="M56 28v39M23 36c8-2 16 0 24 4M23 45c8-2 16 0 24 4M89 36c-8-2-16 0-24 4M89 45c-8-2-16 0-24 4" stroke="#83A7D2" strokeWidth="2.2" strokeLinecap="round" />
        <path d="m72 13 12 4-8 24-12-4 8-24Z" fill="#4A77C7" />
        <path d="m64 37-2 8 8-4" fill="#E3B56B" />
        <circle cx="91" cy="18" r="3" fill="#A6D5C8" />
      </>
    ),
    map: (
      <>
        <ellipse cx="56" cy="76" rx="39" ry="5" fill="#315FA8" opacity=".08" />
        <rect x="17" y="12" width="78" height="61" rx="10" fill="#FFFFFF" stroke="#C7D8ED" strokeWidth="1.8" />
        <rect x="26" y="21" width="25" height="18" rx="4" fill="#D9F0EC" />
        <rect x="57" y="21" width="29" height="18" rx="4" fill="#FEE4E2" />
        <rect x="26" y="46" width="25" height="17" rx="4" fill="#E6EFFD" />
        <rect x="57" y="46" width="29" height="17" rx="4" fill="#FFF0D2" />
        <path d="m33 30 4 4 7-8" stroke="#176F67" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="m66 26 10 10m0-10L66 36" stroke="#B42318" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M34 54h9m-9 5h6M66 55h11" stroke="#4A77C7" strokeWidth="2.3" strokeLinecap="round" />
        <circle cx="90" cy="13" r="4" fill="#AFC8EB" />
      </>
    ),
    book: (
      <>
        <ellipse cx="56" cy="75" rx="36" ry="5" fill="#315FA8" opacity=".08" />
        <path d="M15 22c13-6 27-4 41 4v41c-14-8-28-10-41-4V22Z" fill="#E6EFFD" stroke="#B8CDE9" strokeWidth="1.6" />
        <path d="M97 22c-13-6-27-4-41 4v41c14-8 28-10 41-4V22Z" fill="#FFFFFF" stroke="#B8CDE9" strokeWidth="1.6" />
        <path d="M56 26v41M25 33c8-2 16 0 23 4M25 43c8-2 16 0 23 4M87 33c-8-2-16 0-23 4M87 43c-8-2-16 0-23 4" stroke="#8FAED8" strokeWidth="2.5" strokeLinecap="round" />
        <path d="m72 12 12 4-7 23-12-4 7-23Z" fill="#176F67" />
      </>
    ),
  };

  return <svg {...shared}>{artwork[kind] || artwork.review}</svg>;
}

function ResultStat({ tone, value, label }) {
  return (
    <div className={`qr-stat qr-stat-${tone}`}>
      <span className="qr-stat-visual">
        <ResultArtwork kind={tone} size={62} />
      </span>
      <span className="qr-stat-copy">
        <strong>{value}</strong>
        <small>{label}</small>
      </span>
    </div>
  );
}

function QuestionStatusArtwork({ status }) {
  return (
    <span className={`qr-question-art ${status}`} aria-hidden="true">
      <ResultArtwork kind={status} size={48} />
    </span>
  );
}

export default function QuizResult() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state;

  const [filter, setFilter] = useState("all");
  const [expandedIds, setExpandedIds] = useState({});
  const [mapOpen, setMapOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const rowRefs = useRef({});
  const sheetRef = useRef(null);
  const reviewSectionRef = useRef(null);

  const questions = state?.questions ?? [];
  const selectedAnswers = state?.selectedAnswers ?? {};

  const enrichedQuestions = useMemo(() => {
    return questions.map((q, idx) => {
      const rawAnswer = selectedAnswers?.[q.id];
      const isUnanswered = rawAnswer === undefined || rawAnswer === null;
      const userAnswerIndex = isUnanswered ? undefined : Number.parseInt(rawAnswer, 10);
      const correctAnswerIndex = Number.parseInt(q.correct_option, 10);
      const isCorrect = !isUnanswered && userAnswerIndex === correctAnswerIndex;
      const degree = Number(q.degree ?? 1);
      const status = isCorrect ? "correct" : isUnanswered ? "unanswered" : "wrong";
      const classification = q.classification || (q.passage_id ? "Reading" : "");

      return {
        q,
        idx,
        userAnswerIndex,
        correctAnswerIndex,
        isUnanswered,
        isCorrect,
        degree,
        status,
        classification,
      };
    });
  }, [questions, selectedAnswers]);

  const counts = useMemo(() => {
    const result = {
      correct: 0,
      wrong: 0,
      unanswered: 0,
      total: enrichedQuestions.length,
    };
    enrichedQuestions.forEach((item) => {
      result[item.status] += 1;
    });
    return result;
  }, [enrichedQuestions]);

  const filteredQuestions = useMemo(() => {
    if (filter === "all") return enrichedQuestions;
    if (filter === "review") {
      return enrichedQuestions.filter((item) => item.status !== "correct");
    }
    return enrichedQuestions.filter((item) => item.status === filter);
  }, [enrichedQuestions, filter]);

  const allFilteredExpanded =
    filteredQuestions.length > 0 &&
    filteredQuestions.every((item) => Boolean(expandedIds[item.q.id]));

  useBackButton(() => {
    if (mapOpen) {
      setMapOpen(false);
      return;
    }
    navigate("/dashboard", { replace: true, state: { fromResult: true } });
  });

  useEffect(() => {
    if (!state) navigate("/dashboard", { replace: true });
  }, [state, navigate]);

  useEffect(() => {
    document.title = state?.subjectName
      ? `${state.subjectName} — النتيجة`
      : "نتيجة الاختبار";
  }, [state?.subjectName]);

  useEffect(() => {
    const initial = {};
    // Keep the review list calm on first load: open the first item that needs
    // attention, then let the student move through the rest deliberately.
    const firstItemToReview = enrichedQuestions.find((item) => !item.isCorrect);
    if (firstItemToReview) initial[firstItemToReview.q.id] = true;
    setExpandedIds(initial);
  }, [enrichedQuestions]);

  useEffect(() => {
    if (!mapOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event) => {
      if (event.key === "Escape") setMapOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mapOpen]);

  const handleLogout = useCallback(async () => {
    await triggerHaptic("Medium");
    const startTime = Date.now();
    const minLoadingMs = 600;
    setLoggingOut(true);

    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      const elapsed = Date.now() - startTime;
      await new Promise((resolve) => setTimeout(resolve, Math.max(0, minLoadingMs - elapsed)));
      navigate("/login", { replace: true });
    } catch (err) {
      console.error("Logout error:", err);
      const elapsed = Date.now() - startTime;
      await new Promise((resolve) => setTimeout(resolve, Math.max(0, minLoadingMs - elapsed)));
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error("تعذر تسجيل الخروج");
      setLoggingOut(false);
    }
  }, [navigate]);

  const toggleExpand = useCallback(async (qId) => {
    setExpandedIds((prev) => ({ ...prev, [qId]: !prev[qId] }));
    await triggerHaptic("Light");
  }, []);

  const handleFilterChange = async (nextFilter) => {
    setFilter(nextFilter);
    await triggerHaptic("Light");
  };

  const toggleExpandAll = async () => {
    await triggerHaptic("Light");
    setExpandedIds((prev) => {
      const next = { ...prev };
      if (allFilteredExpanded) {
        filteredQuestions.forEach((item) => delete next[item.q.id]);
      } else {
        filteredQuestions.forEach((item) => { next[item.q.id] = true; });
      }
      return next;
    });
  };

  const jumpToQuestion = useCallback(async (qId) => {
    setMapOpen(false);
    setFilter("all");
    setExpandedIds((prev) => ({ ...prev, [qId]: true }));
    await triggerHaptic("Light");
    window.setTimeout(() => {
      rowRefs.current[qId]?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 180);
  }, []);

  const jumpToAdjacentQuestion = useCallback((currentId, direction) => {
    const currentIndex = enrichedQuestions.findIndex(
      (item) => String(item.q.id) === String(currentId),
    );
    const nextItem = enrichedQuestions[currentIndex + direction];
    if (nextItem) jumpToQuestion(nextItem.q.id);
  }, [enrichedQuestions, jumpToQuestion]);

  const openReviewQuestions = useCallback(async () => {
    setFilter("review");
    await triggerHaptic("Light");
    window.setTimeout(() => {
      reviewSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  }, []);

  const getOrdinal = (index) => ORDINALS[index] || `${index + 1}`;

  const renderOptionContent = (q, optionIndex) => {
    if (optionIndex === undefined || Number.isNaN(optionIndex)) return null;

    const letter = OPTION_LETTERS[optionIndex];
    const badge = OPTION_LABELS[optionIndex] || `${optionIndex + 1}`;
    const imageUrl = letter ? q[`image_option_${letter}`] : null;
    const optionText = q.options?.[optionIndex] ?? "";
    const english = isEnglish(optionText);

    if (imageUrl) {
      return (
        <div className="qr-option-media">
          <span className="qr-option-key">{badge}</span>
          <img src={imageUrl} alt={`Option ${badge}`} loading="lazy" />
        </div>
      );
    }

    return (
      <div className={`qr-option-row ${english ? "is-ltr" : "is-rtl"}`}>
        <span className="qr-option-key">{badge}</span>
        <span className="qr-option-text">{optionText}</span>
      </div>
    );
  };

  if (!state) return null;

  const {
    score = 0,
    totalPossible = 0,
    studentName = "طالب",
    subjectName,
    testTitle,
    autoSubmitted = false,
  } = state;

  const title = testTitle || subjectName || "نتيجة الاختبار";
  const safeScore = Number(score) || 0;
  const safeTotal = Number(totalPossible) || 0;

  const reviewCount = counts.wrong + counts.unanswered;
  const filters = [
    { id: "all", label: "كل الأسئلة", count: counts.total },
    ...(reviewCount > 0
      ? [{ id: "review", label: "تحتاج مراجعة", count: reviewCount }]
      : []),
    { id: "wrong", label: "إجابات خاطئة", count: counts.wrong },
    ...(counts.unanswered > 0
      ? [{ id: "unanswered", label: "لم تتم الإجابة", count: counts.unanswered }]
      : []),
    { id: "correct", label: "إجابات صحيحة", count: counts.correct },
  ];

  return (
    <div className="qr-app" dir="rtl">
      <header className="qr-topbar">
        <button
          className="qr-icon-button"
          type="button"
          onClick={() => navigate("/dashboard", { replace: true, state: { fromResult: true } })}
          aria-label="العودة إلى لوحة الطالب"
        >
          <Icon name="back" size={19} />
        </button>

        <div className="qr-topbar-logo-slot" aria-label="شعار منصة النخبة">
          <img
            src={LOGO_URL}
            alt="شعار منصة النخبة"
            className="qr-topbar-logo-img"
            draggable={false}
          />
        </div>

        <button
          className="qr-map-button"
          type="button"
          onClick={() => { setMapOpen(true); triggerHaptic("Light"); }}
          aria-label="فتح خريطة الأسئلة"
        >
          <Icon name="grid" size={19} />
        </button>
      </header>

      <main className="qr-content">
        {autoSubmitted && (
          <div className="qr-auto-banner" role="status">
            <span className="qr-banner-icon"><Icon name="check" size={17} /></span>
            <span>تم تسليم الاختبار تلقائيًا وحفظ إجاباتك.</span>
          </div>
        )}

        <section className="qr-result-card" aria-label="ملخص النتيجة">
          <div className="qr-result-card-top">
            <div className="qr-brand">
              <span className="qr-brand-mark"><ResultArtwork kind="book" size={42} /></span>
              <span>{subjectName || "منصة الاختبارات"}</span>
            </div>
            <span className="qr-result-tag"><Icon name="check" size={13} /> اكتمل الاختبار</span>
          </div>

          <div className="qr-student-block">
            <span className="qr-muted-label">اسم الطالب:</span>
            <h1>{studentName}</h1>
            <p>{title}</p>
          </div>

          <div className="qr-score-panel" aria-label={`الدرجة النهائية ${safeScore} من ${safeTotal}`}>
            <div className="qr-score-copy">
              <span className="qr-score-eyebrow">
                <ResultArtwork kind="score" size={42} />
                الدرجة النهائية
              </span>
              <strong>نتيجتك في هذا الاختبار</strong>
              <small>تم حفظ إجاباتك واحتساب درجتك.</small>
            </div>
            <div className="qr-score-number" aria-label={`${safeScore} من ${safeTotal}`}>
              <strong>{safeScore}</strong>
              <span className="qr-score-divider">/</span>
              <span className="qr-score-total">{safeTotal > 0 ? safeTotal : "—"}</span>
            </div>
            <span className="qr-score-decoration" aria-hidden="true">
              <ResultArtwork kind="score" size={88} />
            </span>
          </div>

          <div className="qr-breakdown">
            <div className="qr-breakdown-heading">
              <div>
                <span className="qr-section-overline">ملخص الإجابات</span>
                <strong>كيف كان أداؤك؟</strong>
              </div>
              <span className="qr-question-total">{counts.total} سؤال</span>
            </div>
            <div className="qr-stats-grid">
              <ResultStat tone="correct" value={counts.correct} label="إجابات صحيحة" />
              <ResultStat tone="wrong" value={counts.wrong} label="إجابات خاطئة" />
              <ResultStat tone="unanswered" value={counts.unanswered} label="أسئلة متروكة" />
            </div>
          </div>
        </section>

        {state.testId && (
          <button
            type="button"
            className="qr-enter-review-button"
            onClick={() => {
              triggerHaptic("Light");
              navigate(`/quiz/${state.testId}`, {
                replace: true,
                // Keep the result payload so Android Back from review can
                // restore the exact result screen without another database read.
                state: { enterReview: true, resultState: state },
              });
            }}
          >
            <span className="qr-enter-review-icon"><ResultArtwork kind="review" size={50} /></span>
            <span className="qr-enter-review-copy">
              <strong>العودة إلى الاختبار</strong>
              <small>افتح وضع المراجعة داخل الاختبار لمراجعة إجاباتك.</small>
            </span>

<Icon name="back" size={18} />
          </button>
        )}

        <section className="qr-review-section" ref={reviewSectionRef}>
          <div className="qr-section-heading">
            <div>
              <span className="qr-section-overline">مراجعة الاختبار</span>
              <h2>مراجعة إجاباتك</h2>
              <p>راجع اختياراتك، وتعرّف على الإجابة الصحيحة والدرجة التي حصلت عليها في كل سؤال.</p>
            </div>
            <button className="qr-expand-button" type="button" onClick={toggleExpandAll}>
              <Icon name={allFilteredExpanded ? "collapse" : "expand"} size={17} />
              <span>{allFilteredExpanded ? "طي الكل" : "توسيع الكل"}</span>
            </button>
          </div>

          <div className="qr-filter-scroller" role="tablist" aria-label="تصفية الأسئلة">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={filter === item.id}
                className={`qr-filter-chip ${filter === item.id ? "active" : ""}`}
                onClick={() => handleFilterChange(item.id)}
              >
                {item.label}
                <span>{item.count}</span>
              </button>
            ))}
          </div>

          <div className="qr-question-list" aria-label="قائمة الأسئلة">
            {filteredQuestions.length === 0 ? (
              <div className="qr-empty-state">
                <span className="qr-empty-icon"><ResultArtwork kind="book" size={76} /></span>
                <strong>لا توجد أسئلة هنا</strong>
                <p>لا توجد أسئلة ضمن هذا التصنيف.</p>
              </div>
            ) : (
              filteredQuestions.map((item) => {
                const {
                  q,
                  idx,
                  userAnswerIndex,
                  correctAnswerIndex,
                  isUnanswered,
                  isCorrect,
                  degree,
                  status,
                  classification,
                } = item;
                const isOpen = Boolean(expandedIds[q.id]);
                const isEng = isEnglish(q.question_text);

                return (
                  <article
                    key={q.id}
                    ref={(el) => { rowRefs.current[q.id] = el; }}
                    className={`qr-question-item ${isOpen ? "is-open" : ""}`}
                  >
                    <button
                      type="button"
                      className="qr-question-trigger"
                      onClick={() => toggleExpand(q.id)}
                      aria-expanded={isOpen}
                      aria-controls={`qr-question-details-${q.id}`}
                    >
                      <QuestionStatusArtwork status={status} />

                      <span className="qr-question-main">
                        <span className="qr-question-title">
                          <strong>السؤال {idx + 1}</strong>
                          {classification && <span className="qr-classification">{classification}</span>}
                          <span className={`qr-status-text ${status}`}>
                            {status === "correct" ? "إجابة صحيحة" : status === "wrong" ? "إجابة خاطئة" : "لم تتم الإجابة"}
                          </span>
                        </span>
                        <span className={`qr-question-preview ${isEng ? "is-ltr" : "is-rtl"}`}>
                          {q.image_url ? (isEng ? "Image-based question" : "سؤال يحتوي على صورة") : q.question_text}
                        </span>
                      </span>

                      <span className="qr-question-trailing">
                        <span className="qr-points-wrap">
                          <small>درجتك</small>
                          <span className={`qr-points ${isCorrect ? "earned" : "not-earned"}`}>
                            {isCorrect ? `${degree} / ${degree}` : `${degree} / 0`}
                          </span>
                        </span>
                        <span className={`qr-chevron ${isOpen ? "rotated" : ""}`}>
                          <Icon name="chevron" size={19} />
                        </span>
                      </span>
                    </button>

                    {isOpen && (
                      <div className="qr-question-details" id={`qr-question-details-${q.id}`}>
                        <div className="qr-question-detail-heading">
                          <span className="qr-detail-heading-icon"><ResultArtwork kind="book" size={40} /></span>
                          <span><strong>نص السؤال</strong><small>{degree} {degree === 1 ? "درجة" : "درجات"}</small></span>
                        </div>
                        {q.image_url ? (
                          <div className="qr-question-image">
                            <img src={q.image_url} alt={`صورة السؤال ${idx + 1}`} loading="lazy" />
                          </div>
                        ) : (
                          <p className={`qr-question-full ${isEng ? "is-ltr" : "is-rtl"}`}>
                            {q.question_text}
                          </p>
                        )}

                        {isUnanswered && (
                          <div className="qr-unanswered-note">
                            <ResultArtwork kind="unanswered" size={46} />
                            <span>لم يتم اختيار إجابة لهذا السؤال.</span>
                          </div>
                        )}

                        <div className="qr-answer-list">
                          {!isCorrect && !isUnanswered && (
                            <div className="qr-answer-card wrong">
                              <div className="qr-answer-heading">
                                <span className="qr-answer-illustration"><ResultArtwork kind="wrong" size={42} /></span>
                                <span><strong>إجابتك</strong><small>الاختيار الذي حددته</small></span>
                              </div>
                              <div className="qr-answer-content">
                                {renderOptionContent(q, userAnswerIndex)}
                              </div>
                            </div>
                          )}

                          {!Number.isNaN(correctAnswerIndex) && (
                            <div className="qr-answer-card correct">
                              <div className="qr-answer-heading">
                                <span className="qr-answer-illustration"><ResultArtwork kind="correct" size={42} /></span>
                                <span><strong>{isCorrect ? "إجابتك الصحيحة" : "الإجابة الصحيحة"}</strong><small>{isCorrect ? "أحسنت، اختيارك صحيح" : "الإجابة المعتمدة لهذا السؤال"}</small></span>
                              </div>
                              <div className="qr-answer-content">
                                {renderOptionContent(q, correctAnswerIndex)}
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="qr-question-navigation">
                          <button type="button" disabled={idx === 0} onClick={() => jumpToAdjacentQuestion(q.id, -1)}>
                            <Icon name="back" size={15} /> السابق
                          </button>
                          <span>{idx + 1} من {counts.total}</span>
                          <button type="button" disabled={idx === counts.total - 1} onClick={() => jumpToAdjacentQuestion(q.id, 1)}>
                            التالي <Icon name="back" size={15} />
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </section>
      </main>

      <footer className="qr-bottom-bar">
        <button
          className="qr-bottom-secondary"
          type="button"
          onClick={() => { setMapOpen(true); triggerHaptic("Light"); }}
        >
          <Icon name="grid" size={19} />
          <span>خريطة الأسئلة</span>
        </button>
        <button className="qr-bottom-primary" type="button" onClick={handleLogout}>
          <Icon name="logout" size={19} />
          <span>تسجيل الخروج</span>
        </button>
      </footer>

      {loggingOut && (
        <LoadingScreen
          title="جارٍ تسجيل الخروج..."
          subtitle="إلى لقاءٍ قريب 👋"
        />
      )}

      {mapOpen && (
        <div className="qr-sheet-backdrop" onClick={() => setMapOpen(false)}>
          <section
            className="qr-question-sheet"
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="qr-sheet-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="qr-sheet-handle" />
            <div className="qr-sheet-header">
              <div className="qr-sheet-title-wrap">
                <span className="qr-sheet-title-art"><ResultArtwork kind="map" size={70} /></span>
                <span><span className="qr-section-overline">التنقل السريع</span>
                  <h3 id="qr-sheet-title">خريطة الأسئلة</h3>
                  <p>اختر رقم السؤال للانتقال إليه مباشرة.</p></span>
              </div>
              <button className="qr-sheet-close" type="button" onClick={() => setMapOpen(false)} aria-label="إغلاق">
                <Icon name="close" size={19} />
              </button>
            </div>

            <div className="qr-sheet-legend">
              <span><i className="correct" /> صحيحة <strong>{counts.correct}</strong></span>
              <span><i className="wrong" /> خاطئة <strong>{counts.wrong}</strong></span>
              <span><i className="unanswered" /> متروكة <strong>{counts.unanswered}</strong></span>
            </div>

            <div className="qr-question-matrix">
              {enrichedQuestions.map((item) => (
                <button
                  key={item.q.id}
                  type="button"
                  className={`qr-matrix-cell ${item.status}`}
                  onClick={() => jumpToQuestion(item.q.id)}
                  aria-label={`الانتقال إلى السؤال ${item.idx + 1}`}
                >
                  {item.idx + 1}
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800;900&display=swap');

        *, *::before, *::after { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
        html, body { margin: 0; min-height: 100%; background: #F5F8FD; overscroll-behavior-y: none; }
        body { font-family: 'Cairo', 'Noto Sans Arabic', -apple-system, BlinkMacSystemFont, sans-serif; }
        button { font: inherit; }

        /* Elite Admin color language: blue primary, restrained teal, quiet surfaces. */
        .qr-app {
          --qr-primary: #315FA8;
          --qr-on-primary: #FFFFFF;
          --qr-primary-soft: #E6EFFD;
          --qr-primary-ink: #163B70;
          --qr-secondary: #176F67;
          --qr-secondary-soft: #D9F0EC;
          --qr-secondary-ink: #104A43;
          --qr-ink: #14233B;
          --qr-ink-strong: #10213A;
          --qr-text-secondary: #465A75;
          --qr-muted: #667892;
          --qr-line: #C7D3E4;
          --qr-line-soft: #E3EAF3;
          --qr-surface: #FFFFFF;
          --qr-surface-soft: #EDF2F9;
          --qr-bg: #F5F8FD;
          --qr-green: #157347;
          --qr-green-soft: #E3F4EA;
          --qr-green-ink: #155C3A;
          --qr-red: #B42318;
          --qr-red-soft: #FEE4E2;
          --qr-red-ink: #912018;
          --qr-amber: #9A5B0B;
          --qr-amber-soft: #FFF0D2;
          --qr-amber-ink: #713F0A;
          --qr-shadow-sm: 0 3px 12px rgba(23,59,99,.035);
          --qr-shadow-md: 0 8px 24px rgba(23,59,99,.055);
          min-height: 100dvh;
          display: flex;
          flex-direction: column;
          color: var(--qr-ink);
          background: var(--qr-bg);
          padding-bottom: calc(104px + env(safe-area-inset-bottom));
          font-family: 'Cairo', 'Noto Sans Arabic', -apple-system, BlinkMacSystemFont, sans-serif;
          font-optical-sizing: auto;
          font-synthesis: none;
          letter-spacing: 0;
          -webkit-font-smoothing: antialiased;
        }
        .qr-app button { font-family: inherit; }
        .qr-app button:focus-visible { outline: 3px solid rgba(49,95,168,.25); outline-offset: 2px; }

        /* Same three-column centered-brand geometry as the Admin top bar. */
        .qr-topbar {
          position: sticky;
          top: 0;
          z-index: 30;
          direction: rtl;
          display: grid;
          grid-template-columns: minmax(0,1fr) 88px minmax(0,1fr);
          align-items: center;
          column-gap: 10px;
          min-height: 74px;
          padding: calc(10px + env(safe-area-inset-top, 0px)) 18px 10px;
          border-bottom: 1px solid rgba(222,233,240,.78);
          background: rgba(246,249,251,.97);
          box-shadow: 0 3px 14px rgba(23,59,99,.025);
          backdrop-filter: saturate(180%) blur(18px);
          -webkit-backdrop-filter: saturate(180%) blur(18px);
        }
        .qr-icon-button, .qr-map-button {
          display: grid;
          place-items: center;
          width: 41px;
          height: 41px;
          border: 1px solid #E3ECF1;
          border-radius: 14px;
          color: #386E91;
          background: #FFFFFF;
          box-shadow: 0 3px 10px rgba(23,59,99,.045);
          cursor: pointer;
          transition: transform .16s ease, background .16s ease, box-shadow .16s ease;
        }
        .qr-icon-button { grid-column: 1; justify-self: start; }
        .qr-map-button { grid-column: 3; justify-self: end; color: var(--qr-primary); }
        .qr-icon-button:active, .qr-map-button:active { transform: scale(.94); box-shadow: none; }
        .qr-topbar-logo-slot {
          grid-column: 2;
          justify-self: center;
          width: 88px;
          height: 46px;
          min-width: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: visible;
        }
        .qr-topbar-logo-img {
          display: block;
          width: 84px;
          max-width: 100%;
          height: 43px;
          object-fit: contain;
          object-position: center;
          -webkit-user-drag: none;
          user-select: none;
        }

        .qr-content { width: 100%; max-width: 760px; margin: 0 auto; padding: 19px 16px 34px; flex: 1 0 auto; }
        .qr-auto-banner {
          display: flex;
          align-items: center;
          justify-content: flex-start;
          gap: 10px;
          margin-bottom: 14px;
          padding: 12px 14px;
          border: 1px solid #CBE7D6;
          border-radius: 16px;
          color: var(--qr-green-ink);
          background: var(--qr-green-soft);
          font-size: 11px;
          font-weight: 800;
          box-shadow: 0 3px 10px rgba(23,59,99,.025);
        }
        .qr-banner-icon { width: 30px; height: 30px; display: grid; place-items: center; flex: 0 0 auto; border-radius: 10px; color: var(--qr-green); background: rgba(255,255,255,.75); }

        /* Result summary is the primary focus, without a percentage or circular gauge. */
        .qr-result-card {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          padding: 21px;
          border: 1px solid var(--qr-line-soft);
          border-radius: 23px;
          background: var(--qr-surface);
          box-shadow: var(--qr-shadow-md);
        }
        .qr-result-card::before {
          content: "";
          position: absolute;
          z-index: -1;
          inset: 0 0 auto;
          height: 4px;
          background: linear-gradient(90deg,#315FA8 0%,#4A77C7 58%,#78A1D9 100%);
        }
        .qr-result-card::after {
          content: "";
          position: absolute;
          z-index: -1;
          width: 210px;
          height: 210px;
          left: -138px;
          top: 95px;
          border: 1px solid rgba(49,95,168,.055);
          border-radius: 50%;
          box-shadow: 0 0 0 22px rgba(49,95,168,.018),0 0 0 48px rgba(49,95,168,.012);
          pointer-events: none;
        }
        .qr-result-card-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
        .qr-brand { display: flex; align-items: center; gap: 9px; min-width: 0; color: var(--qr-text-secondary); font-size: 11px; font-weight: 800; }
        .qr-brand-mark { width: 35px; height: 35px; display: grid; place-items: center; flex: 0 0 auto; border: 1px solid #D5E3F5; border-radius: 12px; color: var(--qr-primary); background: linear-gradient(145deg,#F5F9FF,#E6EFFD); }
        .qr-result-tag { display: inline-flex; align-items: center; gap: 5px; min-height: 29px; padding: 5px 10px; border: 1px solid #D0E8D9; border-radius: 99px; color: var(--qr-green); background: #EFF8F3; font-size: 9px; font-weight: 900; white-space: nowrap; }
        .qr-student-block { margin: 22px 0 19px; text-align: right; }
        .qr-muted-label { display: inline-flex; align-items: center; gap: 6px; color: var(--qr-muted); font-size: 11px; font-weight: 700; }
        .qr-student-block h1 { margin: 3px 0 0; color: var(--qr-ink-strong); font-size: clamp(23px,6vw,29px); line-height: 1.45; font-weight: 900; letter-spacing: 0; overflow-wrap: anywhere; }
        .qr-student-block p { margin: 3px 0 0; color: var(--qr-muted); font-size: 11px; font-weight: 700; }

        .qr-score-panel {
          position: relative;
          isolation: isolate;
          display: grid;
          grid-template-columns: minmax(0,1fr) auto;
          align-items: center;
          gap: 12px;
          min-height: 126px;
          padding: 18px 18px;
          overflow: hidden;
          border: 1px solid #D4E1F2;
          border-radius: 19px;
          background: linear-gradient(125deg,#F7FAFF 0%,#EFF4FC 58%,#E8F0FC 100%);
        }
        .qr-score-panel::after {
          content: "";
          position: absolute;
          z-index: -1;
          width: 155px;
          height: 155px;
          left: -70px;
          bottom: -114px;
          border-radius: 50%;
          background: rgba(74,119,199,.075);
          box-shadow: 0 0 0 17px rgba(74,119,199,.035),0 0 0 37px rgba(74,119,199,.02);
        }
        .qr-score-copy { grid-column: 1; display: flex; flex-direction: column; align-items: flex-start; gap: 5px; min-width: 0; }
        .qr-score-eyebrow { display: inline-flex; align-items: center; gap: 6px; color: var(--qr-primary-ink); font-size: 13px; font-weight: 900; }
        .qr-score-eyebrow svg { color: var(--qr-primary); }
        .qr-score-copy > strong { color: var(--qr-text-secondary); font-size: 10px; font-weight: 800; }
        .qr-score-copy > small { color: var(--qr-muted); font-size: 9px; font-weight: 600; line-height: 1.6; }
        .qr-score-number {
          grid-column: 2;
          grid-row: 1;
          position: relative;
          z-index: 1;
          display: flex;
          align-items: baseline;
          justify-content: flex-end;
          gap: 6px;
          min-width: 0;
          direction: ltr;
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
        }
        .qr-score-number strong { color: var(--qr-primary); font-size: clamp(34px,9vw,43px); line-height: 1; font-weight: 900; letter-spacing: -1.4px; }
        .qr-score-divider { color: #91A3BC; font-size: 22px; font-weight: 600; }
        .qr-score-total { color: #526987; font-size: 20px; font-weight: 800; }
        .qr-score-decoration { position: absolute; left: 10px; top: 9px; color: rgba(49,95,168,.075); transform: rotate(-12deg); pointer-events: none; }

        .qr-breakdown { margin-top: 21px; }
        .qr-breakdown-heading { display: flex; align-items: flex-end; justify-content: space-between; gap: 10px; margin-bottom: 12px; }
        .qr-breakdown-heading > div { display: flex; flex-direction: column; gap: 2px; }
        .qr-section-overline { display: block; color: var(--qr-primary); font-size: 9px; font-weight: 900; letter-spacing: 0; }
        .qr-breakdown-heading strong { color: var(--qr-ink-strong); font-size: 14px; font-weight: 900; }
        .qr-question-total { padding: 6px 10px; border: 1px solid var(--qr-line-soft); border-radius: 10px; color: var(--qr-muted); background: #F8FAFD; font-size: 9px; font-weight: 900; white-space: nowrap; }
        .qr-stats-grid { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 9px; }
        .qr-stat {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 7px;
          min-width: 0;
          min-height: 104px;
          padding: 12px 6px 11px;
          border: 1px solid var(--qr-line-soft);
          border-radius: 16px;
          background: #FFFFFF;
          box-shadow: 0 3px 10px rgba(23,59,99,.025);
          text-align: center;
        }
        .qr-stat-icon { width: 37px; height: 37px; display: grid; place-items: center; flex: 0 0 auto; border-radius: 12px; }
        .qr-stat-correct .qr-stat-icon { color: var(--qr-green); background: var(--qr-green-soft); }
        .qr-stat-wrong .qr-stat-icon { color: var(--qr-red); background: var(--qr-red-soft); }
        .qr-stat-unanswered .qr-stat-icon { color: var(--qr-amber); background: var(--qr-amber-soft); }
        .qr-stat-copy { display: flex; flex-direction: column; align-items: center; gap: 1px; min-width: 0; line-height: 1.35; }
        .qr-stat-copy strong { color: var(--qr-ink-strong); font-size: 20px; font-weight: 900; font-variant-numeric: tabular-nums; }
        .qr-stat-copy small { overflow: hidden; max-width: 100%; color: var(--qr-muted); font-size: 9px; font-weight: 800; text-overflow: ellipsis; white-space: nowrap; }

        .qr-enter-review-button { width: 100%; display: flex; align-items: center; gap: 11px; margin-top: 14px; padding: 14px; border: 1px solid #C9DDF5; border-radius: 17px; color: #17457D; background: linear-gradient(115deg, #F4F8FF 0%, #EAF2FD 100%); text-align: right; cursor: pointer; }
        .qr-enter-review-button:active { transform: scale(.99); }
        .qr-enter-review-icon { width: 42px; height: 42px; display: grid; place-items: center; flex: 0 0 auto; border-radius: 13px; color: #245DA7;}
        .qr-enter-review-copy { display: flex; flex: 1; flex-direction: column; gap: 2px; min-width: 0; }
        .qr-enter-review-copy strong { font-size: 13px; font-weight: 900; }
        .qr-enter-review-copy small { color: #627B9A; font-size: 10px; line-height: 1.5; font-weight: 650; }
        .qr-review-section { margin-top: 29px; }
        .qr-section-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
        .qr-section-heading h2 { margin: 2px 0 0; color: var(--qr-ink-strong); font-size: 19px; line-height: 1.45; font-weight: 900; }
        .qr-section-heading p { max-width: 440px; margin: 4px 0 0; color: var(--qr-muted); font-size: 10px; line-height: 1.7; font-weight: 600; }
        .qr-expand-button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 39px; flex: 0 0 auto; padding: 7px 11px; border: 1px solid #D2E0F2; border-radius: 12px; color: var(--qr-primary-ink); background: var(--qr-primary-soft); font-size: 10px; font-weight: 900; white-space: nowrap; cursor: pointer; transition: transform .16s ease, background .16s ease; }
        .qr-expand-button:active { transform: scale(.97); }

        .qr-filter-scroller { display: flex; gap: 8px; overflow-x: auto; padding: 0 1px 12px; scrollbar-width: none; justify-content: flex-start; -webkit-overflow-scrolling: touch; }
        .qr-filter-scroller::-webkit-scrollbar { display: none; }
        .qr-filter-chip { display: inline-flex; align-items: center; gap: 7px; flex: 0 0 auto; min-height: 39px; padding: 7px 12px; border: 1px solid #DDE6F0; border-radius: 12px; color: var(--qr-text-secondary); background: #FFFFFF; font-size: 10px; font-weight: 900; cursor: pointer; transition: .18s ease; }
        .qr-filter-chip span { min-width: 22px; height: 22px; display: grid; place-items: center; padding: 0 5px; border-radius: 8px; color: inherit; background: #EDF2F9; font-size: 9px; font-weight: 900; font-variant-numeric: tabular-nums; }
        .qr-filter-chip.active { color: var(--qr-primary-ink); border-color: #C7D9F3; background: #E6EFFD; box-shadow: 0 3px 10px rgba(49,95,168,.07); }
        .qr-filter-chip.active span { color: var(--qr-primary-ink); background: rgba(255,255,255,.8); }

        /* Each question is a separate soft card, matching the Admin student-list rhythm. */
        .qr-question-list { display: flex; flex-direction: column; gap: 9px; overflow: visible; border: 0; border-radius: 0; background: transparent; box-shadow: none; }
        .qr-question-item { overflow: hidden; border: 1px solid var(--qr-line-soft); border-radius: 17px; background: #FFFFFF; box-shadow: var(--qr-shadow-sm); scroll-margin-top: 94px; transition: border-color .18s ease, box-shadow .18s ease; }
        .qr-question-item.is-open { border-color: #D2DEED; box-shadow: 0 5px 16px rgba(23,59,99,.045); }
        .qr-question-trigger { width: 100%; min-height: 78px; display: flex; align-items: center; gap: 11px; padding: 13px 14px; border: 0; color: inherit; background: transparent; text-align: right; cursor: pointer; }
        .qr-question-trigger:active { background: #F8FAFD; }
        .qr-status-mark { width: 37px; height: 37px; display: grid; place-items: center; flex: 0 0 auto; border-radius: 12px; }
        .qr-status-mark.correct { color: var(--qr-green); background: var(--qr-green-soft); }
        .qr-status-mark.wrong { color: var(--qr-red); background: var(--qr-red-soft); }
        .qr-status-mark.unanswered { color: var(--qr-amber); background: var(--qr-amber-soft); }
        .qr-question-main { display: flex; flex: 1; flex-direction: column; min-width: 0; gap: 4px; }
        .qr-question-title { display: flex; align-items: center; gap: 7px; min-width: 0; }
        .qr-question-title strong { color: var(--qr-ink-strong); font-size: 11px; font-weight: 900; white-space: nowrap; }
        .qr-classification { max-width: 112px; overflow: hidden; padding: 3px 7px; border: 1px solid #DDE6F0; border-radius: 7px; color: var(--qr-text-secondary); background: var(--qr-surface-soft); font-size: 8px; font-weight: 800; text-overflow: ellipsis; white-space: nowrap; }
        .qr-question-preview { display: block; overflow: hidden; color: var(--qr-muted); font-size: 10px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
        .qr-question-trailing { display: flex; align-items: center; gap: 7px; flex: 0 0 auto; }
        .qr-points { min-width: 44px; padding: 5px 7px; border: 1px solid transparent; border-radius: 9px; font-size: 9px; font-weight: 900; direction: ltr; text-align: center; white-space: nowrap; }
        .qr-points.earned { color: var(--qr-green); border-color: #D0E8D9; background: #EFF8F3; }
        .qr-points.not-earned { color: var(--qr-text-secondary); border-color: #E1E8F0; background: #F3F6FA; }
        .qr-chevron { display: grid; place-items: center; color: #8193A6; transition: transform .22s ease; }
        .qr-chevron.rotated { transform: rotate(180deg); }

        .qr-question-details { padding: 2px 62px 17px 16px; animation: qr-reveal .22s ease both; }
        @keyframes qr-reveal { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
        .qr-question-full { margin: 8px 0 14px; color: var(--qr-ink); font-family: 'Cairo',sans-serif; font-size: 14px; font-weight: 700; line-height: 1.8; overflow-wrap: anywhere; }
        .qr-question-full.is-ltr { direction: ltr; text-align: left; }
        .qr-question-full.is-rtl { direction: rtl; text-align: right; }
        .qr-question-image { display: flex; justify-content: center; margin: 9px 0 14px; padding: 10px; border: 1px solid var(--qr-line-soft); border-radius: 15px; background: #F8FAFD; }
        .qr-question-image img { display: block; max-width: 100%; max-height: 280px; object-fit: contain; border-radius: 9px; }
        .qr-answer-list { display: flex; flex-direction: column; gap: 9px; margin-right: -48px; margin-left: -5px; }
        .qr-answer-card { padding: 12px 13px; border: 1px solid; border-radius: 14px; }
        .qr-answer-card.correct { border-color: #CFE6D8; background: #F3FAF6; }
        .qr-answer-card.wrong { border-color: #F0D4D1; background: #FFF6F5; }
        .qr-answer-heading { display: flex; align-items: center; gap: 7px; margin-bottom: 9px; color: var(--qr-text-secondary); font-size: 10px; font-weight: 900; }
        .qr-answer-card.correct .qr-answer-heading { color: var(--qr-green); }
        .qr-answer-card.wrong .qr-answer-heading { color: var(--qr-red); }
        .qr-answer-icon { width: 23px; height: 23px; display: grid; place-items: center; border-radius: 8px; color: currentColor; background: rgba(255,255,255,.82); }
        .qr-answer-content { min-width: 0; }
        .qr-option-row, .qr-option-media { display: flex; align-items: center; gap: 9px; min-width: 0; }
        .qr-option-key { width: 27px; height: 27px; display: grid; place-items: center; flex: 0 0 auto; border: 1px solid #D6E1EC; border-radius: 8px; color: var(--qr-primary); background: #FFFFFF; font-size: 10px; font-weight: 900; }
        .qr-answer-card.correct .qr-option-key { color: var(--qr-green); border-color: #C5E4D4; }
        .qr-answer-card.wrong .qr-option-key { color: var(--qr-red); border-color: #EFCFCB; }
        .qr-option-text { min-width: 0; color: var(--qr-ink); font-size: 12px; font-weight: 700; line-height: 1.75; overflow-wrap: anywhere; }
        .qr-option-row.is-ltr { direction: ltr; text-align: left; font-family: system-ui,sans-serif; }
        .qr-option-row.is-ltr .qr-option-text { font-size: 13px; font-weight: 600; line-height: 1.65; }
        .qr-option-row.is-rtl .qr-option-text { font-family: 'Cairo',sans-serif; font-size: 13px; }
        .qr-option-media img { max-width: 190px; max-height: 120px; object-fit: contain; border-radius: 9px; background: #FFFFFF; }
        .qr-unanswered-note { display: flex; align-items: center; justify-content: flex-start; gap: 8px; padding: 11px 12px; border: 1px solid #F0DDBA; border-radius: 12px; color: var(--qr-amber-ink); background: #FFF8EA; font-size: 10px; font-weight: 800; }

        .is-ltr { direction: ltr; text-align: left; unicode-bidi: isolate; }
        .is-rtl { direction: rtl; text-align: right; unicode-bidi: isolate; }
        .qr-empty-state { display: flex; flex-direction: column; align-items: center; padding: 38px 18px; border: 1px dashed #C7D3E4; border-radius: 17px; background: rgba(255,255,255,.68); text-align: center; }
        .qr-empty-icon { width: 54px; height: 54px; display: grid; place-items: center; margin-bottom: 11px; border: 1px solid #D5E3F5; border-radius: 17px; color: var(--qr-primary); background: var(--qr-primary-soft); }
        .qr-empty-state strong { color: var(--qr-ink-strong); font-size: 14px; font-weight: 900; }
        .qr-empty-state p { margin: 4px 0 0; color: var(--qr-muted); font-size: 10px; font-weight: 600; }

        /* A compact floating action dock, similar to the Admin navigation surface. */
        .qr-bottom-bar {
          position: fixed;
          inset: auto 0 calc(8px + env(safe-area-inset-bottom)) 0;
          z-index: 25;
          width: calc(100% - 24px);
          max-width: 540px;
          margin-inline: auto;
          display: grid;
          grid-template-columns: minmax(0,.95fr) minmax(0,1.35fr);
          gap: 8px;
          padding: 8px;
          border: 1px solid rgba(199,211,228,.82);
          border-radius: 20px;
          background: rgba(255,255,255,.96);
          box-shadow: 0 9px 28px rgba(23,59,99,.12),0 2px 8px rgba(23,59,99,.035);
          backdrop-filter: blur(22px);
          -webkit-backdrop-filter: blur(22px);
        }
        .qr-bottom-bar button { min-width: 0; min-height: 46px; display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 0 12px; border-radius: 13px; font-size: 11px; font-weight: 900; cursor: pointer; transition: transform .16s ease, filter .16s ease; }
        .qr-bottom-bar button:active { transform: scale(.975); }
        .qr-bottom-secondary { border: 1px solid #D8E3EF; color: var(--qr-primary-ink); background: #FFFFFF; box-shadow: 0 3px 10px rgba(23,59,99,.035); }
        .qr-bottom-primary { border: 1px solid #315FA8; color: #FFFFFF; background: linear-gradient(135deg,#4777C0,#315FA8); box-shadow: 0 5px 13px rgba(49,95,168,.18); }

        .qr-sheet-backdrop { position: fixed; inset: 0; z-index: 50; display: flex; align-items: flex-end; justify-content: center; padding-top: 30px; background: rgba(15,30,52,.48); backdrop-filter: blur(5px); animation: qr-fade .18s ease both; }
        @keyframes qr-fade { from { opacity: 0; } to { opacity: 1; } }
        .qr-question-sheet { width: 100%; max-width: 680px; max-height: min(82dvh,760px); display: flex; flex-direction: column; padding: 10px 20px calc(22px + env(safe-area-inset-bottom)); border: 1px solid rgba(199,211,228,.75); border-bottom: 0; border-radius: 25px 25px 0 0; color: var(--qr-ink); background: #FFFFFF; box-shadow: 0 -10px 40px rgba(23,59,99,.14); animation: qr-sheet-up .24s cubic-bezier(.2,.8,.2,1) both; }
        @keyframes qr-sheet-up { from { transform: translateY(35px); } to { transform: translateY(0); } }
        .qr-sheet-handle { width: 38px; height: 4px; flex: 0 0 auto; margin: 0 auto 17px; border-radius: 99px; background: #C7D3E4; }
        .qr-sheet-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding-bottom: 15px; border-bottom: 1px solid var(--qr-line-soft); }
        .qr-sheet-header h3 { margin: 2px 0 0; color: var(--qr-ink-strong); font-size: 20px; font-weight: 900; }
        .qr-sheet-header p { margin: 3px 0 0; color: var(--qr-muted); font-size: 10px; font-weight: 600; }
        .qr-sheet-close { width: 38px; height: 38px; display: grid; place-items: center; flex: 0 0 auto; border: 1px solid #DDE6F0; border-radius: 12px; color: var(--qr-text-secondary); background: #F5F8FC; cursor: pointer; }
        .qr-sheet-legend { display: flex; flex-wrap: wrap; gap: 10px 16px; padding: 14px 0; }
        .qr-sheet-legend span { display: inline-flex; align-items: center; gap: 6px; color: var(--qr-text-secondary); font-size: 10px; font-weight: 800; }
        .qr-sheet-legend i { width: 8px; height: 8px; border-radius: 50%; }
        .qr-sheet-legend i.correct { background: #238456; }
        .qr-sheet-legend i.wrong { background: #C64C45; }
        .qr-sheet-legend i.unanswered { background: #C38A2C; }
        .qr-sheet-legend strong { color: var(--qr-ink-strong); font-size: 11px; }
        .qr-question-matrix { display: grid; grid-template-columns: repeat(auto-fill,minmax(46px,1fr)); gap: 9px; overflow-y: auto; padding: 2px 1px 8px; overscroll-behavior: contain; }
        .qr-matrix-cell { height: 44px; border: 1px solid; border-radius: 12px; font-size: 11px; font-weight: 900; cursor: pointer; transition: transform .15s ease; }
        .qr-matrix-cell:active { transform: scale(.93); }
        .qr-matrix-cell.correct { color: var(--qr-green); border-color: #CFE6D8; background: #EFF8F3; }
        .qr-matrix-cell.wrong { color: var(--qr-red); border-color: #F0D4D1; background: #FFF4F2; }
        .qr-matrix-cell.unanswered { color: var(--qr-amber); border-color: #F0DDBA; background: #FFF8EA; }

        @media (min-width: 700px) {
          .qr-app { padding-bottom: 28px; }
          .qr-content { padding: 26px 22px 40px; }
          .qr-result-card { padding: 25px 28px; }
          .qr-bottom-bar { position: static; width: min(100% - 44px,540px); margin: 0 auto 24px; padding: 8px; }
          .qr-bottom-bar button { min-height: 49px; }
          .qr-question-details { padding-right: 64px; }
          .qr-answer-list { margin-right: -48px; margin-left: -5px; }
        }
        @media (max-width: 380px) {
          .qr-topbar { grid-template-columns: minmax(0,1fr) 72px minmax(0,1fr); min-height: 68px; padding-inline: 13px; column-gap: 5px; }
          .qr-topbar-logo-slot { width: 72px; }
          .qr-topbar-logo-img { width: 68px; height: 36px; }
          .qr-icon-button,.qr-map-button { width: 38px; height: 38px; }
          .qr-content { padding: 14px 12px 25px; }
          .qr-result-card { padding: 17px 13px; border-radius: 21px; }
          .qr-score-panel { min-height: 112px; gap: 8px; padding: 13px 11px; }
          .qr-score-eyebrow { font-size: 11px; }
          .qr-score-copy > strong { font-size: 9px; }
          .qr-score-copy > small { font-size: 8px; }
          .qr-score-number { gap: 4px; }
          .qr-score-number strong { font-size: 34px; }
          .qr-score-divider { font-size: 18px; }
          .qr-score-total { font-size: 17px; }
          .qr-score-decoration { left: 3px; top: 4px; }
          .qr-stats-grid { gap: 6px; }
          .qr-stat { min-height: 96px; gap: 6px; padding: 10px 3px; border-radius: 13px; }
          .qr-stat-icon { width: 32px; height: 32px; border-radius: 10px; }
          .qr-stat-copy strong { font-size: 18px; }
          .qr-stat-copy small { font-size: 8px; }
          .qr-section-heading { align-items: flex-start; gap: 8px; }
          .qr-section-heading h2 { font-size: 18px; }
          .qr-section-heading p { font-size: 9px; }
          .qr-expand-button { min-height: 36px; gap: 4px; padding-inline: 8px; font-size: 9px; }
          .qr-question-trigger { gap: 8px; padding: 12px 10px; }
          .qr-status-mark { width: 33px; height: 33px; }
          .qr-question-details { padding: 2px 45px 13px 12px; }
          .qr-answer-list { margin-right: -44px; margin-left: -12px; }
          .qr-points { min-width: 39px; font-size: 8px; padding-inline: 5px; }
          .qr-question-title strong { font-size: 10px; }
          .qr-question-preview { font-size: 9px; }
          .qr-bottom-bar { width: calc(100% - 20px); gap: 6px; padding: 7px; border-radius: 18px; }
          .qr-bottom-bar button { min-height: 44px; gap: 6px; padding-inline: 7px; font-size: 10px; }
        }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { scroll-behavior: auto !important; animation-duration: .01ms !important; transition-duration: .01ms !important; }
        }

        /* ========================================================
           ELITE RESULT EXPERIENCE — expressive SVGs + clearer review
           Decorative illustrations replace generic icon-in-a-box UI.
        ======================================================== */
        .qr-brand-mark { width: 42px; height: 42px; border: 0; background: transparent; }
        .qr-brand-mark svg { display: block; }
        .qr-score-eyebrow { gap: 8px; }
        .qr-score-eyebrow > svg { flex: 0 0 auto; margin-inline-start: -4px; }
        .qr-score-panel { grid-template-columns: minmax(0,1fr) auto 76px; }
        .qr-score-decoration { position: relative; left: auto; top: auto; grid-column: 3; grid-row: 1; width: 76px; height: 70px; align-self: center; transform: none; opacity: 1; }
        .qr-score-decoration svg { width: 100%; height: 100%; }

        .qr-stat { position: relative; min-height: 120px; gap: 3px; padding: 9px 7px 11px; overflow: hidden; }
        .qr-stat::after { content: ""; position: absolute; width: 76px; height: 76px; left: -36px; bottom: -43px; border: 1px solid rgba(49,95,168,.07); border-radius: 50%; box-shadow: 0 0 0 12px rgba(49,95,168,.025); pointer-events: none; }
        .qr-stat-visual { display: grid; place-items: center; width: 66px; height: 61px; flex: 0 0 auto; }
        .qr-stat-visual svg { width: 100%; height: 100%; overflow: visible; }
        .qr-stat-copy { gap: 0; }
        .qr-stat-copy strong { font-size: 21px; line-height: 1.2; }
        .qr-stat-copy small { font-size: 9px; }

        .qr-review-focus { width: 100%; min-height: 84px; display: flex; align-items: center; gap: 11px; margin-top: 12px; padding: 9px 12px; border: 1px solid #D6E4F3; border-radius: 16px; color: var(--qr-ink); background: linear-gradient(110deg,#F7FAFF 0%,#EEF4FC 100%); text-align: right; cursor: pointer; transition: transform .16s ease,border-color .16s ease; }
        .qr-review-focus:active { transform: scale(.99); border-color: #B8CDE9; }
        .qr-review-focus-art { width: 68px; height: 61px; flex: 0 0 auto; display: grid; place-items: center; }
        .qr-review-focus-art svg { width: 100%; height: 100%; }
        .qr-review-focus-copy { display: flex; flex: 1 1 auto; min-width: 0; flex-direction: column; gap: 3px; }
        .qr-review-focus-copy strong { color: #163B70; font-size: 11px; font-weight: 900; }
        .qr-review-focus-copy small { color: #617894; font-size: 9px; line-height: 1.6; font-weight: 700; }
        .qr-review-focus-action { flex: 0 0 auto; display: inline-flex; align-items: center; gap: 4px; color: #315FA8; font-size: 9px; font-weight: 900; white-space: nowrap; }

        .qr-review-section { scroll-margin-top: 90px; }
        .qr-question-list { gap: 11px; }
        .qr-question-item { border-radius: 18px; box-shadow: 0 3px 12px rgba(23,59,99,.04); }
        .qr-question-item.is-open { border-color: #C8D9EE; box-shadow: 0 8px 20px rgba(23,59,99,.065); }
        .qr-question-trigger { min-height: 88px; gap: 10px; padding: 13px 13px; }
        .qr-question-art { width: 54px; height: 54px; display: grid; place-items: center; flex: 0 0 54px; border-radius: 15px; background: #F4F8FC; }
        .qr-question-art svg { width: 100%; height: 100%; }
        .qr-question-art.correct { background: #F0F8F4; }
        .qr-question-art.wrong { background: #FFF5F4; }
        .qr-question-art.unanswered { background: #FFFAF0; }
        .qr-question-title { flex-wrap: wrap; row-gap: 4px; }
        .qr-question-title strong { font-size: 11px; }
        .qr-status-text { display: inline-flex; align-items: center; min-height: 20px; padding: 2px 7px; border-radius: 7px; font-size: 8px; font-weight: 900; white-space: nowrap; }
        .qr-status-text.correct { color: #155C3A; background: #E3F4EA; }
        .qr-status-text.wrong { color: #912018; background: #FEE4E2; }
        .qr-status-text.unanswered { color: #713F0A; background: #FFF0D2; }
        .qr-question-preview { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; white-space: normal; line-height: 1.55; font-size: 10px; }
        .qr-question-trailing { gap: 6px; }
        .qr-points-wrap { display: flex; flex-direction: column; align-items: center; gap: 3px; }
        .qr-points-wrap > small { color: #8293A8; font-size: 8px; font-weight: 800; }
        .qr-points { min-width: 54px; padding: 5px 6px; font-size: 9px; }
        .qr-chevron { width: 23px; height: 28px; }

        .qr-question-details { padding: 4px 15px 15px; border-top: 1px solid #EDF2F7; }
        .qr-question-detail-heading { display: flex; align-items: center; gap: 8px; margin: 10px 0 5px; }
        .qr-detail-heading-icon { width: 42px; height: 36px; flex: 0 0 auto; display: grid; place-items: center; }
        .qr-detail-heading-icon svg { width: 100%; height: 100%; }
        .qr-question-detail-heading > span:last-child { display: flex; flex-direction: column; gap: 1px; }
        .qr-question-detail-heading strong { color: #183B5B; font-size: 10px; font-weight: 900; }
        .qr-question-detail-heading small { color: #7C8FA3; font-size: 8px; font-weight: 700; }
        .qr-question-full { margin: 7px 0 14px; padding: 13px 14px; border: 1px solid #E5ECF4; border-radius: 13px; color: #1B3548; background: #F8FAFD; font-size: 13px; font-weight: 700; line-height: 1.9; }
        .qr-question-image { margin: 8px 0 14px; padding: 11px; background: #F7FAFD; }
        .qr-question-image img { max-height: 340px; }
        .qr-answer-list { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 10px; margin: 0; }
        .qr-answer-card { min-width: 0; padding: 11px 12px 13px; border-radius: 15px; }
        .qr-answer-card.correct { background: #F5FAF7; }
        .qr-answer-card.wrong { background: #FFF8F7; }
        .qr-answer-heading { min-height: 44px; gap: 8px; margin-bottom: 7px; }
        .qr-answer-illustration { width: 46px; height: 42px; display: grid; place-items: center; flex: 0 0 auto; }
        .qr-answer-illustration svg { width: 100%; height: 100%; }
        .qr-answer-heading > span:last-child { display: flex; flex-direction: column; gap: 1px; }
        .qr-answer-heading strong { font-size: 10px; font-weight: 900; }
        .qr-answer-heading small { color: #8795A5; font-size: 8px; font-weight: 700; }
        .qr-option-row, .qr-option-media { align-items: flex-start; gap: 9px; }
        .qr-option-key { width: 29px; height: 29px; border-radius: 9px; }
        .qr-option-text { padding-top: 3px; font-size: 12px; line-height: 1.85; }
        .qr-option-row.is-ltr .qr-option-text { padding-top: 2px; }
        .qr-option-media img { max-width: min(100%,220px); max-height: 160px; }
        .qr-unanswered-note { justify-content: flex-start; gap: 9px; margin: 7px 0 11px; padding: 8px 12px; min-height: 54px; }
        .qr-unanswered-note svg { width: 48px; height: 43px; flex: 0 0 auto; }
        .qr-unanswered-note span { line-height: 1.6; }
        .qr-question-navigation { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 12px; padding-top: 11px; border-top: 1px solid #EAF0F5; }
        .qr-question-navigation button { min-height: 34px; display: inline-flex; align-items: center; justify-content: center; gap: 5px; padding: 5px 10px; border: 1px solid #D9E5F1; border-radius: 10px; color: #315FA8; background: #FFFFFF; font-size: 9px; font-weight: 900; cursor: pointer; }
        .qr-question-navigation button:first-child svg { transform: rotate(180deg); }
        .qr-question-navigation button:disabled { opacity: .38; cursor: not-allowed; }
        .qr-question-navigation > span { color: #8796A7; font-size: 9px; font-weight: 800; font-variant-numeric: tabular-nums; }

        .qr-empty-icon { width: 78px; height: 68px; border: 0; background: transparent; }
        .qr-empty-icon svg { width: 100%; height: 100%; }
        .qr-sheet-title-wrap { display: flex; align-items: center; gap: 10px; }
        .qr-sheet-title-art { width: 72px; height: 62px; display: grid; place-items: center; flex: 0 0 auto; }
        .qr-sheet-title-art svg { width: 100%; height: 100%; }

        @media (max-width: 520px) {
          .qr-answer-list { grid-template-columns: minmax(0,1fr); }
        }
        @media (max-width: 380px) {
          .qr-score-panel { grid-template-columns: minmax(0,1fr) auto 48px; gap: 6px; }
          .qr-score-decoration { width: 48px; height: 48px; }
          .qr-review-focus { gap: 6px; padding-inline: 7px; }
          .qr-review-focus-art { width: 54px; height: 51px; }
          .qr-review-focus-copy strong { font-size: 9px; }
          .qr-review-focus-copy small { font-size: 8px; }
          .qr-review-focus-action { font-size: 8px; gap: 1px; }
          .qr-stat { min-height: 108px; }
          .qr-stat-visual { width: 57px; height: 53px; }
          .qr-question-trigger { min-height: 82px; gap: 7px; padding-inline: 8px; }
          .qr-question-art { width: 46px; height: 46px; flex-basis: 46px; border-radius: 13px; }
          .qr-question-title strong { font-size: 10px; }
          .qr-status-text { min-height: 18px; padding-inline: 5px; font-size: 7px; }
          .qr-question-preview { font-size: 9px; }
          .qr-points { min-width: 47px; font-size: 8px; }
          .qr-question-details { padding-inline: 10px; }
          .qr-answer-card { padding-inline: 10px; }
          .qr-question-navigation button { padding-inline: 7px; font-size: 8px; }
        }
      `}</style>
    </div>
  );
}
