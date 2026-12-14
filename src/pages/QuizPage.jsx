import { useEffect, useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { toast } from "react-hot-toast";
import Footer from "./Footer";
import ConfirmDialog from "./ConfirmDialog";

const LoadingScreen = () => (
  <div className="loading-overlay">
    <div className="loading-content">
      <div className="status-section">
        <h2 className="loading-title">يرجى الانتظار</h2>
        <div className="loading-bar-container"><div className="loading-bar-shimmer"></div></div>
        <p className="loading-text">جاري تحضير الاختبار...</p>
      </div>
    </div>
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap');
      .loading-overlay{position:fixed;inset:0;background:#f8fafc;display:flex;align-items:center;justify-content:center;z-index:9999;direction:rtl;font-family:'Cairo',sans-serif;overflow:hidden}
      .loading-content{position:relative;text-align:center;display:flex;flex-direction:column;align-items:center;gap:20px}
      .loading-title{color:#1e293b;font-size:1.8rem;font-weight:700;margin-bottom:15px}
      .loading-text{color:#64748b;font-size:1rem;margin-top:15px}
      .loading-bar-container{width:260px;height:6px;background:#e2e8f0;border-radius:10px;position:relative;overflow:hidden;margin:0 auto}
      .loading-bar-shimmer{position:absolute;top:0;left:0;height:100%;width:40%;background:linear-gradient(90deg,transparent,#3b82f6,transparent);animation:shimmer 1.5s infinite}
      @keyframes shimmer{0%{left:-50%}100%{left:150%}}
    `}</style>
  </div>
);

const formatDegree = (degree) => {
  if (!degree) return "";
  return degree === 1 ? "1 Point" : `${degree} Points`;
};

export default function QuizPage() {
  const navigate = useNavigate();
  const [subjectName, setSubjectName] = useState("");
  const [blocks, setBlocks] = useState([]);
  const [currentBlockIndex, setCurrentBlockIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [timeLeft, setTimeLeft] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [offlineError, setOfflineError] = useState(false);
  const [studentId, setStudentId] = useState(null);
  const [activationId, setActivationId] = useState(null);
  const [testInfo, setTestInfo] = useState(null);
  const [isReviewMode, setIsReviewMode] = useState(false);

  const [confirmState, setConfirmState] = useState({
    isOpen: false, title: "", message: "", confirmText: "", cancelText: "", resolve: null,
  });

  const hasAutoSubmitted = useRef(false);
  const timerRef = useRef(null);
  const blocksRef = useRef([]);
  const selectedAnswersRef = useRef({});
  const dotsContainerRef = useRef(null);

  useEffect(() => {
    blocksRef.current = blocks;
    selectedAnswersRef.current = selectedAnswers;
  }, [blocks, selectedAnswers]);

  useEffect(() => {
    document.title = subjectName ? `${subjectName} - أ. محمد أبو سليمان` : "جاري تحضير الاختبار..";
  }, [subjectName]);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") navigate("/login", { replace: true });
    });
    return () => subscription.unsubscribe();
  }, [navigate]);

  const getTimerKey = useCallback(() => {
    if (!studentId || !activationId) return null;
    return `quiz_timer_${studentId}_${activationId}`;
  }, [studentId, activationId]);

  const getAnswersKey = useCallback(() => {
    if (!studentId || !activationId) return null;
    return `quiz_answers_${studentId}_${activationId}`;
  }, [studentId, activationId]);

  const showConfirm = (opts) => new Promise((resolve) => {
    setConfirmState({
      isOpen: true, title: opts.title || "تأكيد", message: opts.message,
      confirmText: opts.confirmText || "تأكيد", cancelText: opts.cancelText || "إلغاء", resolve,
    });
  });
  const handleConfirm = () => { confirmState.resolve?.(true); setConfirmState((p) => ({ ...p, isOpen: false })); };
  const handleCancel = () => { confirmState.resolve?.(false); setConfirmState((p) => ({ ...p, isOpen: false })); };

  // ============ Submit ============
  const performSubmit = useCallback(async (isAuto = false) => {
    if (hasAutoSubmitted.current || submitting) return false;

    if (!navigator.onLine) {
      toast.error("انقطع الاتصال بالإنترنت! يرجى التأكد من الشبكة.");
      setOfflineError(true);
      return false;
    }

    hasAutoSubmitted.current = true;
    setSubmitting(true);
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) { navigate("/login", { replace: true }); return false; }

      let studentName = "طالب";
      try {
        const { data: profile } = await supabase
          .from("profiles").select("name").eq("id", user.id).maybeSingle();
        if (profile?.name) studentName = profile.name;
      } catch {}

      const currentBlocks = blocksRef.current;
      const currentAnswers = selectedAnswersRef.current;

      let allQuestions = [];
      currentBlocks.forEach((b) => {
        if (b.type === "passage") allQuestions.push(...b.questions);
        else allQuestions.push(b.question);
      });

      // بناء إجابات لكل سؤال (test_question_id محفوظ في كل سؤال)
      const answerRecords = allQuestions.map((q) => {
        const selected = currentAnswers[q.id];
        const isCorrect = selected !== undefined && parseInt(selected) === parseInt(q.correct_option);
        return {
          activation_id: activationId,
          test_question_id: q.test_question_id,
          selected_option: selected !== undefined ? selected : null,
          is_correct: isCorrect,
          earned_degree: isCorrect ? Number(q.degree || 1) : 0,
        };
      });

      const totalScore = answerRecords.reduce((s, r) => s + r.earned_degree, 0);
      const totalPossible = allQuestions.reduce((s, q) => s + Number(q.degree || 1), 0);

      // حفظ الإجابات (upsert لأن المستخدم قد يعيد المحاولة)
      const { error: ansErr } = await supabase
        .from("student_answers")
        .upsert(answerRecords, { onConflict: "activation_id,test_question_id" });
      if (ansErr) throw ansErr;

      // تحديث التفعيل
      const { error: actErr } = await supabase
        .from("test_activations")
        .update({
          status: "completed",
          score: totalScore,
          completed_at: new Date().toISOString(),
        })
        .eq("id", activationId);
      if (actErr) throw actErr;

      // مسح التخزين المحلي
      const tKey = getTimerKey(); if (tKey) localStorage.removeItem(tKey);
      const aKey = getAnswersKey(); if (aKey) localStorage.removeItem(aKey);

      navigate("/result", {
        state: {
          score: totalScore,
          totalPossible,
          total_questions: allQuestions.length,
          questions: allQuestions,
          selectedAnswers: currentAnswers,
          studentName,
          subjectName: testInfo?.title || subjectName,
          testTitle: testInfo?.title,
        },
        replace: true,
      });
      return true;
    } catch (err) {
      console.error("Submit error:", err);
      hasAutoSubmitted.current = false;
      setSubmitting(false);
      setOfflineError(true);
      toast.error("فشل التسليم: " + err.message);
      return false;
    }
  }, [navigate, submitting, activationId, testInfo, subjectName, getTimerKey, getAnswersKey]);

  const handleAutoSubmit = useCallback(() => {
    if (hasAutoSubmitted.current || submitting) return;
    performSubmit(true);
  }, [performSubmit, submitting]);

  // ============ Timer ============
  useEffect(() => {
    if (!loading && blocks.length > 0 && timeLeft !== null && !hasAutoSubmitted.current && !isReviewMode) {
      if (timeLeft === 0) { handleAutoSubmit(); return; }
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            if (!hasAutoSubmitted.current && !submitting) handleAutoSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [loading, blocks, timeLeft, handleAutoSubmit, submitting, isReviewMode]);

  useEffect(() => {
    const onOnline = () => {
      if (offlineError) {
        toast.success("تم استعادة الاتصال! جاري التسليم...");
        performSubmit(true);
      }
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [offlineError, performSubmit]);

  useEffect(() => {
    if (timeLeft !== null && !loading && studentId && activationId && !isReviewMode) {
      const key = getTimerKey();
      if (key) localStorage.setItem(key, JSON.stringify({ timeLeft, timestamp: Date.now() }));
    }
  }, [timeLeft, loading, studentId, activationId, isReviewMode, getTimerKey]);

  useEffect(() => {
    if (!loading && studentId && activationId && !isReviewMode && Object.keys(selectedAnswers).length > 0) {
      const key = getAnswersKey();
      if (key) localStorage.setItem(key, JSON.stringify(selectedAnswers));
    }
  }, [selectedAnswers, loading, studentId, activationId, isReviewMode, getAnswersKey]);

  // ============ Fetch Quiz ============
  const fetchQuizData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) return navigate("/login", { replace: true });

      setStudentId(user.id);

      // 1) جلب أحدث تفعيل نشط
      const { data: activation, error: actErr } = await supabase
        .from("test_activations")
        .select("*, tests!inner(id, title, total_marks, is_open, subject_id, created_at)")
        .eq("student_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (actErr) throw actErr;
      if (!activation) { setError("no_active_test"); return; }

      setActivationId(activation.id);
      setTestInfo(activation.tests);

      const testId = activation.tests.id;
      const isCompleted = activation.status === "completed";

      // 2) جلب أسئلة الاختبار مع تفاصيلها
      const { data: tqData, error: tqErr } = await supabase
        .from("test_questions")
        .select(`
          id, degree, order_index,
          questions!inner(
            id, question_text, options, correct_option, image_url,
            image_option_a, image_option_b, image_option_c, image_option_d,
            passage_id, classification, unit_number
          )
        `)
        .eq("test_id", testId)
        .order("order_index", { ascending: true });

      if (tqErr) throw tqErr;
      if (!tqData || tqData.length === 0) { setError("no_questions"); return; }

      // 3) جلب القطع
      const passageIds = [...new Set(tqData.map((x) => x.questions.passage_id).filter(Boolean))];
      let passages = [];
      if (passageIds.length > 0) {
        const { data: pData } = await supabase.from("passages").select("*").in("id", passageIds);
        passages = pData || [];
      }
      const passageMap = {};
      passages.forEach((p) => { passageMap[p.id] = p; });

      // 4) جلب معلومات المادة
      const { data: subjectInfo } = await supabase
        .from("subjects").select("name, duration_minutes").eq("id", activation.tests.subject_id).single();

      setSubjectName(subjectInfo?.name || "اختبار");

      // 5) بناء الكتل: Reading grouped by passage → ثم standalone
      const finalBlocks = [];
      let currentPassageId = null;
      let currentPassageQuestions = [];

      const flushPassage = () => {
        if (currentPassageQuestions.length > 0) {
          finalBlocks.push({
            type: "passage",
            passage: passageMap[currentPassageId] || { id: currentPassageId, title: `Passage ${currentPassageId}`, passage_text: "" },
            questions: currentPassageQuestions,
          });
          currentPassageQuestions = [];
          currentPassageId = null;
        }
      };

      for (const tq of tqData) {
        const q = {
          ...tq.questions,
          degree: tq.degree,
          test_question_id: tq.id,
        };
        if (q.passage_id) {
          if (q.passage_id === currentPassageId) {
            currentPassageQuestions.push(q);
          } else {
            flushPassage();
            currentPassageId = q.passage_id;
            currentPassageQuestions = [q];
          }
        } else {
          flushPassage();
          finalBlocks.push({ type: "single", question: q });
        }
      }
      flushPassage();

      setBlocks(finalBlocks);
      setCurrentBlockIndex(0);

      // 6) وضع المراجعة / المؤقت
      if (isCompleted) {
        setIsReviewMode(true);
        const { data: answers } = await supabase
          .from("student_answers")
          .select(`
            test_question_id, selected_option,
            test_questions!inner(question_id)
          `)
          .eq("activation_id", activation.id);
        const map = {};
        (answers || []).forEach((a) => {
          if (a.test_questions?.question_id) map[a.test_questions.question_id] = a.selected_option;
        });
        setSelectedAnswers(map);
        setTimeLeft(null);
      } else {
        setIsReviewMode(false);
        // استعادة إجابات محفوظة
        const key = `quiz_answers_${user.id}_${activation.id}`;
        const saved = localStorage.getItem(key);
        if (saved) { try { setSelectedAnswers(JSON.parse(saved)); } catch {} }

        // المؤقت
        const durationMinutes = subjectInfo?.duration_minutes || 60;
        const defaultTime = durationMinutes * 60;
        const tKey = `quiz_timer_${user.id}_${activation.id}`;
        const savedTimer = localStorage.getItem(tKey);
        let initialTime = defaultTime;
        if (savedTimer) {
          try {
            const { timeLeft: savedTL, timestamp } = JSON.parse(savedTimer);
            const elapsed = Math.floor((Date.now() - timestamp) / 1000);
            const rem = Math.max(0, savedTL - elapsed);
            if (rem < defaultTime) initialTime = rem;
          } catch {}
        }
        setTimeLeft(initialTime);

        // بدء التفعيل (إذا لم يبدأ)
        if (!activation.started_at) {
          await supabase.from("test_activations")
            .update({ started_at: new Date().toISOString() })
            .eq("id", activation.id);
        }
      }

      hasAutoSubmitted.current = false;
    } catch (err) {
      console.error(err);
      setError("error");
    } finally {
      setTimeout(() => setLoading(false), 800);
    }
  }, [navigate]);

  useEffect(() => {
    fetchQuizData();
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [fetchQuizData]);

  useEffect(() => {
    if (dotsContainerRef.current) {
      const a = dotsContainerRef.current.querySelector(".dot.active");
      a?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }
  }, [currentBlockIndex]);

  const handleSubmitQuiz = async () => {
    if (hasAutoSubmitted.current || submitting) return;
    const totalQ = blocks.reduce((a, b) => a + (b.type === "passage" ? b.questions.length : 1), 0);
    const answered = Object.keys(selectedAnswers).length;
    const unanswered = totalQ - answered;
    let msg = "هل أنت متأكد من إنهاء وتسليم الاختبار؟";
    if (unanswered > 0) msg = `لديك ${unanswered} سؤال بدون إجابة.\n\n${msg}`;

    const confirmed = await showConfirm({ title: "تسليم الاختبار", message: msg, confirmText: "تسليم", cancelText: "مراجعة" });
    if (!confirmed) return;
    performSubmit(false);
  };

  const formatTime = (s) => s === null ? "--:--" : `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;
  const handleAnswerSelect = (qId, idx) => { if (!isReviewMode) setSelectedAnswers((p) => ({ ...p, [qId]: idx })); };

  if (loading) return <LoadingScreen />;

  if (error) {
    return (
      <div className="quiz-page-wrapper" style={{ direction: "ltr" }}>
        <header className="quiz-header">
          <div className="timer-pill"><span>⏱️</span><span>00:00</span></div>
          <div className="center-brand"><img src="https://i.imgur.com/U5iofms.png" alt="Logo" className="quiz-logo" /></div>
        </header>
        <main className="quiz-main-content">
          <div className="empty-state-card">
            <h2 className="empty-state-title">
              {error === "no_questions" ? "No Questions" : "No Active Test"}
            </h2>
            <p className="empty-state-description">
              {error === "no_questions"
                ? "No questions were found for this test. Please contact your teacher."
                : "You don't have an active test. Please contact your teacher to activate one."}
            </p>
            <button onClick={() => navigate("/dashboard")} className="back-to-dashboard-btn">Back to Dashboard</button>
          </div>
        </main>
        <Footer />
        <style>{`
          .quiz-page-wrapper{min-height:100vh;display:flex;flex-direction:column;background:#f4f7fb}
          .quiz-header{background:#fff;padding:16px 40px;display:flex;justify-content:space-between;align-items:center;border-radius:0 0 32px 32px;box-shadow:0 8px 32px rgba(15,23,42,0.08);position:sticky;top:0;z-index:1000}
          .timer-pill{background:#fff;border:1px solid #e2e8f0;padding:8px 20px;border-radius:50px;font-weight:700;display:flex;gap:8px}
          .quiz-logo{height:65px}
          .quiz-main-content{flex:1;padding:50px 20px;display:flex;align-items:center;justify-content:center}
          .empty-state-card{background:#fff;padding:50px;border-radius:28px;text-align:center;max-width:500px;box-shadow:0 12px 40px rgba(0,0,0,0.06)}
          .empty-state-title{font-size:26px;font-weight:800;color:#1e293b;margin-bottom:12px}
          .empty-state-description{font-size:16px;color:#64748b;margin-bottom:32px;line-height:1.6}
          .back-to-dashboard-btn{background:#3b82f6;color:#fff;border:none;padding:14px 32px;border-radius:14px;font-size:16px;font-weight:700;cursor:pointer}
        `}</style>
      </div>
    );
  }

  const currentBlock = blocks[currentBlockIndex];
  if (!currentBlock) return null;

  const totalBlocks = blocks.length;
  const totalQuestionsCount = blocks.reduce((a, b) => a + (b.type === "passage" ? b.questions.length : 1), 0);
  const answeredCount = Object.keys(selectedAnswers).length;
  const progress = totalQuestionsCount > 0 ? (answeredCount / totalQuestionsCount) * 100 : 0;
  const optionLabels = ["A", "B", "C", "D"];

  const currentQuestion = currentBlock.type === "passage" ? currentBlock.questions[0] : currentBlock.question;
  const currentDegree = currentBlock.type === "passage"
    ? currentBlock.questions.reduce((s, q) => s + (q.degree || 1), 0)
    : currentQuestion?.degree || 1;

  // ⭐ عنوان القسم (Classification) للعرض
  const currentClassification = currentBlock.type === "passage"
    ? "Reading"
    : currentBlock.question?.classification || "";

  return (
    <div className="quiz-page-wrapper" style={{ direction: "ltr" }}>
      <header className="quiz-header">
        <div className="timer-pill">
          <span>⏱️</span>
          <span className={timeLeft < 60 ? "time-critical" : timeLeft < 300 ? "time-warning" : ""}>
            {isReviewMode ? "--:--" : formatTime(timeLeft)}
          </span>
        </div>
        <div className="center-brand">
          <img src="https://i.imgur.com/U5iofms.png" alt="Logo" className="quiz-logo" />
        </div>
        {!isReviewMode ? (
          <button onClick={handleSubmitQuiz} disabled={submitting || (timeLeft === 0 && hasAutoSubmitted.current)} className="submit-quiz-btn">
            {submitting ? "Submitting..." : "Submit Exam"}
          </button>
        ) : (
          <button onClick={() => navigate("/dashboard")} className="submit-quiz-btn" style={{ background: "#3b82f6" }}>
            Back Home
          </button>
        )}
      </header>

      <div className="progress-container"><div className="progress-bar" style={{ width: `${progress}%` }}></div></div>

      <main className="quiz-main-content">
        {offlineError && (
          <div className="offline-notification-banner">
            <div className="offline-banner-content">
              <span className="offline-banner-icon">⚠️</span>
              <p>Connection lost! Your answers are safely backed up. Submission will resume automatically when online.</p>
              <button onClick={() => performSubmit(timeLeft === 0)} className="retry-submit-btn">Retry Now</button>
            </div>
          </div>
        )}

        <div className="question-section">
          <div className="question-card">
            <div className="q-header">
              <span className="q-number">
                {currentBlock.type === "passage"
                  ? `Passage • Question ${currentBlockIndex + 1} of ${totalBlocks}`
                  : `Question ${currentBlockIndex + 1} of ${totalBlocks}`}
                <span className="question-degree">({formatDegree(currentDegree)})</span>
              </span>
              {currentClassification && (
                <span className={`classification-tag cls-${currentClassification.toLowerCase()}`}>
                  {currentClassification}
                </span>
              )}
            </div>

            {currentBlock.type === "passage" && currentBlock.passage && (
              <div className="passage-box">
                <div className="passage-accent"></div>
                <h3>{currentBlock.passage.title}</h3>
                <p>{currentBlock.passage.passage_text}</p>
              </div>
            )}

            <div className="questions-container">
              {(currentBlock.type === "passage" ? currentBlock.questions : [currentBlock.question]).map((q, qIdx) => (
                <div key={q.id} className="single-question-wrapper"
                  style={{ marginBottom: qIdx < (currentBlock.type === "passage" ? currentBlock.questions.length - 1 : 0) ? "50px" : "0" }}>
                  {currentBlock.type === "passage" && (
                    <div className="question-header">
                      <span className="question-number">Question {qIdx + 1} • ({formatDegree(q.degree)})</span>
                    </div>
                  )}

                  {q.image_url ? (
                    <div className="question-image-container"><img src={q.image_url} alt="Question" className="question-image" /></div>
                  ) : (
                    <h2 className="question-text">{q.question_text}</h2>
                  )}

                  <div className="options-grid english-options">
                    {q.options?.map((opt, idx) => {
                      const letter = ["a", "b", "c", "d"][idx];
                      const optImg = q[`image_option_${letter}`];
                      const isSelected = selectedAnswers[q.id] === idx;
                      const isCorrect = parseInt(q.correct_option) === idx;
                      return (
                        <div key={idx}
                          className={`option-item ${isSelected ? "selected" : ""} ${isReviewMode && isCorrect ? "correct-answer-view" : ""} ${isReviewMode && isSelected && !isCorrect ? "wrong-answer-view" : ""}`}
                          onClick={() => handleAnswerSelect(q.id, idx)}>
                          <span className="option-label">{optionLabels[idx]}</span>
                          {optImg ? (
                            <div className="option-image-wrapper"><img src={optImg} alt={`option ${optionLabels[idx]}`} className="option-image" /></div>
                          ) : (
                            <span className="option-value">{opt}</span>
                          )}
                          <div className="check-circle"></div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="quiz-nav-controls">
            <button className="nav-btn prev" disabled={currentBlockIndex === 0} onClick={() => setCurrentBlockIndex((p) => p - 1)}>Previous</button>
            <div className="q-dots-scroll-container" ref={dotsContainerRef}>
              {blocks.map((block, idx) => {
                let isCompleted = false;
                if (block.type === "passage") isCompleted = block.questions.every((q) => selectedAnswers[q.id] !== undefined);
                else isCompleted = selectedAnswers[block.question.id] !== undefined;
                return (
                  <div key={idx} className={`dot ${currentBlockIndex === idx ? "active" : ""} ${isCompleted ? "completed" : ""}`}
                    onClick={() => setCurrentBlockIndex(idx)}>
                    {idx + 1}
                  </div>
                );
              })}
            </div>
            <button className="nav-btn next" disabled={currentBlockIndex === totalBlocks - 1} onClick={() => setCurrentBlockIndex((p) => p + 1)}>Next</button>
          </div>
        </div>
      </main>

      <Footer />
      <ConfirmDialog
        isOpen={confirmState.isOpen}
        title={confirmState.title}
        message={confirmState.message}
        confirmText={confirmState.confirmText}
        cancelText={confirmState.cancelText}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; }
        body { font-family: 'Cairo', sans-serif; -webkit-font-smoothing: antialiased; }
        .quiz-page-wrapper { min-height: 100vh; display: flex; flex-direction: column; background: #f4f7fb; }
        .quiz-header { background: rgba(255,255,255,0.85); backdrop-filter: blur(20px); padding: 16px 40px; display: flex; justify-content: space-between; align-items: center; position: sticky; top: 0; z-index: 1000; border-radius: 0 0 32px 32px; box-shadow: 0 8px 32px rgba(15,23,42,0.08); }
        .timer-pill { background: #fff; border: 1px solid #eef2f6; padding: 8px 20px; border-radius: 50px; font-weight: 700; color: #1e293b; display: flex; align-items: center; gap: 8px; font-size: 1.1rem; }
        .time-warning { color: #f59e0b; animation: pulse 1.5s infinite; }
        .time-critical { color: #ef4444; animation: pulse 0.5s infinite; }
        @keyframes pulse { 50% { opacity: 0.7; } }
        .quiz-logo { height: 65px; }
        .submit-quiz-btn { background: #ef4444; color: #fff; border: none; padding: 12px 28px; border-radius: 14px; font-weight: 700; cursor: pointer; font-family: 'Cairo'; }
        .submit-quiz-btn:hover:not(:disabled) { background: #dc2626; }
        .submit-quiz-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .progress-container { height: 6px; background: #eef2f6; }
        .progress-bar { height: 100%; background: linear-gradient(90deg, #3b82f6, #8b5cf6); transition: width 0.5s; }
        .quiz-main-content { flex: 1; padding: 40px 20px; max-width: 960px; margin: 0 auto; width: 100%; }
        .offline-notification-banner { background: #fef2f2; border: 2px dashed #fca5a5; border-radius: 20px; padding: 16px 24px; margin-bottom: 28px; }
        .offline-banner-content { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
        .offline-banner-content p { color: #991b1b; font-weight: 700; flex: 1; }
        .retry-submit-btn { background: #dc2626; color: #fff; border: none; padding: 10px 20px; border-radius: 12px; font-family: 'Cairo'; font-weight: 700; cursor: pointer; }
        .question-card { background: #fff; border-radius: 28px; padding: 45px; box-shadow: 0 12px 40px -12px rgba(0,0,0,0.06); margin-bottom: 30px; }
        .q-header { margin-bottom: 24px; display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
        .q-number { background: #f0fdf4; color: #16a34a; padding: 8px 18px; border-radius: 100px; font-weight: 700; font-size: 0.95rem; border: 1px solid #dcfce7; }
        .question-degree { margin-inline-start: 8px; font-size: 0.85rem; color: #64748b; }
        .classification-tag { padding: 6px 14px; border-radius: 100px; font-size: 0.78rem; font-weight: 700; }
        .cls-reading { background: #e0e7ff; color: #4338ca; }
        .cls-grammar { background: #fce7f3; color: #be185d; }
        .cls-vocabulary { background: #d1fae5; color: #047857; }
        .passage-box { padding: 30px; border-radius: 20px; margin-bottom: 35px; background: #f8fafc; border: 1px solid #e2e8f0; position: relative; }
        .passage-accent { position: absolute; top: 0; inset-inline-start: 0; bottom: 0; width: 4px; background: #3b82f6; }
        .passage-box h3 { margin: 0 0 16px 0; color: #0f172a; font-size: 1.35rem; font-weight: 800; }
        .passage-box p { line-height: 22px; color: #334155; font-size: 15px; text-align: justify; }
        .questions-container { display: flex; flex-direction: column; gap: 45px; }
        .single-question-wrapper { border-top: 1px dashed #e2e8f0; padding-top: 35px; }
        .single-question-wrapper:first-child { border-top: none; padding-top: 0; }
        .question-header { margin-bottom: 20px; }
        .question-number { background: #f1f5f9; color: #475569; padding: 6px 14px; border-radius: 100px; font-size: 0.85rem; font-weight: 700; }
        .question-text { color: #0f172a; line-height: 1.7; font-size: 1.45rem; font-weight: 600; margin-bottom: 32px; text-align: left; }
        .question-image { max-width: 100%; max-height: 350px; border-radius: 20px; }
        .options-grid { display: flex; flex-direction: column; gap: 14px; }
        .option-item { display: flex; align-items: center; padding: 20px 24px; background: #fff; border: 2px solid #eef2f6; border-radius: 20px; cursor: pointer; transition: all 0.25s; gap: 12px; }
        .option-item:hover { border-color: #bfdbfe; background: #fafcff; transform: translateY(-2px); }
        .option-item.selected { border-color: #3b82f6; background: #eff6ff; }
        .option-item.correct-answer-view { border-color: #10b981; background: #f0fdf4; }
        .option-item.wrong-answer-view { border-color: #ef4444; background: #fef2f2; }
        .option-label { width: 40px; height: 40px; background: #f1f5f9; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 1.15rem; color: #64748b; }
        .selected .option-label { background: #3b82f6; color: #fff; }
        .correct-answer-view .option-label { background: #10b981; color: #fff; }
        .wrong-answer-view .option-label { background: #ef4444; color: #fff; }
        .option-value { flex: 1; font-size: 1.1rem; font-weight: 600; color: #334155; text-align: left; }
        .check-circle { width: 26px; height: 26px; border: 2.5px solid #cbd5e1; border-radius: 50%; margin-left: auto; }
        .selected .check-circle { border-color: #3b82f6; background: #3b82f6; position: relative; }
        .selected .check-circle::after { content: '✓'; color: #fff; position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); font-weight: bold; }
        .quiz-nav-controls { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 40px; padding-top: 25px; border-top: 1px solid #eef2f6; }
        .nav-btn { padding: 12px 20px; border-radius: 16px; border: 1.5px solid #e2e8f0; background: #fff; font-family: 'Cairo'; font-weight: 700; cursor: pointer; color: #475569; }
        .nav-btn:hover:not(:disabled) { background: #f8fafc; color: #0f172a; }
        .nav-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .q-dots-scroll-container { display: flex; gap: 8px; flex: 1; overflow-x: auto; padding: 10px 40px; -ms-overflow-style: none; scrollbar-width: none; }
        .q-dots-scroll-container::-webkit-scrollbar { display: none; }
        .dot { background: #fff; border: 2px solid #e2e8f0; border-radius: 30%; min-width: 44px; height: 44px; display: flex; align-items: center; justify-content: center; font-weight: 700; cursor: pointer; color: #64748b; transition: all 0.3s; }
        .dot.active { border-color: #3b82f6; color: #fff; background: #3b82f6; transform: scale(1.15); }
        .dot.completed:not(.active) { background: #ecfdf5; color: #10b981; border-color: #a7f3d0; }
        .empty-state-card { background: #fff; padding: 50px; border-radius: 28px; text-align: center; max-width: 500px; box-shadow: 0 12px 40px rgba(0,0,0,0.06); }
        .empty-state-title { font-size: 26px; font-weight: 800; color: #1e293b; margin-bottom: 12px; }
        .empty-state-description { font-size: 16px; color: #64748b; margin-bottom: 32px; line-height: 1.6; }
        .back-to-dashboard-btn { background: #3b82f6; color: #fff; border: none; padding: 14px 32px; border-radius: 14px; font-size: 16px; font-weight: 700; cursor: pointer; }
        @media (max-width: 768px) {
          .quiz-header { padding: 12px 20px; }
          .question-card { padding: 24px 20px; border-radius: 24px; }
          .question-text { font-size: 1.2rem; }
          .quiz-logo { height: 35px; }
          .nav-btn { padding: 10px 14px; font-size: 0.9rem; }
          .q-dots-scroll-container { gap: 8px; padding: 10px 20px; }
          .dot { min-width: 38px; height: 38px; font-size: 0.9rem; }
          .option-item { padding: 14px; }
          .option-label { width: 34px; height: 34px; }
          .option-value { font-size: 0.95rem; }
        }
      `}</style>
    </div>
  );
}
