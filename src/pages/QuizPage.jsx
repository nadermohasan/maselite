import { useEffect, useLayoutEffect, useState, useRef, useCallback, useMemo } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { supabase } from "../supabaseClient";
import { toast } from "../utils/toast";
import ConfirmDialog from "./ConfirmDialog";
import LoadingScreen from "../components/LoadingScreen";
import { useBackButton } from "../hooks/useBackButton";
import { triggerHaptic } from "../utils/haptics";
import { PrivacyScreen } from "../utils/privacyScreen";

const formatDegree = (degree) => (!degree ? "" : degree === 1 ? "1 pt" : `${degree} pts`);

// Avoid redirecting to login because the persisted Supabase session needs a brief moment to hydrate.
const getSessionWithRetry = async (attempts = 3, delayMs = 250) => {
  let session = null;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;

    session = data?.session || null;
    if (session?.user) return session;

    if (attempt < attempts - 1) {
      await new Promise((resolve) => window.setTimeout(resolve, delayMs));
    }
  }

  return session;
};

const IconClock = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />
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
  const location = useLocation();
  const { testId: routeTestId } = useParams();
  const enterReviewMode = location.state?.enterReview === true;

  const [subjectName, setSubjectName] = useState("");
  const [blocks, setBlocks] = useState([]);
  const [currentBlockIndex, setCurrentBlockIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [flaggedBlocks, setFlaggedBlocks] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [timeLeft, setTimeLeft] = useState(null);
  const [deadlineAt, setDeadlineAt] = useState(null);
  const [totalDurationSec, setTotalDurationSec] = useState(3600);
  const [submitting, setSubmitting] = useState(false);
  const [offlineError, setOfflineError] = useState(false);
  const [studentId, setStudentId] = useState(null);
  const [activationId, setActivationId] = useState(null);
  const [testInfo, setTestInfo] = useState(null);
  const [isReviewMode, setIsReviewMode] = useState(false);
  const [completedResultState, setCompletedResultState] = useState(
    () => location.state?.resultState || null,
  );

  // Native overlay used to read the current passage on compact screens.
  const [passageSheetOpen, setPassageSheetOpen] = useState(false);

  const [confirmState, setConfirmState] = useState({
    isOpen: false, title: "", message: "", confirmText: "", cancelText: "", resolve: null,
  });

  const hasAutoSubmitted = useRef(false);
  const pendingSubmissionIsAuto = useRef(null);
  const deadlineAtRef = useRef(null);
  const timerRef = useRef(null);
  const autoRetryTimerRef = useRef(null);
  const submissionInFlightRef = useRef(false);
  // Serialize answer writes so rapid changes to the same question cannot arrive out of order.
  const answerSyncQueueRef = useRef(Promise.resolve());
  const performSubmitRef = useRef(null);
  const blocksRef = useRef([]);
  const selectedAnswersRef = useRef({});
  const flaggedBlocksRef = useRef({});
  const warnedFiveMin = useRef(false);
  const warnedOneMin = useRef(false);
  const stageRef = useRef(null);
  const paginationNavRef = useRef(null);
  const paginationTrackRef = useRef(null);
  const activePaginationButtonRef = useRef(null);
  // Offset (serverNowMs - deviceNowMs) used to display the countdown without
  // trusting the device clock. The authoritative deadline lives on the server.
  const serverOffsetMsRef = useRef(0);

  useEffect(() => {
    blocksRef.current = blocks;
    selectedAnswersRef.current = selectedAnswers;
    flaggedBlocksRef.current = flaggedBlocks;
  }, [blocks, selectedAnswers, flaggedBlocks]);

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
  const getStartedAtKey = useCallback(() => (!studentId || !activationId ? null : `quiz_started_at_${studentId}_${activationId}`), [studentId, activationId]);

  // Persist selected answers immediately. Local storage remains the offline backup;
  // Supabase receives only answers that have actually been selected.
  const syncAnswerRecords = useCallback((records) => {
    if (!activationId || !records?.length) return Promise.resolve(true);

    const write = async () => {
      if (!navigator.onLine) throw new Error("offline");
      const { error: answerError } = await supabase
        .from("student_answers")
        .upsert(records, { onConflict: "activation_id,test_question_id" });
      if (answerError) throw answerError;
      return true;
    };

    const queuedWrite = answerSyncQueueRef.current.catch(() => false).then(write);
    answerSyncQueueRef.current = queuedWrite;
    return queuedWrite.catch((syncError) => {
      console.warn("Answer sync postponed; local backup retained:", syncError);
      setOfflineError(true);
      return false;
    });
  }, [activationId]);

  const syncAnswersToServer = useCallback(() => {
    const answers = selectedAnswersRef.current || {};
    const questions = [];
    blocksRef.current.forEach((block) => {
      if (block.type === "passage") questions.push(...block.questions);
      else if (block.question) questions.push(block.question);
    });

    const records = questions
      .filter((question) => answers[question.id] !== undefined && answers[question.id] !== null)
      .map((question) => {
        const selected = answers[question.id];
        const isCorrect = parseInt(selected, 10) === parseInt(question.correct_option, 10);
        return {
          activation_id: activationId,
          test_question_id: question.test_question_id,
          selected_option: selected,
          is_correct: isCorrect,
          earned_degree: isCorrect ? Number(question.degree || 1) : 0,
        };
      });

    return syncAnswerRecords(records);
  }, [activationId, syncAnswerRecords]);

  // Keep a synchronous backup before the WebView is backgrounded or the page is hidden.
  // The deadline itself is absolute, so elapsed time is never restored from a stale countdown.
  const persistAttemptLocally = useCallback(() => {
    if (loading || !studentId || !activationId || isReviewMode) return;

    try {
      const answersKey = getAnswersKey();
      const flagsKey = getFlagsKey();
      const timerKey = getTimerKey();
      const now = Date.now();
      const activeDeadline = deadlineAtRef.current;

      if (answersKey) {
        localStorage.setItem(answersKey, JSON.stringify(selectedAnswersRef.current || {}));
      }
      if (flagsKey) {
        localStorage.setItem(flagsKey, JSON.stringify(flaggedBlocksRef.current || {}));
      }
      if (timerKey && activeDeadline !== null) {
        const estimatedServerNow = now + serverOffsetMsRef.current;
        localStorage.setItem(timerKey, JSON.stringify({
          timeLeft: Math.max(0, Math.ceil((activeDeadline - estimatedServerNow) / 1000)),
          timestamp: now,
          deadlineAt: activeDeadline,
        }));
      }
    } catch (storageError) {
      console.warn("Could not persist the current attempt locally:", storageError);
    }
  }, [loading, studentId, activationId, isReviewMode, getAnswersKey, getFlagsKey, getTimerKey]);

  // Pull the authoritative timer from the server. The device clock is never trusted:
  // we compute an offset (serverNow - deviceNow) and use it for every countdown tick.
  const syncTimerFromServer = useCallback(async () => {
    if (!activationId || isReviewMode) return;

    const { data, error: timerErr } = await supabase.rpc("get_activation_timer", {
      p_activation_id: activationId,
    });

    if (timerErr || !data?.[0]) return;

    const info = data[0];
    const serverNowMs = Date.parse(info.server_now);
    const deadlineMs = info.deadline_at ? Date.parse(info.deadline_at) : null;

    if (Number.isFinite(serverNowMs)) {
      serverOffsetMsRef.current = serverNowMs - Date.now();
    }
    if (deadlineMs) {
      deadlineAtRef.current = deadlineMs;
      setDeadlineAt(deadlineMs);
    }
    setTimeLeft(info.remaining_seconds ?? 0);
  }, [activationId, isReviewMode]);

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

  useBackButton(() => {
    // During an active exam, consume Android's hardware Back press entirely.
    // Students can still move between questions using the in-app question controls.
    if (!isReviewMode) return;

    // In review mode, Android Back always returns to the result screen.
    // QuizResult passes its payload along when opening review, and QuizPage
    // also rebuilds it from the completed activation as a fallback.
    const resultState = completedResultState || location.state?.resultState;
    if (resultState) {
      navigate("/result", { replace: true, state: resultState });
    }
  });

  // ============ Submit ============
  // The database owns finalization and scoring. The client only syncs answers
  // while the attempt is still open, then calls the protected RPC.
  const performSubmit = useCallback(async (isAuto = false) => {
    if (hasAutoSubmitted.current || submissionInFlightRef.current || submitting) return false;
    if (!navigator.onLine) {
      pendingSubmissionIsAuto.current = pendingSubmissionIsAuto.current === true ? true : isAuto;
      persistAttemptLocally();
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error("No internet connection. Your answers are safely saved.");
      setOfflineError(true);
      return false;
    }

    if (autoRetryTimerRef.current) {
      clearTimeout(autoRetryTimerRef.current);
      autoRetryTimerRef.current = null;
    }

    hasAutoSubmitted.current = true;
    submissionInFlightRef.current = true;
    pendingSubmissionIsAuto.current = null;
    setSubmitting(true);
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) {
        hasAutoSubmitted.current = false;
        submissionInFlightRef.current = false;
        setSubmitting(false);
        navigate("/login", { replace: true });
        return false;
      }

      let studentName = "طالب";
      try {
        const { data: profile } = await supabase
          .from("profiles")
          .select("name")
          .eq("id", user.id)
          .maybeSingle();
        if (profile?.name) studentName = profile.name;
      } catch {}

      const currentBlocks = blocksRef.current;
      const currentAnswers = selectedAnswersRef.current || {};
      const allQuestions = [];

      currentBlocks.forEach((block) => {
        if (block.type === "passage") allQuestions.push(...block.questions);
        else if (block.question) allQuestions.push(block.question);
      });

      const totalPossible = allQuestions.reduce(
        (sum, question) => sum + Number(question.degree || 1),
        0
      );

      // Flush any pending answer writes before we ask the server to finalize.
      await answerSyncQueueRef.current.catch(() => false);

      const serverNowMs = Date.now() + serverOffsetMsRef.current;
      const deadlinePassed =
        deadlineAtRef.current !== null && serverNowMs >= deadlineAtRef.current;

      if (isAuto) {
        // Auto-submission: server is the sole authority. It returns true only if
        // the attempt is genuinely expired server-side and closes it atomically.
        const { data: autoOk, error: autoErr } = await supabase.rpc(
          "auto_submit_activation",
          { p_activation_id: activationId }
        );
        if (autoErr) throw autoErr;

        if (!autoOk) {
          // Server still has time → device clock was ahead. Re-sync and keep going.
          await syncTimerFromServer();
          hasAutoSubmitted.current = false;
          submissionInFlightRef.current = false;
          pendingSubmissionIsAuto.current = null;
          setSubmitting(false);
          return false;
        }
      } else {
        // Manual submission: flush current selections if the server still considers
        // the attempt open. If the deadline has already passed server-side, RLS will
        // reject late writes anyway, so we skip straight to the RPC.
        if (!deadlinePassed) {
          const answerRecords = allQuestions
            .filter((question) =>
              currentAnswers[question.id] !== undefined &&
              currentAnswers[question.id] !== null
            )
            .map((question) => {
              const selected = Number.parseInt(currentAnswers[question.id], 10);
              const isCorrect = selected === Number.parseInt(question.correct_option, 10);
              return {
                activation_id: activationId,
                test_question_id: question.test_question_id,
                selected_option: selected,
                is_correct: isCorrect,
                earned_degree: isCorrect ? Number(question.degree || 1) : 0,
              };
            });

          if (answerRecords.length > 0) {
            const { error: answerError } = await supabase
              .from("student_answers")
              .upsert(answerRecords, { onConflict: "activation_id,test_question_id" });

            const stillBeforeDeadline =
              deadlineAtRef.current === null ||
              (Date.now() + serverOffsetMsRef.current) < deadlineAtRef.current;

            if (answerError && stillBeforeDeadline) {
              throw answerError;
            }
          }
        }

        const { error: submitError } = await supabase.rpc(
          "submit_test_activation",
          { p_activation_id: activationId }
        );
        if (submitError) throw submitError;
      }

      // Read the final score from the activation row (auto_submit_activation returns boolean).
      const { data: actRow } = await supabase
        .from("test_activations")
        .select("score")
        .eq("id", activationId)
        .maybeSingle();

      const finalScore = Number(actRow?.score || 0);

      const { data: savedAnswers, error: savedAnswersError } = await supabase
        .from("student_answers")
        .select("test_question_id, selected_option, test_questions!inner(question_id)")
        .eq("activation_id", activationId);
      if (savedAnswersError) throw savedAnswersError;

      const finalAnswers = {};
      (savedAnswers || []).forEach((answer) => {
        const questionId = answer.test_questions?.question_id;
        if (questionId) finalAnswers[questionId] = answer.selected_option;
      });

      if (autoRetryTimerRef.current) {
        clearTimeout(autoRetryTimerRef.current);
        autoRetryTimerRef.current = null;
      }

      const timerKey = getTimerKey();
      if (timerKey) localStorage.removeItem(timerKey);
      const answersKey = getAnswersKey();
      if (answersKey) localStorage.removeItem(answersKey);
      const flagsKey = getFlagsKey();
      if (flagsKey) localStorage.removeItem(flagsKey);
      const startedAtKey = getStartedAtKey();
      if (startedAtKey) localStorage.removeItem(startedAtKey);
      deadlineAtRef.current = null;

      navigate("/result", {
        state: {
          score: finalScore,
          totalPossible,
          total_questions: allQuestions.length,
          questions: allQuestions,
          selectedAnswers: finalAnswers,
          studentName,
          subjectName: testInfo?.title || subjectName,
          testTitle: testInfo?.title,
          testId: testInfo?.id || routeTestId,
          autoSubmitted: isAuto || deadlinePassed,
        },
        replace: true,
      });
      return true;
    } catch (err) {
      console.error("Submit error:", err);
      const deadlinePassed =
        deadlineAtRef.current !== null &&
        (Date.now() + serverOffsetMsRef.current) >= deadlineAtRef.current;
      pendingSubmissionIsAuto.current = isAuto || deadlinePassed;
      hasAutoSubmitted.current = false;
      submissionInFlightRef.current = false;
      setSubmitting(false);
      setOfflineError(true);
      if (deadlinePassed) setTimeLeft(0);
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error("Submission failed: " + err.message);

      if (pendingSubmissionIsAuto.current === true && navigator.onLine && !autoRetryTimerRef.current) {
        autoRetryTimerRef.current = window.setTimeout(() => {
          autoRetryTimerRef.current = null;
          if (!navigator.onLine || pendingSubmissionIsAuto.current !== true) return;
          if (deadlineAtRef.current !== null &&
              (Date.now() + serverOffsetMsRef.current) >= deadlineAtRef.current) {
            pendingSubmissionIsAuto.current = null;
            performSubmitRef.current?.(true);
          }
        }, 5000);
      }
      return false;
    }
  }, [
    navigate,
    submitting,
    activationId,
    testInfo,
    subjectName,
    getTimerKey,
    getAnswersKey,
    getFlagsKey,
    getStartedAtKey,
    persistAttemptLocally,
    syncTimerFromServer,
  ]);

  // The timeout retry uses the latest callback without capturing stale state.
  performSubmitRef.current = performSubmit;

  const handleAutoSubmit = useCallback(() => {
    if (hasAutoSubmitted.current || submissionInFlightRef.current || submitting) return;
    if (pendingSubmissionIsAuto.current === true) {
      // This can happen when the app was backgrounded while offline and later resumed online.
      if (!navigator.onLine || autoRetryTimerRef.current) return;
      pendingSubmissionIsAuto.current = null;
      setOfflineError(false);
    }
    performSubmit(true);
  }, [performSubmit, submitting]);

  // ============ Absolute Timer + Auto-submit on Resume ============
  // The countdown is driven by the server-side deadline. We never trust the device
  // clock: every tick uses (Date.now() + serverOffset) so the displayed time tracks
  // the server's now(). Auto-submission is verified by the server RPC as well.
  useEffect(() => {
    if (loading || blocks.length === 0 || deadlineAt === null || isReviewMode || hasAutoSubmitted.current) {
      return undefined;
    }

    const syncRemainingTime = () => {
      const activeDeadline = deadlineAtRef.current ?? deadlineAt;
      if (activeDeadline === null) return;

      const estimatedServerNow = Date.now() + serverOffsetMsRef.current;
      const remaining = Math.max(0, Math.ceil((activeDeadline - estimatedServerNow) / 1000));
      setTimeLeft(remaining);
      if (remaining === 0 && !hasAutoSubmitted.current) {
        handleAutoSubmit();
      }
    };

    const syncOnResume = async () => {
      const deadlineExpired =
        deadlineAtRef.current !== null &&
        (Date.now() + serverOffsetMsRef.current) >= deadlineAtRef.current;
      if (deadlineExpired && autoRetryTimerRef.current) {
        clearTimeout(autoRetryTimerRef.current);
        autoRetryTimerRef.current = null;
      }
      await syncTimerFromServer();
      syncRemainingTime();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") syncOnResume();
      else persistAttemptLocally();
    };
    const handlePageHide = () => persistAttemptLocally();
    const handlePageShow = () => syncOnResume();

    syncRemainingTime();
    timerRef.current = window.setInterval(syncRemainingTime, 1000);

    // Periodically re-sync the offset with the server while the tab is visible.
    const serverSyncRef = window.setInterval(() => {
      if (document.visibilityState === "visible") syncTimerFromServer();
    }, 30000);

    window.addEventListener("focus", syncOnResume);
    window.addEventListener("pageshow", handlePageShow);
    window.addEventListener("pagehide", handlePageHide);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Capacitor may pause WebView timers in the background. Recalculate from the
    // absolute deadline as soon as Android reports that the app is active again.
    let nativeAppListener = null;
    let effectDisposed = false;
    const attachNativeLifecycle = async () => {
      try {
        const cap = window?.Capacitor;
        const appPlugin = cap?.Plugins?.App;
        if (!cap?.isNativePlatform?.() || !appPlugin?.addListener) return;

        const listener = await appPlugin.addListener("appStateChange", ({ isActive }) => {
          if (isActive) syncOnResume();
          else persistAttemptLocally();
        });

        if (effectDisposed) listener?.remove?.();
        else nativeAppListener = listener;
      } catch (lifecycleError) {
        console.warn("Could not attach the native app lifecycle listener:", lifecycleError);
      }
    };
    attachNativeLifecycle();

    return () => {
      effectDisposed = true;
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (serverSyncRef) clearInterval(serverSyncRef);
      if (autoRetryTimerRef.current) {
        clearTimeout(autoRetryTimerRef.current);
        autoRetryTimerRef.current = null;
      }
      nativeAppListener?.remove?.();
      window.removeEventListener("focus", syncOnResume);
      window.removeEventListener("pageshow", handlePageShow);
      window.removeEventListener("pagehide", handlePageHide);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [loading, blocks.length, deadlineAt, isReviewMode, handleAutoSubmit, persistAttemptLocally, syncTimerFromServer]);

  useEffect(() => {
    if (loading || isReviewMode || timeLeft === null) return;
    if (timeLeft <= 300 && timeLeft > 60 && !warnedFiveMin.current) {
      warnedFiveMin.current = true;
      // إشعار info: يعرض معلومة أو حالة لا تمثل نجاحًا أو خطأً في النظام.
      toast("5 minutes remaining", { icon: "⏳" });
    }
    if (timeLeft <= 60 && timeLeft > 0 && !warnedOneMin.current) {
      warnedOneMin.current = true;
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error("Less than 1 minute remaining!");
    }
  }, [loading, timeLeft, isReviewMode]);

  useEffect(() => {
    const onOnline = async () => {
      await syncTimerFromServer();

      const deadlineExpired =
        deadlineAtRef.current !== null &&
        (Date.now() + serverOffsetMsRef.current) >= deadlineAtRef.current;

      if (pendingSubmissionIsAuto.current !== null || deadlineExpired) {
        if (autoRetryTimerRef.current) {
          clearTimeout(autoRetryTimerRef.current);
          autoRetryTimerRef.current = null;
        }
        const shouldAutoSubmit = pendingSubmissionIsAuto.current === true || deadlineExpired;
        pendingSubmissionIsAuto.current = null;
        setOfflineError(false);
        // إشعار success: يؤكد للمستخدم اكتمال الإجراء بنجاح وحفظ النتيجة.
        toast.success("Connection restored. Submitting…");
        performSubmit(shouldAutoSubmit);
      } else {
        syncAnswersToServer().then((synced) => {
          if (synced) setOfflineError(false);
        });
      }
    };
    const onOffline = () => setOfflineError(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [performSubmit, syncAnswersToServer, syncTimerFromServer]);

  useEffect(() => {
    if (timeLeft !== null && !loading && studentId && activationId && !isReviewMode) {
      const key = getTimerKey();
      if (key) localStorage.setItem(key, JSON.stringify({
        timeLeft,
        timestamp: Date.now(),
        deadlineAt,
        serverOffset: serverOffsetMsRef.current,
      }));
    }
  }, [timeLeft, deadlineAt, loading, studentId, activationId, isReviewMode, getTimerKey]);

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
      const session = await getSessionWithRetry();
      const user = session?.user;
      if (!user) {
        navigate("/login", { replace: true });
        return;
      }
      setStudentId(user.id);

      const { data: activation, error: actErr } = await supabase
        .from("test_activations")
        .select("*, tests!inner(id, title, total_marks, is_open, subject_id, created_at)")
        .eq("student_id", user.id)
        .eq("test_id", routeTestId)
        .in("status", ["active", "completed"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (actErr) throw actErr;
      if (!activation) { setError("no_active_test"); return; }

      setActivationId(activation.id);
      setTestInfo(activation.tests);

      const testId = activation.tests.id;
      const isCompleted = activation.status === "completed";

      // Read the duration. The authoritative timer is owned by the server.
      const { data: subjectInfo, error: subjectInfoError } = await supabase
        .from("subjects")
        .select("name, duration_minutes")
        .eq("id", activation.tests.subject_id)
        .single();
      if (subjectInfoError) throw subjectInfoError;
      const resolvedSubjectName = subjectInfo?.name || "اختبار";
      setSubjectName(resolvedSubjectName);

      if (!isCompleted) {
        const durationMinutes = Number(subjectInfo?.duration_minutes) > 0
          ? Number(subjectInfo.duration_minutes)
          : 60;
        setTotalDurationSec(durationMinutes * 60);

        // 1) Record started_at via server RPC (uses server now(), so device clock is irrelevant).
        if (!activation.started_at) {
          const { data: serverStartedAt, error: startErr } = await supabase.rpc(
            "start_test_activation",
            { p_activation_id: activation.id }
          );
          if (startErr) throw startErr;
          if (!serverStartedAt) throw new Error("Could not start activation");
        }

        // 2) Pull the authoritative timer (deadline, remaining seconds, server_now).
        const { data: timerRows, error: timerErr } = await supabase.rpc(
          "get_activation_timer",
          { p_activation_id: activation.id }
        );
        if (timerErr) throw timerErr;

        const info = timerRows?.[0];
        if (info) {
          const serverNowMs = Date.parse(info.server_now);
          const deadlineMs = info.deadline_at ? Date.parse(info.deadline_at) : null;

          if (Number.isFinite(serverNowMs)) {
            serverOffsetMsRef.current = serverNowMs - Date.now();
          }
          if (deadlineMs) {
            deadlineAtRef.current = deadlineMs;
            setDeadlineAt(deadlineMs);
          }
          setTimeLeft(info.remaining_seconds ?? 0);
        }
      }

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

      const resultQuestions = finalBlocks.flatMap((block) =>
        block.type === "passage" ? block.questions : block.question ? [block.question] : [],
      );
      const totalPossible = resultQuestions.reduce(
        (sum, question) => sum + Number(question.degree || 1),
        0,
      );

      const savedFlags = localStorage.getItem(`quiz_flags_${user.id}_${activation.id}`);
      if (savedFlags) { try { setFlaggedBlocks(JSON.parse(savedFlags)); } catch {} }

      if (isCompleted) {
        setDeadlineAt(null);
        deadlineAtRef.current = null;
        pendingSubmissionIsAuto.current = null;

        const { data: answers, error: answersError } = await supabase
          .from("student_answers")
          .select(`test_question_id, selected_option, test_questions!inner(question_id)`)
          .eq("activation_id", activation.id);
        if (answersError) throw answersError;

        const map = {};
        (answers || []).forEach((answer) => {
          const questionId = answer.test_questions?.question_id;
          if (questionId) map[questionId] = answer.selected_option;
        });
        setSelectedAnswers(map);
        setTimeLeft(null);
        hasAutoSubmitted.current = true;

        // Build and retain the result payload for both the initial result screen
        // and the native Back action from the later review screen.
        let resultStudentName = "طالب";
        const { data: studentProfile } = await supabase
          .from("profiles")
          .select("name")
          .eq("id", user.id)
          .maybeSingle();
        if (studentProfile?.name) resultStudentName = studentProfile.name;

        const resultPayload = {
          score: Number(activation.score || 0),
          totalPossible,
          total_questions: resultQuestions.length,
          questions: resultQuestions,
          selectedAnswers: map,
          studentName: resultStudentName,
          subjectName: resolvedSubjectName,
          testTitle: activation.tests?.title || resolvedSubjectName,
          testId: activation.test_id,
          autoSubmitted: Boolean(
            activation.auto_submitted ||
            activation.auto_submitted_at ||
            activation.submission_type === "auto",
          ),
        };
        setCompletedResultState(resultPayload);

        // A completed attempt always opens the score/result screen first.
        // The student enters QuizPage review mode only from QuizResult's button.
        if (!enterReviewMode) {
          navigate("/result", { replace: true, state: resultPayload });
          return;
        }

        setIsReviewMode(true);
      } else {
        setIsReviewMode(false);
        hasAutoSubmitted.current = false;
        pendingSubmissionIsAuto.current = null;

        // Restore the server copy first, then merge the local offline backup.
        // Local values win because they may contain the latest unsynced selection.
        const { data: serverAnswers, error: serverAnswersError } = await supabase
          .from("student_answers")
          .select("test_question_id, selected_option, test_questions!inner(question_id)")
          .eq("activation_id", activation.id);
        if (serverAnswersError) throw serverAnswersError;

        const serverMap = {};
        (serverAnswers || []).forEach((answer) => {
          const questionId = answer.test_questions?.question_id;
          if (questionId && answer.selected_option !== null) {
            serverMap[questionId] = answer.selected_option;
          }
        });

        let localMap = {};
        const saved = localStorage.getItem(`quiz_answers_${user.id}_${activation.id}`);
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
              localMap = parsed;
            }
          } catch {
            localMap = {};
          }
        }

        const mergedAnswers = { ...serverMap, ...localMap };
        selectedAnswersRef.current = mergedAnswers;
        setSelectedAnswers(mergedAnswers);

        // Recover local-only answers after an offline session, but only while
        // the server-side attempt is still within its allowed time window.
        const canSyncLocalBackup =
          navigator.onLine &&
          deadlineAtRef.current !== null &&
          (Date.now() + serverOffsetMsRef.current) < deadlineAtRef.current &&
          Object.keys(localMap).length > 0;

        if (canSyncLocalBackup) {
          const localRecords = finalBlocks
            .flatMap((block) => block.type === "passage" ? block.questions : [block.question])
            .filter((question) =>
              question &&
              localMap[question.id] !== undefined &&
              localMap[question.id] !== null
            )
            .map((question) => {
              const selected = Number.parseInt(localMap[question.id], 10);
              const isCorrect = selected === Number.parseInt(question.correct_option, 10);
              return {
                activation_id: activation.id,
                test_question_id: question.test_question_id,
                selected_option: selected,
                is_correct: isCorrect,
                earned_degree: isCorrect ? Number(question.degree || 1) : 0,
              };
            });

          if (localRecords.length > 0) {
            const { error: restoreSyncError } = await supabase
              .from("student_answers")
              .upsert(localRecords, { onConflict: "activation_id,test_question_id" });
            if (restoreSyncError) {
              console.warn("Could not restore local answers to Supabase:", restoreSyncError);
              setOfflineError(true);
            }
          }
        }
      }

    } catch (err) {
      console.error(err);
      setError("error");
    } finally {
      setTimeout(() => setLoading(false), 300);
    }
  }, [navigate, routeTestId, enterReviewMode]);

  useEffect(() => {
    fetchQuizData();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (autoRetryTimerRef.current) clearTimeout(autoRetryTimerRef.current);
    };
  }, [fetchQuizData]);

  // Privacy protection is active only while a real, unfinished exam is open.
  // Completed attempts opened in review mode and the result screen stay shareable.
  // The serialized native wrapper ensures enable/disable calls cannot race during
  // route changes or React StrictMode's development effect re-mounts.
  useEffect(() => {
    if (loading || !activationId || isReviewMode) return undefined;

    void PrivacyScreen.enable();
    return () => {
      void PrivacyScreen.disable();
    };
  }, [loading, activationId, isReviewMode]);

  const goToBlock = useCallback((idx) => {
    setCurrentBlockIndex(idx);
    setPassageSheetOpen(false);
    triggerHaptic("Light");
  }, []);

  // Reset the viewport after the newly selected block has fully rendered.
  useLayoutEffect(() => {
    let firstFrame = 0;
    let secondFrame = 0;

    const resetScrollPositions = () => {
      const scrollingElement = document.scrollingElement;

      window.scrollTo(0, 0);
      if (scrollingElement) scrollingElement.scrollTop = 0;
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;

      const workspace = stageRef.current;
      let node = workspace;
      while (node && node !== document.body) {
        if (node.scrollTop !== 0) node.scrollTop = 0;
        node = node.parentElement;
      }

      document.querySelectorAll(".q-passage-scroll, .q-sheet-body").forEach((element) => {
        element.scrollTop = 0;
      });
    };

    resetScrollPositions();
    firstFrame = window.requestAnimationFrame(() => {
      resetScrollPositions();
      secondFrame = window.requestAnimationFrame(resetScrollPositions);
    });

    return () => {
      window.cancelAnimationFrame(firstFrame);
      window.cancelAnimationFrame(secondFrame);
    };
  }, [currentBlockIndex]);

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
    if (isReviewMode || hasAutoSubmitted.current || submissionInFlightRef.current) return;
    const nextAnswers = { ...selectedAnswersRef.current, [qId]: idx };
    selectedAnswersRef.current = nextAnswers;
    setSelectedAnswers(nextAnswers);

    const answersKey = getAnswersKey();
    if (answersKey) {
      try { localStorage.setItem(answersKey, JSON.stringify(nextAnswers)); } catch {}
    }

    const question = blocksRef.current
      .flatMap((block) => block.type === "passage" ? block.questions : [block.question])
      .find((item) => item?.id === qId);

    if (question?.test_question_id) {
      const isCorrect = parseInt(idx, 10) === parseInt(question.correct_option, 10);
      syncAnswerRecords([{
        activation_id: activationId,
        test_question_id: question.test_question_id,
        selected_option: idx,
        is_correct: isCorrect,
        earned_degree: isCorrect ? Number(question.degree || 1) : 0,
      }]);
    }
    triggerHaptic("Medium");
  };

  const toggleFlag = () => {
    setFlaggedBlocks((p) => ({ ...p, [currentBlockIndex]: !p[currentBlockIndex] }));
    triggerHaptic("Light");
  };

  const formatTime = (s) => (s === null ? "--:--" : `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`);

  const totalBlocks = blocks.length;
  const paginationItems = useMemo(
    () => Array.from({ length: blocks.length }, (_, index) => index + 1),
    [blocks.length]
  );

  useLayoutEffect(() => {
    const nav = paginationNavRef.current;
    const track = paginationTrackRef.current;
    const activeButton = activePaginationButtonRef.current;
    if (!nav || !track || !activeButton) return undefined;

    const scrollToActivePage = (behavior = "smooth") => {
      const firstButton = track.querySelector(".q-page-number");
      const firstPageOffset = firstButton?.offsetLeft ?? 0;
      const targetLeft = Math.max(0, activeButton.offsetLeft - firstPageOffset);
      const maxScrollLeft = Math.max(0, nav.scrollWidth - nav.clientWidth);
      nav.scrollTo({
        left: Math.min(targetLeft, maxScrollLeft),
        behavior,
      });
    };

    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    scrollToActivePage(currentBlockIndex === 0 || reduceMotion ? "auto" : "smooth");

    let observer = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => scrollToActivePage("auto"));
      observer.observe(nav);
      observer.observe(track);
    }
    const onResize = () => scrollToActivePage("auto");
    window.addEventListener("resize", onResize);

    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [paginationItems, currentBlockIndex]);

  if (loading) {
    return (
      <LoadingScreen
        title="جارٍ الدخول للاختبار"
        subtitle="يرجى الانتظار..."
      />
    );
  }

  const currentBlock = blocks[currentBlockIndex];
  if (!currentBlock) return null;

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

        <div className="q-header-logo" aria-label="Elite">
          <img
            src="https://i.imgur.com/U5iofms.png"
            alt="Logo"
            className="q-header-logo-img"
            draggable={false}
          />
        </div>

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
          <button
            type="button"
            onClick={() => completedResultState
              ? navigate("/result", { replace: true, state: completedResultState })
              : navigate("/dashboard", { replace: true, state: { fromReview: true } })}
            className="q-home-btn"
          >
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
          <button type="button" onClick={() => performSubmit(pendingSubmissionIsAuto.current ?? (timeLeft === 0))}>Retry Sync</button>
        </div>
      )}

      {/* Workspace */}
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
                {currentBlock.type === "passage" ? `Question ${currentBlockIndex + 1}` : `Question ${currentBlockIndex + 1}`}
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
              {currentBlock.type === "passage" ? (
                <button
                  type="button"
                  className="q-reader-btn"
                  onClick={() => setPassageSheetOpen(true)}
                  aria-label="Open reading passage"
                >
                  <IconBook />
                  <span>Passage</span>
                </button>
              ) : (
                <span className="q-reader-btn q-reader-btn-placeholder" aria-hidden="true" />
              )}
              <button
                type="button"
                className={`q-flag-btn ${isFlagged ? "active" : ""}`}
                onClick={toggleFlag}
                aria-pressed={isFlagged}
                title="Flag for review"
                aria-label={isFlagged ? "Remove flag" : "Flag for review"}
              >
                <IconFlag filled={isFlagged} />
              </button>
            </div>
          </div>
          <div key={currentBlockIndex} className="q-card-anim">
            {(currentBlock.type === "passage" ? currentBlock.questions : [currentBlock.question]).map((q, qIdx) => {
              const selectedValue = selectedAnswers[q.id];
              const hasAnswered = selectedValue !== undefined && selectedValue !== null;
              const correctIndex = parseInt(q.correct_option, 10);
              const answeredCorrectly = hasAnswered && Number(selectedValue) === correctIndex;
              const selectedLabel = hasAnswered ? optionLabels[Number(selectedValue)] : null;
              const correctLabel = Number.isInteger(correctIndex) ? optionLabels[correctIndex] : null;

              return (
                <section key={q.id} className="q-item">

                  {typeof q.question_text === "string" && q.question_text.trim() && (
                    <h3 className="q-title">{q.question_text}</h3>
                  )}

                  {q.image_url && (
                    <div className="q-img-card">
                      <img src={q.image_url} alt="Question illustration" loading="lazy" />
                    </div>
                  )}

                  {isReviewMode && (
                    <div className={`q-review-feedback ${answeredCorrectly ? "is-correct" : hasAnswered ? "is-wrong" : "is-unanswered"}`} role="status">
                      <span className="q-review-feedback-icon" aria-hidden="true">
                        {answeredCorrectly ? <IconCheck /> : hasAnswered ? <IconCross /> : "!"}
                      </span>
                      <span className="q-review-feedback-copy">
                        <strong>{answeredCorrectly ? "Correct answer" : hasAnswered ? "Incorrect answer" : "Not answered"}</strong>
                        <small>
                          {answeredCorrectly
                            ? "You selected the right option."
                            : hasAnswered
                              ? `Your answer: ${selectedLabel || "—"} · Correct answer: ${correctLabel || "—"}`
                              : `Correct answer: ${correctLabel || "—"}`}
                        </small>
                      </span>
                    </div>
                  )}

                  <div className="q-options" role="radiogroup">
                    {q.options?.map((opt, idx) => {
                      const letter = ["a", "b", "c", "d"][idx];
                      const optImg = q[`image_option_${letter}`];
                      const isSelected = hasAnswered && Number(selectedValue) === idx;
                      const isCorrect = correctIndex === idx;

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
                          disabled={isReviewMode}
                        >
                          <span className="q-opt-key">{optionLabels[idx]}</span>
                          <div className="q-opt-content">
                            {optImg ? (
                              <div className="q-opt-img">
                                <img src={optImg} alt={`Option ${optionLabels[idx]}`} />
                              </div>
                            ) : (
                              <span className="q-opt-text">{opt}</span>
                            )}
                          </div>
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
              );
            })}
          </div>
        </main>
      </div>

      {/* Bottom Navigation */}
      <footer className="q-dock">
        <button
          type="button"
          className="q-dock-arrow"
          disabled={currentBlockIndex === 0 || submitting}
          onClick={() => goToBlock(currentBlockIndex - 1)}
          aria-label="Previous page"
          title="Previous page"
        >
          <IconChevron dir="left" />
        </button>

        <nav className="q-pagination" ref={paginationNavRef} aria-label="Question pages" tabIndex={0}>
          <div className="q-pagination-track" ref={paginationTrackRef}>
            {paginationItems.map((pageNumber) => {
              const isCurrentPage = pageNumber === currentBlockIndex + 1;
              return (
                <button
                  type="button"
                  key={pageNumber}
                  ref={isCurrentPage ? activePaginationButtonRef : null}
                  className={`q-page-number ${isCurrentPage ? "is-active" : ""}`}
                  onClick={() => { if (!isCurrentPage) goToBlock(pageNumber - 1); }}
                  aria-label={`Go to page ${pageNumber}`}
                  aria-current={isCurrentPage ? "page" : undefined}
                  disabled={submitting}
                >
                  {pageNumber}
                </button>
              );
            })}
          </div>
        </nav>

        <button
          type="button"
          className="q-dock-arrow"
          disabled={currentBlockIndex >= totalBlocks - 1 || submitting}
          onClick={() => goToBlock(currentBlockIndex + 1)}
          aria-label="Next page"
          title="Next page"
        >
          <IconChevron dir="right" />
        </button>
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

      <ConfirmDialog
        isOpen={confirmState.isOpen}
        title={confirmState.title}
        message={confirmState.message}
        confirmText={confirmState.confirmText}
        cancelText={confirmState.cancelText}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
        dir="ltr"
      />

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Cairo:wght@500;600;700;800&display=swap');
        *, *::before, *::after { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
        html, body { margin: 0; overscroll-behavior-y: none; background: #F5F8FD; overflow-anchor: none; }

        .q-app {
          --q-header-offset: calc(54px + env(safe-area-inset-top, 0px));
          padding-top: var(--q-header-offset);
          --bg: #F5F8FD;
          --surface: #FFFFFF;
          --surface-raised: #FFFFFF;
          --surface-soft: #EDF2F9;
          --surface-inset: #EDF2F9;
          --ink: #14233B;
          --muted: #667892;
          --line: #E3EAF3;
          --border-strong: #C7D3E4;
          --accent: #315FA8;
          --accent-hover: #264D89;
          --accent-soft: #E6EFFD;
          --accent-ink: #163B70;
          --ok: #157347;
          --ok-soft: #E3F4EA;
          --bad: #B42318;
          --bad-soft: #FEE4E2;
          --warn: #9A5B0B;
          --warn-soft: #FFF0D2;

          min-height: 100dvh;
          overflow-anchor: none;
          display: flex;
          flex-direction: column;
          background: var(--bg);
          color: var(--ink);
          font-family: 'Plus Jakarta Sans', 'Cairo', system-ui, sans-serif;
        }

        /* Header */
        .q-header {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          width: 100%;
          z-index: 1000;
          display: grid;
          grid-template-columns: 1fr auto 1fr;
          align-items: center;
          gap: 10px;
          padding: calc(10px + env(safe-area-inset-top, 0px)) 14px 10px;
          background: rgba(255, 255, 255, 0.72);
          backdrop-filter: saturate(180%) blur(18px);
          -webkit-backdrop-filter: saturate(180%) blur(18px);
          border-bottom: 1px solid rgba(226, 232, 240, 0.7);
          box-shadow: 0 4px 20px rgba(15, 23, 42, 0.05);
        }
        .q-header-logo {
          display: flex;
          align-items: center;
          justify-content: center;
          width: auto;
          height: 38px;
        }
        .q-header-logo-img {
          height: 38px;
          width: auto;
          object-fit: contain;
          display: block;
          -webkit-user-drag: none;
          user-select: none;
          filter: drop-shadow(0 2px 4px rgba(15, 23, 42, 0.08));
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
          position: sticky;
          top: var(--q-header-offset);
          z-index: 999;
          height: 3px;
          background: #e2e8f0;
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
          overflow-anchor: none;
          padding: 16px 14px calc(92px + env(safe-area-inset-bottom));
          display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px;
        }
        @media (min-width: 980px) {
          .q-app.has-passage .q-workspace { grid-template-columns: minmax(340px, 0.92fr) minmax(0, 1.08fr); align-items: start; }
          .q-app.has-passage .q-reader-btn { display: none; }
          .q-reader-btn-placeholder { display: none; }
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
        .q-meta-bar {
          position: sticky;
          top: calc(57px + env(safe-area-inset-top, 0px));
          z-index: 20;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          flex-wrap: nowrap;
          background: var(--surface);
          margin: -18px -16px 14px;
          padding: 14px 16px 12px;
          border-radius: 22px 22px 0 0;
          border-bottom: 1px solid rgba(15, 23, 42, 0.06);
        }

        .q-meta-group {
          display: flex;
          align-items: center;
          gap: 7px;
          flex: 1 1 auto;
          min-width: 0;
          flex-wrap: nowrap;
          white-space: nowrap;
        }

        .q-meta-actions {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 6px;
          flex: 0 0 auto;
          flex-wrap: nowrap;
          margin-left: 0;
        }

        .q-block-tag { white-space: nowrap; font-size: 0.82rem; font-weight: 800; color: var(--ink); flex: 0 0 auto; }
        .q-block-tag small { color: var(--muted); font-weight: 600; margin-left: 4px; }
        .q-pts-pill { font-size: 0.72rem; font-weight: 700; color: var(--muted); background: #f1f5f9; padding: 4px 8px; border-radius: 999px; white-space: nowrap; flex: 0 0 auto; }
        .q-cls-pill { font-size: 0.71rem; font-weight: 800; padding: 4px 8px; border-radius: 999px; white-space: nowrap; flex: 0 0 auto; }
        .cls-reading { background: #e0e7ff; color: #3730a3; }
        .cls-grammar { background: #fce7f3; color: #9d174d; }
        .cls-vocabulary { background: #d1fae5; color: #065f46; }

        .q-reader-btn, .q-flag-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          height: 36px;
          border-radius: 10px;
          border: 1px solid var(--line);
          background: var(--surface);
          color: #334155;
          font-family: inherit;
          font-size: 0.8rem;
          font-weight: 700;
          cursor: pointer;
          flex-shrink: 0;
        }

        .q-reader-btn {
          width: 80px;
          flex: 0 0 80px;
          padding: 0 7px;
          border: 1.5px solid #93c5fd;
          background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
          color: #1d4ed8;
          font-weight: 800;
          box-shadow: 0 3px 10px rgba(59, 130, 246, 0.2);
          animation: qReaderPulse 2s ease-in-out infinite;
          transition: transform 0.15s ease;
        }
        .q-reader-btn:active { transform: scale(0.95); }
        .q-flag-btn { width: 34px; height: 36px; flex: 0 0 34px; padding: 0; }
        .q-flag-btn.active { background: var(--warn-soft); border-color: #fcd34d; color: var(--warn); }
        .q-reader-btn-placeholder {
          display: inline-flex;
          width: 80px;
          height: 36px;
          flex: 0 0 80px;
          visibility: hidden;
          pointer-events: none;
          animation: none !important;
          box-shadow: none;
        }
        @keyframes qReaderPulse {
          0%, 100% { box-shadow: 0 3px 10px rgba(59, 130, 246, 0.2), 0 0 0 0 rgba(59, 130, 246, 0.5); }
          50% { box-shadow: 0 3px 12px rgba(59, 130, 246, 0.35), 0 0 0 8px rgba(59, 130, 246, 0); }
        }

        @media (min-width: 768px) {
          .q-meta-bar { margin: -28px -30px 18px; padding: 20px 30px 14px; }
        }
        @media (min-width: 980px) {
          .q-app.has-passage .q-reader-btn,
          .q-reader-btn-placeholder { display: none; }
        }
        @media (prefers-reduced-motion: reduce) {
          .q-reader-btn { animation: none !important; }
        }

        .q-review-feedback {
          display: flex;
          align-items: center;
          gap: 11px;
          margin: 0 0 14px;
          padding: 11px 13px;
          border: 1px solid #dbe3ee;
          border-radius: 13px;
          background: #f8fafc;
        }
        .q-review-feedback.is-correct { border-color: #a7e5be; background: #f0fdf4; color: #166534; }
        .q-review-feedback.is-wrong { border-color: #fecaca; background: #fff5f5; color: #991b1b; }
        .q-review-feedback.is-unanswered { border-color: #cbd5e1; background: #f8fafc; color: #475569; }
        .q-review-feedback-icon {
          display: grid; place-items: center; flex: 0 0 30px; width: 30px; height: 30px;
          border-radius: 50%; background: rgba(255,255,255,.82); font-size: 1rem; font-weight: 900;
        }
        .q-review-feedback-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
        .q-review-feedback-copy strong { font-size: .82rem; line-height: 1.3; font-weight: 850; }
        .q-review-feedback-copy small { font-size: .73rem; line-height: 1.45; font-weight: 650; opacity: .9; }

        .q-card-anim { animation: qEnter 0.24s cubic-bezier(0.22, 1, 0.36, 1); }
        @keyframes qEnter { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }

        .q-item + .q-item { margin-top: 28px; padding-top: 24px; border-top: 1px dashed #cbd5e1; }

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
        .q-option:active:not(:disabled) { transform: scale(0.988); }
        .q-option:disabled { cursor: default; }
        .q-option.selected { border-color: var(--accent); background: var(--accent-soft); }
        .q-option.correct { border-color: #22a45a; background: #f0fdf4; }
        .q-option.wrong { border-color: #ef4444; background: #fff1f2; }
        .q-option.correct .q-opt-text { color: #14532d; }
        .q-option.wrong .q-opt-text { color: #7f1d1d; }

        .q-opt-key {
          width: 32px; height: 32px; border-radius: 9px; flex-shrink: 0;
          display: grid; place-items: center;
          background: #f1f5f9; color: #475569; font-weight: 800; font-size: 0.9rem;
        }
        .selected .q-opt-key { background: var(--accent); color: #fff; }
        .correct .q-opt-key { background: var(--ok); color: #fff; }
        .wrong .q-opt-key { background: var(--bad); color: #fff; }

        .q-opt-content { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
        .q-opt-text { display: block; width: 100%; font-size: 0.98rem; font-weight: 600; color: #1e293b; line-height: 1.45; }
        .q-opt-img { display: flex; width: 100%; justify-content: flex-start; }
        .q-opt-img img { max-height: 118px; max-width: 100%; border-radius: 10px; object-fit: contain; }
        .q-review-status { display: inline-flex; align-items: center; border-radius: 7px; padding: 3px 8px; font-size: 0.68rem; line-height: 1.5; font-weight: 800; }
        .q-review-status.correct { background: #dcfce7; color: #166534; border: 1px solid #bbf7d0; }
        .q-review-status.wrong { background: #fee2e2; color: #991b1b; border: 1px solid #fecaca; }

        @media (max-width: 767px) {
          .q-meta-bar { gap: 7px; padding: 12px 12px 10px; }
          .q-meta-group { gap: 6px; }
          .q-block-tag { font-size: 0.76rem; letter-spacing: -0.02em; }
          .q-block-tag small { margin-left: 3px; }
          .q-cls-pill { padding: 4px 7px; font-size: 0.67rem; }
          .q-pts-pill { padding: 4px 6px; font-size: 0.66rem; }
          .q-reader-btn { width: 76px; flex-basis: 76px; height: 34px; font-size: 0.7rem; }
          .q-reader-btn-placeholder { width: 76px; flex-basis: 76px; height: 34px; }
          .q-flag-btn { width: 32px; flex-basis: 32px; height: 34px; }
          .q-review-status { font-size: 0.66rem; padding: 2px 6px; }
          .q-review-feedback { gap: 9px; padding: 10px 11px; }
          .q-review-feedback-icon { flex-basis: 28px; width: 28px; height: 28px; }
        }
        @media (max-width: 380px) {
          .q-pts-pill { display: none; }
          .q-meta-bar { gap: 5px; padding-left: 10px; padding-right: 10px; }
          .q-meta-group { gap: 5px; }
          .q-block-tag { font-size: 0.7rem; }
          .q-cls-pill { padding: 3px 5px; font-size: 0.62rem; }
          .q-reader-btn { width: 68px; flex-basis: 68px; gap: 3px; font-size: 0.66rem; }
          .q-reader-btn-placeholder { width: 68px; flex-basis: 68px; }
          .q-meta-actions { gap: 4px; }
          .q-flag-btn { width: 30px; flex-basis: 30px; }
          .q-review-feedback-copy small { font-size: .68rem; }
        }

        .q-opt-check {
          width: 24px; height: 24px; border-radius: 999px; flex-shrink: 0;
          border: 1.8px solid #cbd5e1; display: grid; place-items: center; color: #fff;
        }
        .selected .q-opt-check { border-color: var(--accent); background: var(--accent); }
        .correct .q-opt-check { border-color: var(--ok); background: var(--ok); }
        .wrong .q-opt-check { border-color: var(--bad); background: var(--bad); }

        /* Bottom navigation */
        .q-dock {
          position: fixed;
          left: 0;
          right: 0;
          bottom: 0;
          z-index: 30;
          display: grid;
          grid-template-columns: 56px minmax(0, 1fr) 56px;
          align-items: center;
          gap: clamp(7px, 1.5vw, 12px);
          padding: 10px 14px calc(10px + env(safe-area-inset-bottom));
          background: rgba(255, 255, 255, 0.97);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border-top: 1px solid var(--line);
          box-shadow: 0 -8px 24px rgba(20, 35, 59, 0.055);
        }

        .q-dock-arrow {
          display: grid;
          place-items: center;
          width: 56px;
          height: 56px;
          min-width: 56px;
          padding: 0;
          border: 1.5px solid var(--border-strong);
          border-radius: 17px;
          background: #FFFFFF;
          color: #26364A;
          cursor: pointer;
          touch-action: manipulation;
          transition: transform 150ms ease, background-color 160ms ease, border-color 160ms ease, color 160ms ease;
        }
        .q-dock-arrow svg { width: 26px; height: 26px; }
        .q-dock-arrow:active:not(:disabled) { transform: scale(0.94); background: var(--accent-soft); }
        .q-dock-arrow:disabled { color: #A8B4C3; background: #FBFCFE; border-color: #E3EAF3; cursor: not-allowed; }
        .q-dock-arrow:focus-visible,
        .q-page-number:focus-visible {
          outline: 2px solid var(--accent);
          outline-offset: 3px;
        }

        .q-pagination {
          position: relative;
          display: block;
          width: 100%;
          min-width: 0;
          height: 56px;
          overflow-x: auto;
          overflow-y: hidden;
          justify-self: stretch;
          direction: ltr;
          scrollbar-width: none;
          -ms-overflow-style: none;
          -webkit-overflow-scrolling: touch;
          overscroll-behavior-x: contain;
          scroll-behavior: smooth;
          scroll-snap-type: x proximity;
          touch-action: pan-x;
        }
        .q-pagination::-webkit-scrollbar { display: none; }

        .q-pagination-track {
          position: relative;
          display: flex;
          align-items: stretch;
          justify-content: center;
          gap: 8px;
          width: max-content;
          min-width: 100%;
          min-height: 56px;
          direction: ltr;
        }

        .q-page-number {
          position: relative;
          display: grid;
          place-items: center;
          flex: 0 0 56px;
          width: 56px;
          min-width: 56px;
          height: 56px;
          padding: 0 3px;
          border: 1.5px solid var(--border-strong);
          border-radius: 17px;
          background: #FFFFFF;
          color: #26364A;
          font-family: inherit;
          font-size: 1.08rem;
          font-weight: 850;
          font-variant-numeric: tabular-nums;
          cursor: pointer;
          touch-action: manipulation;
          scroll-snap-align: start;
          transition: color 180ms ease, border-color 180ms ease, transform 150ms ease, background-color 180ms ease;
        }
        .q-page-number:active:not(:disabled) { transform: scale(0.94); }
        .q-page-number.is-active {
          color: #FFFFFF;
          background: var(--accent);
          border-color: var(--accent);
          box-shadow: 0 5px 14px rgba(49, 95, 168, 0.23);
        }
        .q-page-number:disabled { opacity: 0.55; cursor: not-allowed; }

        @media (max-width: 420px) {
          .q-dock {
            grid-template-columns: 50px minmax(0, 1fr) 50px;
            gap: 7px;
            padding: 8px 10px calc(8px + env(safe-area-inset-bottom));
          }
          .q-dock-arrow { width: 50px; height: 52px; min-width: 50px; border-radius: 15px; }
          .q-dock-arrow svg { width: 24px; height: 24px; }
          .q-pagination { height: 52px; }
          .q-pagination-track { min-height: 52px; gap: 6px; }
          .q-page-number { flex-basis: 52px; width: 52px; min-width: 52px; height: 52px; border-radius: 15px; font-size: 1rem; }
        }

        @media (max-width: 350px) {
          .q-dock {
            grid-template-columns: 46px minmax(0, 1fr) 46px;
            gap: 5px;
            padding-inline: 8px;
          }
          .q-dock-arrow { width: 46px; height: 48px; min-width: 46px; border-radius: 14px; }
          .q-dock-arrow svg { width: 22px; height: 22px; }
          .q-pagination { height: 48px; }
          .q-pagination-track { min-height: 48px; gap: 5px; }
          .q-page-number { flex-basis: 48px; width: 48px; min-width: 48px; height: 48px; border-radius: 14px; font-size: 0.94rem; }
        }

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

        /* Empty */
        .q-empty-screen { flex: 1; display: grid; place-items: center; padding: 24px; }
        .q-empty-card { width: 100%; max-width: 400px; background: #fff; border: 1px solid var(--line); border-radius: 24px; padding: 32px 24px; text-align: center; }
        .q-empty-badge { display: inline-block; font-size: 0.72rem; font-weight: 800; letter-spacing: 0.08em; color: var(--accent); background: var(--accent-soft); padding: 4px 10px; border-radius: 999px; margin-bottom: 12px; }
        .q-empty-card h2 { margin: 0 0 8px; font-size: 1.3rem; font-weight: 800; }
        .q-empty-card p { margin: 0 0 22px; color: var(--muted); line-height: 1.6; }
        .q-btn-primary { width: 100%; height: 46px; border-radius: 14px; border: none; background: var(--accent); color: #fff; font-family: inherit; font-weight: 800; cursor: pointer; }

        /* ============================================================
           ELITE ADMIN DESIGN SYSTEM — QUIZ THEME RECONCILIATION
        ============================================================ */
        .q-app {
          color-scheme: light;
          -webkit-font-smoothing: antialiased;
          text-rendering: optimizeLegibility;
        }
        .q-app .q-header {
          background: rgba(255, 255, 255, 0.92);
          border-bottom-color: rgba(199, 211, 228, 0.72);
          box-shadow: 0 4px 18px rgba(20, 35, 59, 0.045);
        }
        .q-app .q-timer { color: var(--ink); border-color: var(--line); }
        .q-app .q-progress-rail { background: var(--surface-soft); }
        .q-app .q-passage-pane,
        .q-app .q-stage { background: var(--surface); border-color: var(--line); }
        .q-app .q-meta-bar { border-bottom-color: var(--line); }
        .q-app .q-block-tag { color: var(--ink); }
        .q-app .q-count-pill,
        .q-app .q-pts-pill { background: var(--surface-soft); color: var(--muted); }
        .q-app .q-option { border-color: var(--line); background: var(--surface-raised); }
        .q-app .q-option.selected { border-color: var(--accent); background: var(--accent-soft); }
        .q-app .q-option.correct { border-color: #B7DCC7; background: var(--ok-soft); }
        .q-app .q-option.wrong { border-color: #EAC0BC; background: var(--bad-soft); }
        .q-app .q-opt-text { color: var(--ink); }
        .q-app .q-opt-key { background: var(--surface-soft); color: var(--ink); }
        .q-app .q-reader-btn { background: var(--accent-soft); border-color: var(--border-strong); color: var(--accent-ink); box-shadow: none; animation: none; }
        .q-app .q-review-feedback.is-correct { border-color: #B7DCC7; background: var(--ok-soft); color: #155C3A; }
        .q-app .q-review-feedback.is-wrong { border-color: #EAC0BC; background: var(--bad-soft); color: #912018; }
        .q-app .q-review-feedback.is-unanswered { border-color: var(--border-strong); background: var(--surface-soft); color: var(--muted); }
        .q-app .q-opt-check { border-color: var(--border-strong); }
        .q-app .q-img-card { background: var(--surface-soft); }
        .q-app .q-sheet { background: var(--surface); color: var(--ink); }
        .q-app .q-sheet-header { border-bottom-color: var(--line); }
        .q-app .q-sheet-header h3,
        .q-app .q-title { color: var(--ink); }
        .q-app .q-sheet-body p,
        .q-app .q-passage-scroll p { color: var(--ink); }
        .q-app .q-sheet-close { background: var(--surface-soft); color: var(--ink); border-color: var(--line); }
        .q-app .q-sheet-handle { background: var(--border-strong); }
        .q-app .q-item + .q-item { border-top-color: var(--line); }
        .q-app .q-dock { background: rgba(255,255,255,.94); border-top-color: var(--line); }
        .q-app .q-empty-card { background: var(--surface); border-color: var(--line); }

        @media (prefers-reduced-motion: reduce) {
          .q-app .q-pagination { scroll-behavior: auto !important; }
          .q-app .q-page-number,
          .q-app .q-dock-arrow { transition: none !important; }
        }

        /* ============================================================
           ELITE ADMIN MATCH — QUIZ TOP BAR
        ============================================================ */
        .q-app {
          --q-header-offset: max(74px, calc(66px + env(safe-area-inset-top, 0px)));
          padding-top: var(--q-header-offset);
        }

        .q-app .q-header {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 88px minmax(0, 1fr);
          align-items: center;
          column-gap: 10px;
          min-height: 74px;
          padding: calc(10px + env(safe-area-inset-top, 0px)) 18px 10px;
          background: rgba(248, 250, 252, 0.94);
          border-bottom: 1px solid rgba(222, 233, 240, 0.78);
          box-shadow: 0 3px 14px rgba(23, 59, 99, 0.025);
          backdrop-filter: none;
          -webkit-backdrop-filter: none;
        }

        .q-app .q-header-logo {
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

        .q-app .q-header-logo-img {
          display: block;
          width: 84px;
          max-width: 100%;
          height: 43px;
          object-fit: contain;
          object-position: center;
          filter: none;
        }

        .q-app .q-timer {
          grid-column: 1;
          justify-self: start;
          max-width: 100%;
        }

        .q-app .q-submit-btn,
        .q-app .q-home-btn {
          grid-column: 3;
          justify-self: end;
          max-width: 100%;
        }

        @media (max-width: 380px) {
          .q-app {
            --q-header-offset: max(68px, calc(66px + env(safe-area-inset-top, 0px)));
          }

          .q-app .q-header {
            grid-template-columns: minmax(0, 1fr) 72px minmax(0, 1fr);
            min-height: 68px;
            padding-inline: 13px;
            column-gap: 5px;
          }

          .q-app .q-header-logo {
            width: 72px;
            height: 46px;
          }

          .q-app .q-header-logo-img {
            width: 69px;
            height: 37px;
          }

          .q-app .q-timer {
            gap: 5px;
            padding-inline: 8px;
            font-size: 0.78rem;
          }

          .q-app .q-submit-btn,
          .q-app .q-home-btn {
            padding-inline: 10px;
            font-size: 0.78rem;
          }
        }
      `}</style>
    </div>
  );
}
