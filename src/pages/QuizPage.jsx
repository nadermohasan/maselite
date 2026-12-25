import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { toast } from "react-hot-toast";
import ConfirmDialog from "./ConfirmDialog";
import { PrivacyScreen } from "../utils/privacyScreen";
import { enableCopyProtection } from "../utils/copyProtection";

const triggerHaptic = async (style = "Light") => {
  try {
    const cap = window?.Capacitor;
    if (!cap?.isNativePlatform?.()) return;
    const haptics = cap?.Plugins?.Haptics;
    if (haptics?.impact) {
      await haptics.impact({ style });
    }
  } catch {}
};

const LoadingScreen = () => (
  <div className="q-splash" role="status" aria-live="polite">
    <div className="q-splash-inner">
      <div className="q-orbit">
        <div className="q-orbit-ring" />
        <img src="https://i.imgur.com/U5iofms.png" alt="Logo" className="q-splash-logo" />
      </div>
      <div className="q-splash-copy">
        <h2>Preparing Exam</h2>
        <p>Syncing questions, timer &amp; local backup…</p>
      </div>
      <div className="q-meter">
        <div className="q-meter-bar" />
      </div>
    </div>
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Cairo:wght@500;600;700;800&display=swap');
      .q-splash {
        position: fixed; inset: 0; z-index: 9999;
        display: grid; place-items: center;
        padding: calc(20px + env(safe-area-inset-top)) 24px calc(20px + env(safe-area-inset-bottom));
        background: radial-gradient(circle at 50% 20%, #eef4ff 0%, #f4f6fa 65%);
        font-family: 'Plus Jakarta Sans', 'Cairo', system-ui, sans-serif;
      }
      .q-splash-inner { width: 100%; max-width: 320px; text-align: center; }
      .q-orbit { position: relative; width: 84px; height: 84px; margin: 0 auto 20px; display: grid; place-items: center; }
      .q-orbit-ring {
        position: absolute; inset: 0; border-radius: 28px;
        border: 2px solid transparent; border-top-color: #2563eb; border-right-color: #60a5fa;
        animation: qSpin 1s cubic-bezier(0.4, 0, 0.2, 1) infinite;
      }
      .q-splash-logo { width: 52px; height: 52px; object-fit: contain; border-radius: 14px; }
      .q-splash-copy h2 { margin: 0 0 6px; font-size: 1.15rem; font-weight: 800; color: #0f172a; letter-spacing: -0.02em; }
      .q-splash-copy p { margin: 0 0 18px; font-size: 0.85rem; color: #64748b; }
      .q-meter { height: 4px; width: 100%; background: #e2e8f0; border-radius: 999px; overflow: hidden; }
      .q-meter-bar { width: 42%; height: 100%; background: #2563eb; border-radius: 999px; animation: qSlide 1.25s ease-in-out infinite; }
      @keyframes qSpin { to { transform: rotate(360deg); } }
      @keyframes qSlide { 0% { transform: translateX(-110%); } 100% { transform: translateX(320%); } }
    `}</style>
  </div>
);

const formatDegree = (degree) => (!degree ? "" : degree === 1 ? "1 pt" : `${degree} pts`);

const IconClock = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />
  </svg>
);
const IconGrid = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" />
    <rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" />
  </svg>
);
const IconFlag = ({ filled }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><line x1="4" y1="22" x2="4" y2="15" />
  </svg>
);
const IconBook = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 6.5A2.5 2.5 0 0 1 4.5 4H12v16H4.5A2.5 2.5 0 0 1 2 17.5v-11z" />
    <path d="M22 6.5A2.5 2.5 0 0 0 19.5 4H12v16h7.5a2.5 2.5 0 0 0 2.5-2.5v-11z" />
  </svg>
);
const IconCheck = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);
const IconCross = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);
const IconChevron = ({ dir = "right" }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
    {dir === "left" ? <polyline points="15 18 9 12 15 6" /> : <polyline points="9 18 15 12 9 6" />}
  </svg>
);

export default function QuizPage() {
  const navigate = useNavigate();
  const [subjectName, setSubjectName] = useState("");
  const [blocks, setBlocks] = useState([]);
  const [currentBlockIndex, setCurrentBlockIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [flaggedBlocks, setFlaggedBlocks] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [timeLeft, setTimeLeft] = useState(null);
  const [totalDurationSec, setTotalDurationSec] = useState(3600);
  const [submitting, setSubmitting] = useState(false);
  const [offlineError, setOfflineError] = useState(false);
  const [studentId, setStudentId] = useState(null);
  const [activationId, setActivationId] = useState(null);
  const [testInfo, setTestInfo] = useState(null);
  const [isReviewMode, setIsReviewMode] = useState(false);

  // Native overlays
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [overviewFilter, setOverviewFilter] = useState("all"); // all | unanswered | flagged
  const [passageSheetOpen, setPassageSheetOpen] = useState(false);

  const [confirmState, setConfirmState] = useState({
    isOpen: false, title: "", message: "", confirmText: "", cancelText: "", resolve: null,
  });

  const hasAutoSubmitted = useRef(false);
  const timerRef = useRef(null);
  const blocksRef = useRef([]);
  const selectedAnswersRef = useRef({});
  const warnedFiveMin = useRef(false);
  const warnedOneMin = useRef(false);
  const stageRef = useRef(null);

  useEffect(() => {
    blocksRef.current = blocks;
    selectedAnswersRef.current = selectedAnswers;
  }, [blocks, selectedAnswers]);

 

  useEffect(() => {
    document.title = subjectName ? `${subjectName} — Exam` : "Preparing Exam…";
  }, [subjectName]);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") navigate("/login", { replace: true });
    });
    return () => subscription.unsubscribe();
  }, [navigate]);

  const getTimerKey = useCallback(() => (!studentId || !activationId ? null : `quiz_timer_${studentId}_${activationId}`), [studentId, activationId]);
  const getAnswersKey = useCallback(() => (!studentId || !activationId ? null : `quiz_answers_${studentId}_${activationId}`), [studentId, activationId]);
  const getFlagsKey = useCallback(() => (!studentId || !activationId ? null : `quiz_flags_${studentId}_${activationId}`), [studentId, activationId]);

  const showConfirm = useCallback((opts) => new Promise((resolve) => {
    setConfirmState({
      isOpen: true,
      title: opts.title || "Confirm",
      message: opts.message,
      confirmText: opts.confirmText || "Confirm",
      cancelText: opts.cancelText || "Cancel",
      resolve,
    });
  }), []);

  const handleConfirm = () => { confirmState.resolve?.(true); setConfirmState((p) => ({ ...p, isOpen: false })); };
  const handleCancel = () => { confirmState.resolve?.(false); setConfirmState((p) => ({ ...p, isOpen: false })); };

  // ============ Submit ============
  const performSubmit = useCallback(async (isAuto = false) => {
    if (hasAutoSubmitted.current || submitting) return false;
    if (!navigator.onLine) {
      toast.error("No internet connection. Your answers are safely saved.");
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
        const { data: profile } = await supabase.from("profiles").select("name").eq("id", user.id).maybeSingle();
        if (profile?.name) studentName = profile.name;
      } catch {}

      const currentBlocks = blocksRef.current;
      const currentAnswers = selectedAnswersRef.current;

      const allQuestions = [];
      currentBlocks.forEach((b) => {
        if (b.type === "passage") allQuestions.push(...b.questions);
        else allQuestions.push(b.question);
      });

      const answerRecords = allQuestions.map((q) => {
        const selected = currentAnswers[q.id];
        const isCorrect = selected !== undefined && parseInt(selected, 10) === parseInt(q.correct_option, 10);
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

      const { error: ansErr } = await supabase
        .from("student_answers")
        .upsert(answerRecords, { onConflict: "activation_id,test_question_id" });
      if (ansErr) throw ansErr;

      const { error: actErr } = await supabase
        .from("test_activations")
        .update({ status: "completed", score: totalScore, completed_at: new Date().toISOString() })
        .eq("id", activationId);
      if (actErr) throw actErr;

      const tKey = getTimerKey(); if (tKey) localStorage.removeItem(tKey);
      const aKey = getAnswersKey(); if (aKey) localStorage.removeItem(aKey);
      const fKey = getFlagsKey(); if (fKey) localStorage.removeItem(fKey);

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
          autoSubmitted: isAuto,
        },
        replace: true,
      });
      return true;
    } catch (err) {
      console.error("Submit error:", err);
      hasAutoSubmitted.current = false;
      setSubmitting(false);
      setOfflineError(true);
      toast.error("Submission failed: " + err.message);
      return false;
    }
  }, [navigate, submitting, activationId, testInfo, subjectName, getTimerKey, getAnswersKey, getFlagsKey]);

  const handleAutoSubmit = useCallback(() => {
    if (hasAutoSubmitted.current || submitting) return;
    performSubmit(true);
  }, [performSubmit, submitting]);

  // ============ Timer + Smart Alerts ============
  useEffect(() => {
    if (!loading && blocks.length > 0 && timeLeft !== null && !hasAutoSubmitted.current && !isReviewMode) {
      if (timeLeft <= 300 && timeLeft > 60 && !warnedFiveMin.current) {
        warnedFiveMin.current = true;
        toast("5 minutes remaining", { icon: "⏳" });
      }
      if (timeLeft <= 60 && timeLeft > 0 && !warnedOneMin.current) {
        warnedOneMin.current = true;
        toast.error("Less than 1 minute remaining!");
      }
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
        setOfflineError(false);
        toast.success("Connection restored. Submitting…");
        performSubmit(true);
      }
    };
    const onOffline = () => setOfflineError(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [offlineError, performSubmit]);

  // Capacitor hardware back button guard
  useEffect(() => {
    let listener;
    const attach = async () => {
      const cap = window?.Capacitor;
      const appPlugin = cap?.Plugins?.App;
      if (!cap?.isNativePlatform?.() || !appPlugin?.addListener) return;
      listener = await appPlugin.addListener("backButton", async () => {
        if (overviewOpen) { setOverviewOpen(false); return; }
        if (passageSheetOpen) { setPassageSheetOpen(false); return; }
        if (isReviewMode) { navigate("/dashboard"); return; }
        const ok = await showConfirm({
          title: "Leave Exam?",
          message: "Your answers and timer are saved locally. Do you want to return to dashboard?",
          confirmText: "Leave",
          cancelText: "Stay",
        });
        if (ok) navigate("/dashboard");
      });
    };
    attach();
    return () => { listener?.remove?.(); };
  }, [overviewOpen, passageSheetOpen, isReviewMode, navigate, showConfirm]);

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

  useEffect(() => {
    if (!loading && studentId && activationId) {
      const key = getFlagsKey();
      if (key) localStorage.setItem(key, JSON.stringify(flaggedBlocks));
    }
  }, [flaggedBlocks, loading, studentId, activationId, getFlagsKey]);

  // ============ Fetch Quiz ============
  const fetchQuizData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) return navigate("/login", { replace: true });
      setStudentId(user.id);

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

      const passageIds = [...new Set(tqData.map((x) => x.questions.passage_id).filter(Boolean))];
      let passages = [];
      if (passageIds.length > 0) {
        const { data: pData } = await supabase.from("passages").select("*").in("id", passageIds);
        passages = pData || [];
      }
      const passageMap = {};
      passages.forEach((p) => { passageMap[p.id] = p; });

      const { data: subjectInfo } = await supabase
        .from("subjects").select("name, duration_minutes").eq("id", activation.tests.subject_id).single();
      setSubjectName(subjectInfo?.name || "اختبار");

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
        const q = { ...tq.questions, degree: tq.degree, test_question_id: tq.id };
        if (q.passage_id) {
          if (q.passage_id === currentPassageId) currentPassageQuestions.push(q);
          else { flushPassage(); currentPassageId = q.passage_id; currentPassageQuestions = [q]; }
        } else {
          flushPassage();
          finalBlocks.push({ type: "single", question: q });
        }
      }
      flushPassage();

      setBlocks(finalBlocks);
      setCurrentBlockIndex(0);

      const savedFlags = localStorage.getItem(`quiz_flags_${user.id}_${activation.id}`);
      if (savedFlags) { try { setFlaggedBlocks(JSON.parse(savedFlags)); } catch {} }

      if (isCompleted) {
        setIsReviewMode(true);
        const { data: answers } = await supabase
          .from("student_answers")
          .select(`test_question_id, selected_option, test_questions!inner(question_id)`)
          .eq("activation_id", activation.id);
        const map = {};
        (answers || []).forEach((a) => {
          if (a.test_questions?.question_id) map[a.test_questions.question_id] = a.selected_option;
        });
        setSelectedAnswers(map);
        setTimeLeft(null);
      } else {
        setIsReviewMode(false);
        const saved = localStorage.getItem(`quiz_answers_${user.id}_${activation.id}`);
        if (saved) { try { setSelectedAnswers(JSON.parse(saved)); } catch {} }

        const durationMinutes = subjectInfo?.duration_minutes || 60;
        const defaultTime = durationMinutes * 60;
        setTotalDurationSec(defaultTime);

        let initialTime = defaultTime;
        const savedTimer = localStorage.getItem(`quiz_timer_${user.id}_${activation.id}`);
        if (savedTimer) {
          try {
            const { timeLeft: savedTL, timestamp } = JSON.parse(savedTimer);
            const elapsed = Math.floor((Date.now() - timestamp) / 1000);
            const rem = Math.max(0, savedTL - elapsed);
            if (rem < defaultTime) initialTime = rem;
          } catch {}
        }
        setTimeLeft(initialTime);

        if (!activation.started_at) {
          await supabase.from("test_activations").update({ started_at: new Date().toISOString() }).eq("id", activation.id);
        }
      }

      hasAutoSubmitted.current = false;
    } catch (err) {
      console.error(err);
      setError("error");
    } finally {
      setTimeout(() => setLoading(false), 300);
    }
  }, [navigate]);

  useEffect(() => {
    fetchQuizData();
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [fetchQuizData]);

  const goToBlock = useCallback((idx) => {
    setCurrentBlockIndex(idx);
    setPassageSheetOpen(false);
    triggerHaptic("Light");
    stageRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const allQuestionIds = useMemo(() => {
    const ids = [];
    blocks.forEach((b) => {
      if (b.type === "passage") b.questions.forEach((q) => ids.push(q.id));
      else if (b.question) ids.push(b.question.id);
    });
    return ids;
  }, [blocks]);

  const answeredCount = useMemo(
    () => allQuestionIds.filter((id) => selectedAnswers[id] !== undefined && selectedAnswers[id] !== null).length,
    [allQuestionIds, selectedAnswers]
  );

  const flaggedCount = useMemo(() => Object.values(flaggedBlocks).filter(Boolean).length, [flaggedBlocks]);

  const handleSubmitQuiz = async () => {
    if (hasAutoSubmitted.current || submitting) return;
    const unanswered = Math.max(0, allQuestionIds.length - answeredCount);
    const msg = unanswered > 0
      ? `You have ${unanswered} unanswered question(s).\n\nSubmit exam anyway?`
      : "Are you sure you want to submit your exam?";
    const confirmed = await showConfirm({
      title: "Submit Exam",
      message: msg,
      confirmText: "Submit",
      cancelText: "Review",
    });
    if (!confirmed) return;
    performSubmit(false);
  };

  const handleAnswerSelect = (qId, idx) => {
    if (isReviewMode) return;
    setSelectedAnswers((p) => ({ ...p, [qId]: idx }));
    triggerHaptic("Medium");
  };

  const toggleFlag = () => {
    setFlaggedBlocks((p) => ({ ...p, [currentBlockIndex]: !p[currentBlockIndex] }));
    triggerHaptic("Light");
  };

  const formatTime = (s) => (s === null ? "--:--" : `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`);

  if (loading) return <LoadingScreen />;

  if (error) {
    return (
      <div className="q-app" style={{ direction: "ltr" }}>
        <main className="q-empty-screen">
          <div className="q-empty-card">
            <div className="q-empty-badge">EXAM STATUS</div>
            <h2>{error === "no_questions" ? "No Questions Found" : "No Active Exam"}</h2>
            <p>
              {error === "no_questions"
                ? "This test currently has no questions attached. Contact your instructor."
                : "There is no active test session for your account right now."}
            </p>
            <button type="button" onClick={() => navigate("/dashboard")} className="q-btn-primary">
              Return to Dashboard
            </button>
          </div>
        </main>
      </div>
    );
  }

  const currentBlock = blocks[currentBlockIndex];
  if (!currentBlock) return null;

  const totalBlocks = blocks.length;
  const progress = allQuestionIds.length > 0 ? (answeredCount / allQuestionIds.length) * 100 : 0;
  const timerRatio = totalDurationSec > 0 && timeLeft !== null ? Math.max(0, Math.min(1, timeLeft / totalDurationSec)) : 0;
  const optionLabels = ["A", "B", "C", "D"];
  const isFlagged = Boolean(flaggedBlocks[currentBlockIndex]);

  const currentQuestion = currentBlock.type === "passage" ? currentBlock.questions[0] : currentBlock.question;
  const currentDegree = currentBlock.type === "passage"
    ? currentBlock.questions.reduce((s, q) => s + (q.degree || 1), 0)
    : currentQuestion?.degree || 1;
  const currentClassification = currentBlock.type === "passage" ? "Reading" : currentBlock.question?.classification || "";

  const timerTone = isReviewMode ? "neutral" : timeLeft < 60 ? "critical" : timeLeft < 300 ? "warning" : "normal";

  const filteredOverviewIndices = blocks
    .map((block, idx) => {
      const done = block.type === "passage"
        ? block.questions.every((q) => selectedAnswers[q.id] !== undefined)
        : selectedAnswers[block.question.id] !== undefined;
      const flagged = Boolean(flaggedBlocks[idx]);
      return { idx, block, done, flagged };
    })
    .filter((item) => {
      if (overviewFilter === "unanswered") return !item.done;
      if (overviewFilter === "flagged") return item.flagged;
      return true;
    });

  return (
    <div className={`q-app ${currentBlock.type === "passage" ? "has-passage" : ""}`} style={{ direction: "ltr" }}>
      {/* Top Native Header */}
      <header className="q-header">
        <div className={`q-timer tone-${timerTone}`}>
          <span className="q-timer-ring" style={{ "--p": timerRatio }}>
            <IconClock />
          </span>
          <span>{isReviewMode ? "REVIEW" : formatTime(timeLeft)}</span>
        </div>

        <button type="button" className="q-overview-trigger" onClick={() => setOverviewOpen(true)}>
          <IconGrid />
          <span>{answeredCount}/{allQuestionIds.length}</span>
          <span className="q-caret">▾</span>
        </button>

        {!isReviewMode ? (
          <button
            type="button"
            onClick={handleSubmitQuiz}
            disabled={submitting || (timeLeft === 0 && hasAutoSubmitted.current)}
            className="q-submit-btn"
          >
            {submitting ? "Submitting…" : "Submit"}
          </button>
        ) : (
          <button type="button" onClick={() => navigate("/dashboard")} className="q-home-btn">
            Done
          </button>
        )}
      </header>

      <div className="q-progress-rail">
        <div className="q-progress-fill" style={{ width: `${progress}%` }} />
      </div>

      {offlineError && (
        <div className="q-offline-bar" role="alert">
          <span>Offline — answers are backed up locally</span>
          <button type="button" onClick={() => performSubmit(timeLeft === 0)}>Retry Sync</button>
        </div>
      )}

      {/* Workspace (Single Column on Mobile, Split View for Passages on Desktop) */}
      <div className="q-workspace" ref={stageRef}>
        {currentBlock.type === "passage" && currentBlock.passage && (
          <aside className="q-passage-pane">
            <div className="q-passage-head">
              <div>
                <span className="q-eyebrow">READING PASSAGE</span>
                <h3>{currentBlock.passage.title}</h3>
              </div>
              <span className="q-count-pill">{currentBlock.questions.length} Qs</span>
            </div>
            <div className="q-passage-scroll">
              <p>{currentBlock.passage.passage_text}</p>
            </div>
          </aside>
        )}

        <main className="q-stage">
          <div className="q-meta-bar">
            <div className="q-meta-group">
              <span className="q-block-tag">
                {currentBlock.type === "passage" ? `Passage ${currentBlockIndex + 1}` : `Question ${currentBlockIndex + 1}`}
                <small>of {totalBlocks}</small>
              </span>
              {currentClassification && (
                <span className={`q-cls-pill cls-${currentClassification.toLowerCase()}`}>
                  {currentClassification}
                </span>
              )}
              <span className="q-pts-pill">{formatDegree(currentDegree)}</span>
            </div>

            <div className="q-meta-actions">
              {currentBlock.type === "passage" && (
                <button type="button" className="q-reader-btn" onClick={() => setPassageSheetOpen(true)}>
                  <IconBook />
                  <span>Passage</span>
                </button>
              )}
              <button
                type="button"
                className={`q-flag-btn ${isFlagged ? "active" : ""}`}
                onClick={toggleFlag}
                aria-pressed={isFlagged}
                title="Flag for review"
              >
                <IconFlag filled={isFlagged} />
              </button>
            </div>
          </div>

          <div key={currentBlockIndex} className="q-card-anim">
            {(currentBlock.type === "passage" ? currentBlock.questions : [currentBlock.question]).map((q, qIdx) => (
              <section key={q.id} className="q-item">
                {currentBlock.type === "passage" && (
                  <div className="q-sub-label">
                    <span>Question {qIdx + 1}</span>
                    <span>{formatDegree(q.degree)}</span>
                  </div>
                )}

                {q.image_url ? (
                  <div className="q-img-card">
                    <img src={q.image_url} alt="Question" />
                  </div>
                ) : (
                  <h1 className="q-title">{q.question_text}</h1>
                )}

                <div className="q-options" role="radiogroup">
                  {q.options?.map((opt, idx) => {
                    const letter = ["a", "b", "c", "d"][idx];
                    const optImg = q[`image_option_${letter}`];
                    const isSelected = selectedAnswers[q.id] === idx;
                    const isCorrect = parseInt(q.correct_option, 10) === idx;

                    let state = "";
                    if (isReviewMode) {
                      if (isCorrect) state = "correct";
                      else if (isSelected) state = "wrong";
                    } else if (isSelected) {
                      state = "selected";
                    }

                    return (
                      <button
                        type="button"
                        key={idx}
                        onClick={() => handleAnswerSelect(q.id, idx)}
                        className={`q-option ${state}`}
                        aria-pressed={isSelected}
                      >
                        <span className="q-opt-key">{optionLabels[idx]}</span>
                        {optImg ? (
                          <div className="q-opt-img">
                            <img src={optImg} alt={`Option ${optionLabels[idx]}`} />
                          </div>
                        ) : (
                          <span className="q-opt-text">{opt}</span>
                        )}
                        <span className="q-opt-check" aria-hidden="true">
                          {state === "correct" && <IconCheck />}
                          {state === "wrong" && <IconCross />}
                          {state === "selected" && <IconCheck />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </main>
      </div>

      {/* Bottom Dock */}
      <footer className="q-dock">
        <button
          type="button"
          className="q-dock-btn"
          disabled={currentBlockIndex === 0}
          onClick={() => goToBlock(currentBlockIndex - 1)}
        >
          <IconChevron dir="left" />
          <span>Previous</span>
        </button>

        <div className="q-dock-center">
          <span className="q-dock-index">{currentBlockIndex + 1} / {totalBlocks}</span>
          <span className="q-dock-sub">{answeredCount} answered</span>
        </div>

        {currentBlockIndex < totalBlocks - 1 ? (
          <button
            type="button"
            className="q-dock-btn primary"
            onClick={() => goToBlock(currentBlockIndex + 1)}
          >
            <span>Next</span>
            <IconChevron dir="right" />
          </button>
        ) : !isReviewMode ? (
          <button type="button" className="q-dock-btn submit" onClick={handleSubmitQuiz} disabled={submitting}>
            <span>Finish</span>
          </button>
        ) : (
          <button type="button" className="q-dock-btn primary" onClick={() => navigate("/dashboard")}>
            <span>Dashboard</span>
          </button>
        )}
      </footer>

      {/* Mobile Passage Sheet */}
      {passageSheetOpen && currentBlock.type === "passage" && (
        <div className="q-sheet-backdrop" onClick={() => setPassageSheetOpen(false)}>
          <div className="q-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="q-sheet-handle" />
            <div className="q-sheet-header">
              <div>
                <span className="q-eyebrow">READING PASSAGE</span>
                <h3>{currentBlock.passage.title}</h3>
              </div>
              <button type="button" className="q-sheet-close" onClick={() => setPassageSheetOpen(false)}>
                <IconCross />
              </button>
            </div>
            <div className="q-sheet-body">
              <p>{currentBlock.passage.passage_text}</p>
            </div>
          </div>
        </div>
      )}

      {/* Question Matrix Bottom Sheet */}
      {overviewOpen && (
        <div className="q-sheet-backdrop" onClick={() => setOverviewOpen(false)}>
          <div className="q-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="q-sheet-handle" />
            <div className="q-sheet-header">
              <div>
                <span className="q-eyebrow">QUESTION MAP</span>
                <h3>{answeredCount} of {allQuestionIds.length} Answered</h3>
              </div>
              <button type="button" className="q-sheet-close" onClick={() => setOverviewOpen(false)}>
                <IconCross />
              </button>
            </div>

            <div className="q-filter-tabs">
              <button type="button" className={overviewFilter === "all" ? "active" : ""} onClick={() => setOverviewFilter("all")}>
                All ({totalBlocks})
              </button>
              <button type="button" className={overviewFilter === "unanswered" ? "active" : ""} onClick={() => setOverviewFilter("unanswered")}>
                Unanswered
              </button>
              <button type="button" className={overviewFilter === "flagged" ? "active" : ""} onClick={() => setOverviewFilter("flagged")}>
                Flagged ({flaggedCount})
              </button>
            </div>

            <div className="q-matrix-grid">
              {filteredOverviewIndices.map(({ idx, block, done, flagged }) => (
                <button
                  type="button"
                  key={idx}
                  className={`q-matrix-cell ${idx === currentBlockIndex ? "current" : ""} ${done ? "done" : ""} ${flagged ? "flagged" : ""}`}
                  onClick={() => { goToBlock(idx); setOverviewOpen(false); }}
                >
                  <span className="num">{idx + 1}</span>
                  <span className="kind">{block.type === "passage" ? "Passage" : "Q"}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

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
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Cairo:wght@500;600;700;800&display=swap');
        *, *::before, *::after { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
        html, body { margin: 0; overscroll-behavior-y: none; background: #f4f6fa; }

        .q-app {
          --bg: #f4f6fa;
          --surface: #ffffff;
          --ink: #0f172a;
          --muted: #64748b;
          --line: rgba(15, 23, 42, 0.08);
          --accent: #2563eb;
          --accent-soft: #eff6ff;
          --ok: #16a34a;
          --ok-soft: #f0fdf4;
          --bad: #dc2626;
          --bad-soft: #fef2f2;
          --warn: #d97706;
          --warn-soft: #fffbeb;

          min-height: 100dvh;
          display: flex;
          flex-direction: column;
          background: var(--bg);
          color: var(--ink);
          font-family: 'Plus Jakarta Sans', 'Cairo', system-ui, sans-serif;
        }

        /* Header */
        .q-header {
          position: sticky; top: 0; z-index: 30;
          display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 8px;
          padding: calc(10px + env(safe-area-inset-top)) 14px 10px;
          background: rgba(255, 255, 255, 0.88);
          backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
          border-bottom: 1px solid var(--line);
        }
        .q-timer {
          justify-self: start;
          display: inline-flex; align-items: center; gap: 7px;
          padding: 6px 11px; border-radius: 999px;
          font-size: 0.86rem; font-weight: 800; font-variant-numeric: tabular-nums;
          border: 1px solid var(--line); background: var(--surface);
        }
        .q-timer.tone-warning { color: var(--warn); background: var(--warn-soft); border-color: #fde68a; }
        .q-timer.tone-critical { color: var(--bad); background: var(--bad-soft); border-color: #fecaca; animation: qPulse 0.85s infinite; }
        .q-timer-ring { display: grid; place-items: center; color: currentColor; }
        @keyframes qPulse { 50% { opacity: 0.6; } }

        .q-overview-trigger {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 7px 13px; border-radius: 999px;
          border: 1px solid var(--line); background: var(--surface);
          color: var(--ink); font-family: inherit; font-weight: 800; font-size: 0.84rem;
          font-variant-numeric: tabular-nums; cursor: pointer; touch-action: manipulation;
        }
        .q-overview-trigger:active { transform: scale(0.96); }
        .q-caret { color: var(--muted); font-size: 0.75rem; }

        .q-submit-btn, .q-home-btn {
          justify-self: end;
          border: none; border-radius: 12px; padding: 8px 14px;
          font-family: inherit; font-weight: 800; font-size: 0.84rem; color: #fff;
          cursor: pointer; touch-action: manipulation;
        }
        .q-submit-btn { background: var(--bad); }
        .q-home-btn { background: var(--accent); }
        .q-submit-btn:disabled { opacity: 0.5; }

        .q-progress-rail {
          position: sticky; top: calc(54px + env(safe-area-inset-top)); z-index: 29;
          height: 3px; background: #e2e8f0;
        }
        .q-progress-fill { height: 100%; background: var(--accent); transition: width 0.35s ease; }

        .q-offline-bar {
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
          padding: 9px 14px; background: var(--bad-soft); color: #991b1b;
          border-bottom: 1px solid #fecaca; font-size: 0.82rem; font-weight: 700;
        }
        .q-offline-bar button {
          border: none; border-radius: 8px; padding: 5px 10px;
          background: var(--bad); color: #fff; font-family: inherit; font-weight: 700; cursor: pointer;
        }

        /* Workspace */
        .q-workspace {
          flex: 1; width: 100%; max-width: 1180px; margin: 0 auto;
          padding: 16px 14px calc(92px + env(safe-area-inset-bottom));
          display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px;
        }
        @media (min-width: 980px) {
          .q-app.has-passage .q-workspace { grid-template-columns: minmax(340px, 0.92fr) minmax(0, 1.08fr); align-items: start; }
          .q-app.has-passage .q-reader-btn { display: none; }
        }

        .q-passage-pane { display: none; }
        @media (min-width: 980px) {
          .q-passage-pane {
            display: flex; flex-direction: column;
            position: sticky; top: calc(74px + env(safe-area-inset-top));
            max-height: calc(100dvh - 165px);
            background: var(--surface); border: 1px solid var(--line); border-radius: 22px;
            overflow: hidden; box-shadow: 0 12px 30px -22px rgba(15, 23, 42, 0.25);
          }
          .q-passage-head {
            display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;
            padding: 18px 20px 14px; border-bottom: 1px solid var(--line);
          }
          .q-passage-head h3 { margin: 4px 0 0; font-size: 1.08rem; font-weight: 800; }
          .q-passage-scroll { padding: 18px 20px 24px; overflow-y: auto; }
          .q-passage-scroll p { margin: 0; font-size: 1rem; line-height: 1.9; color: #334155; }
        }

        .q-eyebrow { font-size: 0.68rem; font-weight: 800; letter-spacing: 0.08em; color: var(--accent); text-transform: uppercase; }
        .q-count-pill { background: #f1f5f9; color: #334155; font-size: 0.75rem; font-weight: 800; padding: 4px 9px; border-radius: 999px; flex-shrink: 0; }

        .q-stage {
          background: var(--surface); border: 1px solid var(--line); border-radius: 22px;
          padding: 18px 16px; box-shadow: 0 12px 30px -22px rgba(15, 23, 42, 0.22);
        }
        @media (min-width: 768px) { .q-stage { padding: 28px 30px; border-radius: 26px; } }

        .q-meta-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; margin-bottom: 18px; }
        .q-meta-group, .q-meta-actions { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
        .q-block-tag { font-size: 0.84rem; font-weight: 800; color: var(--ink); }
        .q-block-tag small { color: var(--muted); font-weight: 600; margin-left: 5px; }
        .q-pts-pill { font-size: 0.74rem; font-weight: 700; color: var(--muted); background: #f1f5f9; padding: 4px 9px; border-radius: 999px; }
        .q-cls-pill { font-size: 0.73rem; font-weight: 800; padding: 4px 10px; border-radius: 999px; }
        .cls-reading { background: #e0e7ff; color: #3730a3; }
        .cls-grammar { background: #fce7f3; color: #9d174d; }
        .cls-vocabulary { background: #d1fae5; color: #065f46; }

        .q-reader-btn, .q-flag-btn {
          display: inline-flex; align-items: center; gap: 6px;
          height: 34px; padding: 0 11px; border-radius: 10px;
          border: 1px solid var(--line); background: var(--surface); color: #334155;
          font-family: inherit; font-size: 0.8rem; font-weight: 700; cursor: pointer;
        }
        .q-flag-btn { width: 34px; padding: 0; justify-content: center; }
        .q-flag-btn.active { background: var(--warn-soft); border-color: #fcd34d; color: var(--warn); }

        .q-card-anim { animation: qEnter 0.24s cubic-bezier(0.22, 1, 0.36, 1); }
        @keyframes qEnter { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }

        .q-item + .q-item { margin-top: 28px; padding-top: 24px; border-top: 1px dashed #cbd5e1; }
        .q-sub-label { display: flex; justify-content: space-between; font-size: 0.78rem; font-weight: 800; color: var(--muted); margin-bottom: 10px; }

        .q-title { margin: 0 0 20px; font-size: 1.16rem; line-height: 1.6; font-weight: 700; letter-spacing: -0.015em; }
        @media (min-width: 768px) { .q-title { font-size: 1.34rem; } }

        .q-img-card { margin-bottom: 18px; background: #f8fafc; border: 1px solid var(--line); border-radius: 18px; padding: 12px; text-align: center; }
        .q-img-card img { max-width: 100%; max-height: 290px; border-radius: 12px; object-fit: contain; }

        .q-options { display: flex; flex-direction: column; gap: 10px; }
        .q-option {
          position: relative; overflow: hidden;
          width: 100%; display: flex; align-items: center; gap: 13px;
          padding: 14px 15px; border-radius: 16px;
          background: var(--surface); border: 1.5px solid #e2e8f0;
          text-align: left; font-family: inherit; cursor: pointer; touch-action: manipulation;
          transition: border-color 0.14s ease, background-color 0.14s ease, transform 0.1s ease;
        }
        .q-option:active { transform: scale(0.988); }
        .q-option.selected { border-color: var(--accent); background: var(--accent-soft); box-shadow: inset 4px 0 0 var(--accent); }
        .q-option.correct { border-color: var(--ok); background: var(--ok-soft); box-shadow: inset 4px 0 0 var(--ok); }
        .q-option.wrong { border-color: var(--bad); background: var(--bad-soft); box-shadow: inset 4px 0 0 var(--bad); }

        .q-opt-key {
          width: 32px; height: 32px; border-radius: 9px; flex-shrink: 0;
          display: grid; place-items: center;
          background: #f1f5f9; color: #475569; font-weight: 800; font-size: 0.9rem;
        }
        .selected .q-opt-key { background: var(--accent); color: #fff; }
        .correct .q-opt-key { background: var(--ok); color: #fff; }
        .wrong .q-opt-key { background: var(--bad); color: #fff; }

        .q-opt-text { flex: 1; font-size: 0.98rem; font-weight: 600; color: #1e293b; line-height: 1.45; }
        .q-opt-img { flex: 1; }
        .q-opt-img img { max-height: 118px; max-width: 100%; border-radius: 10px; object-fit: contain; }

        .q-opt-check {
          width: 24px; height: 24px; border-radius: 999px; flex-shrink: 0;
          border: 1.8px solid #cbd5e1; display: grid; place-items: center; color: #fff;
        }
        .selected .q-opt-check { border-color: var(--accent); background: var(--accent); }
        .correct .q-opt-check { border-color: var(--ok); background: var(--ok); }
        .wrong .q-opt-check { border-color: var(--bad); background: var(--bad); }

        /* Dock */
        .q-dock {
          position: fixed; left: 0; right: 0; bottom: 0; z-index: 30;
          display: flex; align-items: center; justify-content: space-between; gap: 10px;
          padding: 10px 14px calc(10px + env(safe-area-inset-bottom));
          background: rgba(255, 255, 255, 0.92);
          backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
          border-top: 1px solid var(--line);
        }
        .q-dock-center { text-align: center; line-height: 1.2; font-variant-numeric: tabular-nums; }
        .q-dock-index { display: block; font-size: 0.88rem; font-weight: 800; }
        .q-dock-sub { font-size: 0.72rem; color: var(--muted); font-weight: 600; }

        .q-dock-btn {
          display: inline-flex; align-items: center; gap: 6px;
          height: 44px; padding: 0 16px; border-radius: 14px;
          border: 1px solid #cbd5e1; background: var(--surface); color: var(--ink);
          font-family: inherit; font-weight: 800; font-size: 0.88rem; cursor: pointer; touch-action: manipulation;
        }
        .q-dock-btn.primary { background: var(--ink); border-color: var(--ink); color: #fff; }
        .q-dock-btn.submit { background: var(--accent); border-color: var(--accent); color: #fff; }
        .q-dock-btn:disabled { opacity: 0.35; cursor: not-allowed; }
        .q-dock-btn:active:not(:disabled) { transform: scale(0.97); }

        /* Bottom Sheets */
        .q-sheet-backdrop {
          position: fixed; inset: 0; z-index: 60;
          background: rgba(15, 23, 42, 0.45); backdrop-filter: blur(4px);
          display: flex; align-items: flex-end; justify-content: center;
        }
        .q-sheet {
          width: 100%; max-width: 720px; max-height: 82dvh;
          background: var(--surface); border-radius: 26px 26px 0 0;
          padding: 10px 18px calc(22px + env(safe-area-inset-bottom));
          display: flex; flex-direction: column;
          animation: qSheetUp 0.24s cubic-bezier(0.22, 1, 0.36, 1);
        }
        @keyframes qSheetUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
        .q-sheet-handle { width: 40px; height: 4px; border-radius: 999px; background: #cbd5e1; margin: 0 auto 12px; }
        .q-sheet-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding-bottom: 12px; border-bottom: 1px solid var(--line); }
        .q-sheet-header h3 { margin: 2px 0 0; font-size: 1.05rem; font-weight: 800; }
        .q-sheet-close { width: 34px; height: 34px; border-radius: 10px; border: 1px solid var(--line); background: #f8fafc; display: grid; place-items: center; cursor: pointer; }
        .q-sheet-body { padding: 16px 0; overflow-y: auto; }
        .q-sheet-body p { margin: 0; font-size: 1rem; line-height: 1.9; color: #334155; }

        .q-filter-tabs { display: flex; gap: 8px; padding: 12px 0; }
        .q-filter-tabs button {
          border: 1px solid var(--line); background: #f8fafc; color: #475569;
          padding: 6px 12px; border-radius: 999px; font-family: inherit; font-size: 0.8rem; font-weight: 700; cursor: pointer;
        }
        .q-filter-tabs button.active { background: var(--ink); border-color: var(--ink); color: #fff; }

        .q-matrix-grid {
          display: grid; grid-template-columns: repeat(auto-fill, minmax(64px, 1fr)); gap: 8px;
          overflow-y: auto; padding-bottom: 8px;
        }
        .q-matrix-cell {
          position: relative; height: 54px; border-radius: 14px;
          border: 1.5px solid #e2e8f0; background: #fff;
          display: flex; flex-direction: column; align-items: center; justify-content: center;
          font-family: inherit; cursor: pointer;
        }
        .q-matrix-cell .num { font-weight: 800; font-size: 0.95rem; color: var(--ink); }
        .q-matrix-cell .kind { font-size: 0.65rem; color: var(--muted); font-weight: 700; }
        .q-matrix-cell.done { background: var(--ok-soft); border-color: #86efac; }
        .q-matrix-cell.flagged::after {
          content: ""; position: absolute; top: 6px; right: 6px;
          width: 8px; height: 8px; border-radius: 999px; background: var(--warn);
        }
        .q-matrix-cell.current { border-color: var(--accent); background: var(--accent); }
        .q-matrix-cell.current .num, .q-matrix-cell.current .kind { color: #fff; }

        /* Empty */
        .q-empty-screen { flex: 1; display: grid; place-items: center; padding: 24px; }
        .q-empty-card { width: 100%; max-width: 400px; background: #fff; border: 1px solid var(--line); border-radius: 24px; padding: 32px 24px; text-align: center; }
        .q-empty-badge { display: inline-block; font-size: 0.72rem; font-weight: 800; letter-spacing: 0.08em; color: var(--accent); background: var(--accent-soft); padding: 4px 10px; border-radius: 999px; margin-bottom: 12px; }
        .q-empty-card h2 { margin: 0 0 8px; font-size: 1.3rem; font-weight: 800; }
        .q-empty-card p { margin: 0 0 22px; color: var(--muted); line-height: 1.6; }
        .q-btn-primary { width: 100%; height: 46px; border-radius: 14px; border: none; background: var(--accent); color: #fff; font-family: inherit; font-weight: 800; cursor: pointer; }
      `}</style>
    </div>
  );
}
