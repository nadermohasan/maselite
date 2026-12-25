import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const triggerHaptic = async (style = "Light") => {
  try {
    const cap = window?.Capacitor;
    if (!cap?.isNativePlatform?.()) return;
    const haptics = cap?.Plugins?.Haptics;
    if (haptics?.impact) await haptics.impact({ style });
  } catch {}
};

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
    home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9" /><path d="M9 20v-6h6v6" /></>,
    expand: <><path d="M8 3H5a2 2 0 0 0-2 2v3" /><path d="M16 3h3a2 2 0 0 1 2 2v3" /><path d="M21 16v3a2 2 0 0 1-2 2h-3" /><path d="M3 16v3a2 2 0 0 0 2 2h3" /></>,
    collapse: <><path d="M8 3v5H3" /><path d="M16 3v5h5" /><path d="M3 16h5v5" /><path d="M21 16h-5v5" /></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z" /><path d="M4 5.5v13A2.5 2.5 0 0 1 6.5 16H20" /></>,
  };

  return <svg {...common}>{paths[name] || null}</svg>;
}

export default function QuizResult() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state;

  const [filter, setFilter] = useState("all");
  const [expandedIds, setExpandedIds] = useState({});
  const [mapOpen, setMapOpen] = useState(false);
  const rowRefs = useRef({});
  const sheetRef = useRef(null);

  const questions = state?.questions ?? [];
  const selectedAnswers = state?.selectedAnswers ?? {};

  const enrichedQuestions = useMemo(() => {
    return questions.map((q, idx) => {
      const rawAns = selectedAnswers?.[q.id];
      const isUnanswered = rawAns === undefined || rawAns === null;
      const userAnswerIndex = isUnanswered ? undefined : parseInt(rawAns, 10);
      const correctAnswerIndex = parseInt(q.correct_option, 10);
      const isCorrect = !isUnanswered && userAnswerIndex === correctAnswerIndex;
      const degree = Number(q.degree ?? 1);
      const status = isCorrect ? "correct" : isUnanswered ? "unanswered" : "wrong";
      const classification = q.classification || (q.passage_id ? "Reading" : "");

      return {
        q, idx, userAnswerIndex, correctAnswerIndex, isUnanswered,
        isCorrect, degree, status, classification,
      };
    });
  }, [questions, selectedAnswers]);

  const counts = useMemo(() => {
    const result = { correct: 0, wrong: 0, unanswered: 0, total: enrichedQuestions.length };
    enrichedQuestions.forEach((item) => {
      result[item.status] += 1;
    });
    return result;
  }, [enrichedQuestions]);

  const filteredQuestions = useMemo(() => {
    if (filter === "all") return enrichedQuestions;
    return enrichedQuestions.filter((item) => item.status === filter);
  }, [enrichedQuestions, filter]);

  const allFilteredExpanded =
    filteredQuestions.length > 0 &&
    filteredQuestions.every((item) => Boolean(expandedIds[item.q.id]));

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
    enrichedQuestions.forEach((item) => {
      if (!item.isCorrect) initial[item.q.id] = true;
    });
    setExpandedIds(initial);
  }, [enrichedQuestions]);

  useEffect(() => {
    let listener;
    let active = true;

    const attach = async () => {
      try {
        const cap = window?.Capacitor;
        const appPlugin = cap?.Plugins?.App;
        if (!cap?.isNativePlatform?.() || !appPlugin?.addListener) return;
        const nextListener = await appPlugin.addListener("backButton", () => {
          if (mapOpen) setMapOpen(false);
          else navigate("/dashboard", { replace: true });
        });
        if (active) listener = nextListener;
        else nextListener?.remove?.();
      } catch {}
    };

    attach();
    return () => {
      active = false;
      listener?.remove?.();
    };
  }, [mapOpen, navigate]);

  useEffect(() => {
    if (!mapOpen) return;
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

  const handleExit = useCallback(async () => {
    await triggerHaptic("Medium");
    navigate("/dashboard", { replace: true });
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
    if (allFilteredExpanded) {
      setExpandedIds((prev) => {
        const next = { ...prev };
        filteredQuestions.forEach((item) => delete next[item.q.id]);
        return next;
      });
    } else {
      setExpandedIds((prev) => {
        const next = { ...prev };
        filteredQuestions.forEach((item) => { next[item.q.id] = true; });
        return next;
      });
    }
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

  const getOrdinal = (index) => ORDINALS[index] || `${index + 1}`;

  const renderOptionContent = (q, optionIndex) => {
    if (optionIndex === undefined || Number.isNaN(optionIndex)) return null;
    const letter = OPTION_LETTERS[optionIndex];
    const badge = OPTION_LABELS[optionIndex] || `${optionIndex + 1}`;
    const imageUrl = letter ? q[`image_option_${letter}`] : null;

    if (imageUrl) {
      return (
        <div className="qr-option-media">
          <span className="qr-option-key">{badge}</span>
          <img src={imageUrl} alt={`Option ${badge}`} loading="lazy" />
        </div>
      );
    }

    const optionText = q.options?.[optionIndex] ?? "";
    return (
      <div className={`qr-option-row ${isEnglish(optionText) ? "is-ltr" : "is-rtl"}`}>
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

  const filters = [
    { id: "all", label: "كل الأسئلة", count: counts.total },
    { id: "wrong", label: "إجابات خاطئة", count: counts.wrong },
    ...(counts.unanswered > 0
      ? [{ id: "unanswered", label: "لم تتم الإجابة", count: counts.unanswered }]
      : []),
    { id: "correct", label: "إجابات صحيحة", count: counts.correct },
  ];

  return (
    <div className="qr-app" dir="rtl">
      <header className="qr-topbar">
        <button className="qr-icon-button" type="button" onClick={handleExit} aria-label="العودة">
          <Icon name="back" />
        </button>

        <div className="qr-topbar-title">
          <span className="qr-topbar-kicker">نتيجة الاختبار</span>
          <strong>{title}</strong>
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
              <img src="https://i.imgur.com/U5iofms.png" alt="شعار المنصة" />
              <span>{subjectName || "منصة الاختبارات"}</span>
            </div>
            <span className="qr-result-tag">اكتمل الاختبار</span>
          </div>

          <div className="qr-student-block">
            <span className="qr-muted-label">أحسنت،</span>
            <h1>{studentName}</h1>
            <p>{title}</p>
          </div>

          <div className="qr-score-panel">
            <div className="qr-score-copy">
              <span>درجتك النهائية</span>
              <strong>نتيجة الاختبار</strong>
            </div>
            <div className="qr-score-number" aria-label={`${score} من ${totalPossible}`}>
              <strong>{score}</strong>
              <span>/</span>
              <span>{totalPossible}</span>
            </div>
          </div>

          <div className="qr-breakdown">
            <div className="qr-breakdown-heading">
              <strong>تفاصيل الإجابات</strong>
              <span>{counts.total} سؤال</span>
            </div>
            <div className="qr-segment-track" aria-label="التوزيع حسب حالة الإجابة">
              {counts.correct > 0 && <span className="qr-segment qr-segment-correct" style={{ flex: counts.correct }} />}
              {counts.wrong > 0 && <span className="qr-segment qr-segment-wrong" style={{ flex: counts.wrong }} />}
              {counts.unanswered > 0 && <span className="qr-segment qr-segment-unanswered" style={{ flex: counts.unanswered }} />}
            </div>
            <div className="qr-stats-grid">
              <div className="qr-stat">
                <span className="qr-stat-icon qr-stat-icon-correct"><Icon name="check" size={17} /></span>
                <div><strong>{counts.correct}</strong><span>صحيحة</span></div>
              </div>
              <div className="qr-stat">
                <span className="qr-stat-icon qr-stat-icon-wrong"><Icon name="close" size={17} /></span>
                <div><strong>{counts.wrong}</strong><span>خاطئة</span></div>
              </div>
              <div className="qr-stat">
                <span className="qr-stat-icon qr-stat-icon-unanswered"><Icon name="minus" size={17} /></span>
                <div><strong>{counts.unanswered}</strong><span>متروكة</span></div>
              </div>
            </div>
          </div>
        </section>

        <section className="qr-review-section">
          <div className="qr-section-heading">
            <div>
              <span className="qr-section-overline">مراجعة الاختبار</span>
              <h2>راجع إجاباتك</h2>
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
                <span className="qr-empty-icon"><Icon name="book" size={25} /></span>
                <strong>لا توجد أسئلة هنا</strong>
                <p>لا توجد أسئلة ضمن هذا التصنيف.</p>
              </div>
            ) : (
              filteredQuestions.map((item) => {
                const {
                  q, idx, userAnswerIndex, correctAnswerIndex,
                  isUnanswered, isCorrect, degree, status, classification,
                } = item;
                const isOpen = Boolean(expandedIds[q.id]);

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
                    >
                      <span className={`qr-status-mark ${status}`}>
                        {status === "correct" && <Icon name="check" size={17} strokeWidth={2.8} />}
                        {status === "wrong" && <Icon name="close" size={17} strokeWidth={2.8} />}
                        {status === "unanswered" && <Icon name="minus" size={17} strokeWidth={2.8} />}
                      </span>

                      <span className="qr-question-main">
                        <span className="qr-question-title">
                          <strong>السؤال {getOrdinal(idx)}</strong>
                          {classification && <span className="qr-classification">{classification}</span>}
                        </span>
                        <span className={`qr-question-preview ${isEnglish(q.question_text) ? "is-ltr" : "is-rtl"}`}>
                          {q.image_url ? "سؤال يحتوي على صورة" : q.question_text}
                        </span>
                      </span>

                      <span className="qr-question-trailing">
                        <span className={`qr-points ${isCorrect ? "earned" : "not-earned"}`}>
                          {isCorrect ? `+${degree}` : `0 / ${degree}`}
                        </span>
                        <span className={`qr-chevron ${isOpen ? "rotated" : ""}`}>
                          <Icon name="chevron" size={19} />
                        </span>
                      </span>
                    </button>

                    {isOpen && (
                      <div className="qr-question-details">
                        {q.image_url ? (
                          <div className="qr-question-image">
                            <img src={q.image_url} alt={`السؤال ${idx + 1}`} loading="lazy" />
                          </div>
                        ) : (
                          <p className={`qr-question-full ${isEnglish(q.question_text) ? "is-ltr" : "is-rtl"}`}>
                            {q.question_text}
                          </p>
                        )}

                        <div className="qr-answer-list">
                          {!isCorrect && !isUnanswered && (
                            <div className="qr-answer-card wrong">
                              <div className="qr-answer-heading">
                                <span className="qr-answer-icon"><Icon name="close" size={15} /></span>
                                <span>إجابتك</span>
                              </div>
                              <div className="qr-answer-content">
                                {renderOptionContent(q, userAnswerIndex)}
                              </div>
                            </div>
                          )}

                          {!Number.isNaN(correctAnswerIndex) && (
                            <div className="qr-answer-card correct">
                              <div className="qr-answer-heading">
                                <span className="qr-answer-icon"><Icon name="check" size={15} /></span>
                                <span>{isCorrect ? "إجابتك الصحيحة" : "الإجابة الصحيحة"}</span>
                              </div>
                              <div className="qr-answer-content">
                                {renderOptionContent(q, correctAnswerIndex)}
                              </div>
                            </div>
                          )}

                          {isUnanswered && (
                            <div className="qr-unanswered-note">
                              <Icon name="minus" size={16} />
                              لم يتم اختيار إجابة لهذا السؤال.
                            </div>
                          )}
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
        <button className="qr-bottom-primary" type="button" onClick={handleExit}>
          <Icon name="home" size={19} />
          <span>العودة للرئيسية</span>
        </button>
      </footer>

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
              <div>
                <span className="qr-section-overline">التنقل السريع</span>
                <h3 id="qr-sheet-title">خريطة الأسئلة</h3>
                <p>اختر رقم السؤال للانتقال إليه مباشرة.</p>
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
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800;900&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap');

        *, *::before, *::after { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
        html, body { margin: 0; min-height: 100%; background: #f5f6fa; overscroll-behavior-y: none; }
        body { font-family: 'Cairo', system-ui, sans-serif; }
        button { font: inherit; }

        .qr-app {
          --qr-primary: #3157c8;
          --qr-primary-dark: #2445aa;
          --qr-primary-soft: #edf1ff;
          --qr-ink: #171b2b;
          --qr-muted: #777f91;
          --qr-line: #e9ebf1;
          --qr-surface: #fff;
          --qr-bg: #f5f6fa;
          --qr-green: #16845b;
          --qr-green-soft: #eaf6f0;
          --qr-red: #c94b50;
          --qr-red-soft: #fff0f0;
          --qr-amber: #a96c16;
          --qr-amber-soft: #fff5e4;
          min-height: 100dvh;
          display: flex;
          flex-direction: column;
          color: var(--qr-ink);
          background: var(--qr-bg);
          padding-bottom: calc(82px + env(safe-area-inset-bottom));
          font-family: 'Cairo', system-ui, sans-serif;
        }

        .qr-topbar {
          position: sticky; top: 0; z-index: 20;
          min-height: 66px;
          display: grid; grid-template-columns: 42px minmax(0, 1fr) 42px;
          align-items: center; gap: 12px;
          padding: calc(8px + env(safe-area-inset-top)) 18px 8px;
          background: rgba(255,255,255,.92);
          border-bottom: 1px solid rgba(24,31,54,.06);
          backdrop-filter: blur(22px); -webkit-backdrop-filter: blur(22px);
        }
        .qr-icon-button, .qr-map-button {
          width: 42px; height: 42px; border: 0; border-radius: 15px;
          display: grid; place-items: center; cursor: pointer;
          color: #30384d; background: #f3f5fa;
          transition: transform .18s ease, background .18s ease;
        }
        .qr-icon-button:active, .qr-map-button:active { transform: scale(.93); background: #e9edf7; }
        .qr-topbar-title { min-width: 0; display: flex; flex-direction: column; line-height: 1.35; }
        .qr-topbar-kicker { color: var(--qr-muted); font-size: 11px; font-weight: 700; }
        .qr-topbar-title strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 15px; font-weight: 800; }
        .qr-map-button { color: var(--qr-primary); background: var(--qr-primary-soft); }

        .qr-content { width: 100%; max-width: 760px; margin: 0 auto; padding: 20px 16px 30px; flex: 1; }
        .qr-auto-banner {
          display: flex; align-items: center; gap: 10px; margin-bottom: 14px;
          padding: 12px 14px; border-radius: 16px; color: #245b48;
          background: #eaf6f0; font-size: 13px; font-weight: 700;
        }
        .qr-banner-icon { display: grid; place-items: center; width: 27px; height: 27px; border-radius: 50%; background: #d4eddf; flex: 0 0 auto; }

        .qr-result-card {
          position: relative; overflow: hidden; padding: 20px;
          border: 1px solid rgba(34,47,86,.06); border-radius: 26px;
          background: var(--qr-surface); box-shadow: 0 8px 30px rgba(31,42,76,.045);
        }
        .qr-result-card::before {
          content: ""; position: absolute; inset: 0 0 auto; height: 4px;
          background: linear-gradient(90deg, #3157c8 0%, #6b83df 55%, #a7b6f0 100%);
        }
        .qr-result-card-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
        .qr-brand { display: flex; align-items: center; gap: 8px; color: #737b8d; font-size: 12px; font-weight: 800; }
        .qr-brand img { width: 27px; height: 27px; object-fit: contain; }
        .qr-result-tag { padding: 6px 10px; border-radius: 999px; color: var(--qr-green); background: var(--qr-green-soft); font-size: 10px; font-weight: 800; white-space: nowrap; }
        .qr-student-block { margin: 23px 0 19px; text-align: center; }
        .qr-muted-label { color: var(--qr-muted); font-size: 12px; font-weight: 700; }
        .qr-student-block h1 { margin: 2px 0 0; font-size: clamp(23px, 6vw, 29px); line-height: 1.4; font-weight: 900; letter-spacing: -.5px; }
        .qr-student-block p { margin: 2px 0 0; color: var(--qr-muted); font-size: 12px; font-weight: 600; }

        .qr-score-panel {
          display: flex; align-items: center; justify-content: space-between; gap: 12px;
          padding: 17px 18px; border-radius: 20px;
          background: linear-gradient(125deg, #f0f3ff 0%, #f7f8ff 100%);
          border: 1px solid #e8ecff;
        }
        .qr-score-copy { display: flex; flex-direction: column; gap: 3px; }
        .qr-score-copy span { color: #56617c; font-size: 12px; font-weight: 800; }
        .qr-score-copy strong { color: #8992aa; font-size: 10px; font-weight: 600; }
        .qr-score-number { display: flex; align-items: baseline; gap: 7px; direction: ltr; font-family: 'Plus Jakarta Sans', sans-serif; font-variant-numeric: tabular-nums; }
        .qr-score-number strong { color: var(--qr-primary); font-size: 36px; line-height: 1; font-weight: 800; letter-spacing: -1.8px; }
        .qr-score-number span:nth-child(2) { color: #aab2c6; font-size: 21px; }
        .qr-score-number span:last-child { color: #69748e; font-size: 20px; font-weight: 700; }

        .qr-breakdown { margin-top: 20px; }
        .qr-breakdown-heading { display: flex; align-items: center; justify-content: space-between; margin-bottom: 11px; }
        .qr-breakdown-heading strong { font-size: 13px; font-weight: 800; }
        .qr-breakdown-heading span { color: var(--qr-muted); font-size: 11px; font-weight: 700; }
        .qr-segment-track { display: flex; width: 100%; height: 9px; overflow: hidden; gap: 3px; border-radius: 99px; background: #eef0f5; }
        .qr-segment { min-width: 4px; border-radius: 99px; transition: flex .35s ease; }
        .qr-segment-correct { background: #36a879; }
        .qr-segment-wrong { background: #dc686d; }
        .qr-segment-unanswered { background: #e4ad51; }
        .qr-stats-grid { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: 9px; margin-top: 15px; }
        .qr-stat { display: flex; align-items: center; justify-content: center; gap: 8px; min-width: 0; padding: 10px 5px; border-radius: 15px; background: #f8f9fc; }
        .qr-stat-icon { width: 29px; height: 29px; flex: 0 0 auto; display: grid; place-items: center; border-radius: 10px; }
        .qr-stat-icon-correct { color: var(--qr-green); background: var(--qr-green-soft); }
        .qr-stat-icon-wrong { color: var(--qr-red); background: var(--qr-red-soft); }
        .qr-stat-icon-unanswered { color: var(--qr-amber); background: var(--qr-amber-soft); }
        .qr-stat div { display: flex; flex-direction: column; min-width: 0; line-height: 1.3; }
        .qr-stat strong { font-family: 'Plus Jakarta Sans', sans-serif; font-size: 16px; font-weight: 800; font-variant-numeric: tabular-nums; }
        .qr-stat div span { color: var(--qr-muted); font-size: 10px; font-weight: 700; white-space: nowrap; }

        .qr-review-section { margin-top: 30px; }
        .qr-section-heading { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 15px; }
        .qr-section-overline { color: var(--qr-primary); font-size: 10px; font-weight: 800; }
        .qr-section-heading h2 { margin: 1px 0 0; font-size: 20px; line-height: 1.4; font-weight: 900; }
        .qr-expand-button { display: inline-flex; align-items: center; gap: 6px; padding: 8px 10px; border: 0; border-radius: 12px; background: #eaf0ff; color: var(--qr-primary); font-size: 11px; font-weight: 800; white-space: nowrap; cursor: pointer; }
        .qr-expand-button:active { transform: scale(.96); }

        .qr-filter-scroller { display: flex; gap: 8px; overflow-x: auto; padding: 0 0 12px; scrollbar-width: none; }
        .qr-filter-scroller::-webkit-scrollbar { display: none; }
        .qr-filter-chip { display: inline-flex; align-items: center; gap: 7px; flex: 0 0 auto; padding: 8px 12px; border: 1px solid #e7e9f0; border-radius: 12px; color: #626b7e; background: #fff; font-size: 11px; font-weight: 800; cursor: pointer; transition: .18s ease; }
        .qr-filter-chip span { display: grid; place-items: center; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 7px; color: inherit; background: #f0f2f7; font-family: 'Plus Jakarta Sans', sans-serif; font-size: 10px; }
        .qr-filter-chip.active { color: #fff; background: var(--qr-primary); border-color: var(--qr-primary); box-shadow: 0 4px 12px rgba(49,87,200,.18); }
        .qr-filter-chip.active span { color: #fff; background: rgba(255,255,255,.18); }

        .qr-question-list { overflow: hidden; border: 1px solid #e9ebf1; border-radius: 21px; background: #fff; box-shadow: 0 7px 24px rgba(31,42,76,.035); }
        .qr-question-item + .qr-question-item { border-top: 1px solid #eff0f4; }
        .qr-question-item { scroll-margin-top: 90px; }
        .qr-question-trigger { width: 100%; min-height: 76px; display: flex; align-items: center; gap: 11px; padding: 13px 14px; border: 0; color: inherit; background: transparent; text-align: right; cursor: pointer; }
        .qr-question-trigger:active { background: #f8f9fc; }
        .qr-status-mark { width: 33px; height: 33px; display: grid; place-items: center; flex: 0 0 auto; border-radius: 12px; }
        .qr-status-mark.correct { color: var(--qr-green); background: var(--qr-green-soft); }
        .qr-status-mark.wrong { color: var(--qr-red); background: var(--qr-red-soft); }
        .qr-status-mark.unanswered { color: var(--qr-amber); background: var(--qr-amber-soft); }
        .qr-question-main { display: flex; flex: 1; flex-direction: column; min-width: 0; gap: 3px; }
        .qr-question-title { display: flex; align-items: center; gap: 7px; min-width: 0; }
        .qr-question-title strong { font-size: 12px; font-weight: 900; white-space: nowrap; }
        .qr-classification { max-width: 100px; overflow: hidden; text-overflow: ellipsis; padding: 2px 7px; border-radius: 6px; color: #70798c; background: #f1f3f7; font-size: 9px; font-weight: 700; white-space: nowrap; }
        .qr-question-preview { display: block; overflow: hidden; color: #858c9b; font-size: 11px; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
        .qr-question-trailing { display: flex; align-items: center; gap: 8px; flex: 0 0 auto; }
        .qr-points { padding: 4px 7px; border-radius: 8px; font-family: 'Plus Jakarta Sans', sans-serif; font-size: 10px; font-weight: 800; direction: ltr; white-space: nowrap; }
        .qr-points.earned { color: var(--qr-green); background: var(--qr-green-soft); }
        .qr-points.not-earned { color: #8b7180; background: #f6f1f3; }
        .qr-chevron { display: grid; place-items: center; color: #a4aaba; transition: transform .22s ease; }
        .qr-chevron.rotated { transform: rotate(180deg); }

        .qr-question-details { padding: 2px 15px 17px 58px; animation: qr-reveal .22s ease both; }
        @keyframes qr-reveal { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
        .qr-question-full { margin: 8px 0 13px; color: #272d3d; font-size: 14px; font-weight: 700; line-height: 1.9; }
        .qr-question-image { display: flex; justify-content: center; margin: 9px 0 13px; padding: 9px; border: 1px solid #eceef3; border-radius: 15px; background: #fafbfe; }
        .qr-question-image img { display: block; max-width: 100%; max-height: 260px; object-fit: contain; border-radius: 9px; }
        .qr-answer-list { display: flex; flex-direction: column; gap: 9px; }
        .qr-answer-card { padding: 10px 12px; border: 1px solid; border-radius: 14px; }
        .qr-answer-card.correct { border-color: #d4ecdf; background: #f3faf6; }
        .qr-answer-card.wrong { border-color: #f2dada; background: #fff7f7; }
        .qr-answer-heading { display: flex; align-items: center; gap: 7px; margin-bottom: 8px; color: #566174; font-size: 10px; font-weight: 800; }
        .qr-answer-card.correct .qr-answer-heading { color: var(--qr-green); }
        .qr-answer-card.wrong .qr-answer-heading { color: var(--qr-red); }
        .qr-answer-icon { display: grid; place-items: center; width: 21px; height: 21px; border-radius: 7px; color: currentColor; background: rgba(0,0,0,.045); }
        .qr-answer-content { min-width: 0; }
        .qr-option-row, .qr-option-media { display: flex; align-items: center; gap: 9px; min-width: 0; }
        .qr-option-key { width: 24px; height: 24px; display: grid; place-items: center; flex: 0 0 auto; border: 1px solid #dce1e9; border-radius: 8px; color: #697286; background: #fff; font-family: 'Plus Jakarta Sans', sans-serif; font-size: 10px; font-weight: 800; }
        .qr-answer-card.correct .qr-option-key { color: var(--qr-green); border-color: #c5e4d4; }
        .qr-answer-card.wrong .qr-option-key { color: var(--qr-red); border-color: #efd0d0; }
        .qr-option-text { min-width: 0; color: #303749; font-size: 12px; font-weight: 700; line-height: 1.6; overflow-wrap: anywhere; }
        .qr-option-media img { max-width: 180px; max-height: 110px; object-fit: contain; border-radius: 9px; background: #fff; }
        .qr-unanswered-note { display: flex; align-items: center; gap: 7px; padding: 10px 12px; border-radius: 12px; color: #94641e; background: #fff7e9; font-size: 11px; font-weight: 700; }
        .is-ltr { direction: ltr; text-align: left; unicode-bidi: isolate; }
        .is-rtl { direction: rtl; text-align: right; unicode-bidi: isolate; }
        .qr-empty-state { display: flex; flex-direction: column; align-items: center; padding: 38px 18px; text-align: center; }
        .qr-empty-icon { width: 52px; height: 52px; display: grid; place-items: center; margin-bottom: 10px; border-radius: 17px; color: var(--qr-primary); background: var(--qr-primary-soft); }
        .qr-empty-state strong { font-size: 14px; font-weight: 900; }
        .qr-empty-state p { margin: 3px 0 0; color: var(--qr-muted); font-size: 11px; }

        .qr-bottom-bar {
          position: fixed; inset: auto 0 0; z-index: 25;
          display: grid; grid-template-columns: minmax(0, .95fr) minmax(0, 1.35fr); gap: 10px;
          padding: 11px 16px calc(11px + env(safe-area-inset-bottom));
          border-top: 1px solid rgba(25,34,58,.07);
          background: rgba(255,255,255,.94);
          backdrop-filter: blur(22px); -webkit-backdrop-filter: blur(22px);
        }
        .qr-bottom-bar button { min-height: 48px; display: inline-flex; align-items: center; justify-content: center; gap: 8px; border-radius: 15px; font-size: 12px; font-weight: 800; cursor: pointer; transition: transform .16s ease, filter .16s ease; }
        .qr-bottom-bar button:active { transform: scale(.97); }
        .qr-bottom-secondary { border: 1px solid #e7eaf1; color: #46516a; background: #fff; }
        .qr-bottom-primary { border: 1px solid var(--qr-primary); color: #fff; background: var(--qr-primary); box-shadow: 0 5px 13px rgba(49,87,200,.2); }

        .qr-sheet-backdrop { position: fixed; inset: 0; z-index: 50; display: flex; align-items: flex-end; justify-content: center; padding-top: 30px; background: rgba(15,21,38,.48); backdrop-filter: blur(5px); animation: qr-fade .18s ease both; }
        @keyframes qr-fade { from { opacity: 0; } to { opacity: 1; } }
        .qr-question-sheet { width: 100%; max-width: 680px; max-height: min(82dvh, 760px); display: flex; flex-direction: column; padding: 10px 20px calc(22px + env(safe-area-inset-bottom)); border-radius: 27px 27px 0 0; background: #fff; box-shadow: 0 -10px 50px rgba(0,0,0,.12); animation: qr-sheet-up .24s cubic-bezier(.2,.8,.2,1) both; }
        @keyframes qr-sheet-up { from { transform: translateY(35px); } to { transform: translateY(0); } }
        .qr-sheet-handle { width: 38px; height: 4px; flex: 0 0 auto; margin: 0 auto 17px; border-radius: 99px; background: #d9dce5; }
        .qr-sheet-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding-bottom: 15px; border-bottom: 1px solid #eef0f4; }
        .qr-sheet-header h3 { margin: 1px 0 0; font-size: 20px; font-weight: 900; }
        .qr-sheet-header p { margin: 2px 0 0; color: var(--qr-muted); font-size: 11px; font-weight: 600; }
        .qr-sheet-close { width: 36px; height: 36px; display: grid; place-items: center; border: 0; border-radius: 12px; color: #596176; background: #f2f4f8; cursor: pointer; }
        .qr-sheet-legend { display: flex; flex-wrap: wrap; gap: 10px 16px; padding: 14px 0; }
        .qr-sheet-legend span { display: inline-flex; align-items: center; gap: 6px; color: #697286; font-size: 10px; font-weight: 700; }
        .qr-sheet-legend i { width: 8px; height: 8px; border-radius: 50%; }
        .qr-sheet-legend i.correct { background: #36a879; }
        .qr-sheet-legend i.wrong { background: #dc686d; }
        .qr-sheet-legend i.unanswered { background: #e4ad51; }
        .qr-sheet-legend strong { color: #303749; font-family: 'Plus Jakarta Sans', sans-serif; font-size: 11px; }
        .qr-question-matrix { display: grid; grid-template-columns: repeat(auto-fill, minmax(46px, 1fr)); gap: 9px; overflow-y: auto; padding: 2px 1px 8px; overscroll-behavior: contain; }
        .qr-matrix-cell { height: 44px; border: 1px solid; border-radius: 13px; font-family: 'Plus Jakarta Sans', sans-serif; font-size: 12px; font-weight: 800; cursor: pointer; transition: transform .15s ease; }
        .qr-matrix-cell:active { transform: scale(.92); }
        .qr-matrix-cell.correct { color: #16845b; border-color: #d0eadc; background: #eff8f3; }
        .qr-matrix-cell.wrong { color: #c94b50; border-color: #f1d6d6; background: #fff4f4; }
        .qr-matrix-cell.unanswered { color: #a96c16; border-color: #f2dfbd; background: #fff8ec; }

        @media (min-width: 700px) {
          .qr-app { padding-bottom: 28px; }
          .qr-content { padding: 28px 22px 40px; }
          .qr-result-card { padding: 25px 28px; }
          .qr-bottom-bar { position: static; width: min(100% - 44px, 716px); margin: 0 auto 24px; padding: 0; border: 0; background: transparent; backdrop-filter: none; }
          .qr-bottom-bar button { min-height: 50px; }
          .qr-question-details { padding-left: 61px; }
        }
        @media (max-width: 380px) {
          .qr-content { padding-inline: 12px; }
          .qr-result-card { padding: 17px 14px; border-radius: 22px; }
          .qr-stats-grid { gap: 5px; }
          .qr-stat { gap: 5px; }
          .qr-stat-icon { width: 26px; height: 26px; }
          .qr-stat div span { font-size: 9px; }
          .qr-question-trigger { gap: 8px; padding-inline: 10px; }
          .qr-question-details { padding-inline: 12px; }
          .qr-points { font-size: 9px; padding-inline: 5px; }
        }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { scroll-behavior: auto !important; animation-duration: .01ms !important; transition-duration: .01ms !important; }
        }
      `}</style>
    </div>
  );
}
