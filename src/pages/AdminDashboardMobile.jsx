import React, { useState, useEffect, useCallback, useMemo } from "react";
import { supabase } from "../supabaseClient";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { Capacitor } from "@capacitor/core";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import {
  Users, CheckCircle, Search, Award, Trash2, Play,
  Pencil, Check, X, FileText, Clock, Download, ArrowUpDown,
  ArrowUp, ArrowDown, MoreVertical, Filter, BarChart3, Settings,
  LogOut, FlaskConical, BookOpen, AlertTriangle, RefreshCw,
  UserCheck, Phone, ChevronLeft, School as SchoolIcon, Shield,
  SlidersHorizontal, Smartphone, List, Info, UserPlus, ChevronDown,
} from "lucide-react";
import * as XLSX from "xlsx";

// ============================================================
// Constants
// ============================================================
const SCHOOLS = [
  "مدرسة بيارق الخاصة",
  "مركز النخبة التعليمي",
  "مركز الصخرة تل الهوا",
];

const BRANCHES = ["العلمي", "الأدبي"];

const SORT_OPTIONS = [
  { key: "name", label: "الاسم", icon: Users },
  { key: "branch", label: "الفرع", icon: BookOpen },
  { key: "school", label: "المدرسة", icon: SchoolIcon },
];

// ============================================================
// Haptic helper — SAFE (try-catch for sync + async errors)
// ============================================================
const haptic = {
  light: () => {
    if (!Capacitor.isNativePlatform()) return;
    try {
      const p = Haptics.impact({ style: ImpactStyle.Light });
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch (e) { /* silent */ }
  },
  medium: () => {
    if (!Capacitor.isNativePlatform()) return;
    try {
      const p = Haptics.impact({ style: ImpactStyle.Medium });
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch (e) { /* silent */ }
  },
  success: () => {
    if (!Capacitor.isNativePlatform()) return;
    try {
      const p = Haptics.notification({ type: NotificationType.Success });
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch (e) { /* silent */ }
  },
  error: () => {
    if (!Capacitor.isNativePlatform()) return;
    try {
      const p = Haptics.notification({ type: NotificationType.Error });
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch (e) { /* silent */ }
  },
  warning: () => {
    if (!Capacitor.isNativePlatform()) return;
    try {
      const p = Haptics.notification({ type: NotificationType.Warning });
      if (p && typeof p.catch === "function") p.catch(() => {});
    } catch (e) { /* silent */ }
  },
};

// ============================================================
// Local UI preferences — stored on this device only
// ============================================================
const ADMIN_PREFERENCES_KEY = "ma-admin-preferences";
const ADMIN_SEEN_TESTS_KEY_PREFIX = "ma-admin-seen-tests:";
const DEFAULT_ADMIN_PREFERENCES = {
  listDensity: "compact",
  pageSize: 30,
  showPhone: false,
  haptics: true,
};

function readAdminPreferences() {
  try {
    if (typeof window === "undefined") return DEFAULT_ADMIN_PREFERENCES;
    const saved = JSON.parse(window.localStorage.getItem(ADMIN_PREFERENCES_KEY) || "{}");
    return {
      ...DEFAULT_ADMIN_PREFERENCES,
      ...saved,
      listDensity: saved.listDensity === "comfortable" ? "comfortable" : "compact",
      pageSize: [20, 30, 50].includes(Number(saved.pageSize)) ? Number(saved.pageSize) : 30,
      showPhone: Boolean(saved.showPhone),
      haptics: saved.haptics !== false,
    };
  } catch {
    return DEFAULT_ADMIN_PREFERENCES;
  }
}

// ============================================================
// Main Component
// ============================================================
export default function AdminDashboardMobile() {
  const navigate = useNavigate();

  // ===== Tabs =====
  const [activeTab, setActiveTab] = useState("students");

  // ===== Auth =====
  const [adminProfile, setAdminProfile] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  // ===== Users =====
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // ===== Search / Sort / Filter =====
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState("asc");
  const [filterBranch, setFilterBranch] = useState("");
  const [filterSchool, setFilterSchool] = useState("");
  const [preferences, setPreferences] = useState(readAdminPreferences);
  const [visibleStudentCount, setVisibleStudentCount] = useState(() => readAdminPreferences().pageSize);

  // ===== Active Test =====
  const [activeTest, setActiveTest] = useState(null);
  const [activeTestMap, setActiveTestMap] = useState({});

  // ===== Tests (Grade Sheets) =====
  const [tests, setTests] = useState([]);
  const [testsLoaded, setTestsLoaded] = useState(false);
  // IDs of grade sheets already opened by this admin on this device.
  // null means the saved read-state has not been initialized yet.
  const [seenTestIds, setSeenTestIds] = useState(null);
  const [selectedTest, setSelectedTest] = useState(null);
  const [testResults, setTestResults] = useState({ students: [] });
  const [resultsLoading, setResultsLoading] = useState(false);
  const [studentFilter, setStudentFilter] = useState("");
  const [branchView, setBranchView] = useState(null);

  // ===== Stats =====
  const [stats, setStats] = useState({ totalStudents: 0, activeStudents: 0 });

  // ===== Sheets =====
  const [sortSheet, setSortSheet] = useState(false);
  const [filterSheet, setFilterSheet] = useState(false);
  const [activateSheet, setActivateSheet] = useState({ isOpen: false, studentIds: [], mode: null });
  const [actionsSheet, setActionsSheet] = useState({ isOpen: false, student: null });
  const [editFieldSheet, setEditFieldSheet] = useState({ isOpen: false, student: null, field: null, value: "", saving: false });
  const [deleteSheet, setDeleteSheet] = useState({ isOpen: false, type: null, id: null, name: "", deleting: false });
  const [schoolActivateSheet, setSchoolActivateSheet] = useState({ isOpen: false, school: "" });
  const [profileEditSheet, setProfileEditSheet] = useState({   // ⭐ NEW
    isOpen: false,
    name: "",
    username: "",
    newPassword: "",
    confirmPassword: "",
    saving: false,
  });
  // ===== Loading States =====
  const [activatingAll, setActivatingAll] = useState(false);
  const [deletingTest, setDeletingTest] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const buzz = useCallback((type = "light") => {
    if (preferences.haptics) haptic[type]?.();
  }, [preferences.haptics]);

  const updatePreference = (key, value) => {
    setPreferences((current) => ({ ...current, [key]: value }));
  };

  // ============================================================
  // Fetch Callbacks
  // ============================================================
  const fetchAdminProfile = useCallback(async () => {
    try {
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      const currentUser = data?.session?.user;
      if (!currentUser) return null;

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("name, role, username")
        .eq("id", currentUser.id)
        .maybeSingle();
      if (profileError) throw profileError;
      if (!profile) return null;

      const normalizedProfile = {
        ...profile,
        email: currentUser.email || "",
        id: currentUser.id,
      };
      setAdminProfile(normalizedProfile);
      return normalizedProfile;
    } catch (err) {
      console.error("fetchAdminProfile error:", err);
      return null;
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("role", "student")
        .order("created_at", { ascending: false });
      if (error) throw error;
      setUsers(data || []);
    } catch (err) {
      console.error("fetchUsers error:", err);
      toast.error("تعذر تحميل قائمة الطلاب");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const { count: totalStudents, error: totalError } = await supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "student");
      if (totalError) throw totalError;

      // A student may have an active activation in more than one test.
      // Count unique student IDs instead of counting activation records.
      const activeStudentIds = new Set();
      const pageSize = 1000;
      let from = 0;
      while (true) {
        const { data, error } = await supabase
          .from("test_activations")
          .select("student_id")
          .eq("status", "active")
          .order("id", { ascending: true })
          .range(from, from + pageSize - 1);
        if (error) throw error;
        (data || []).forEach((row) => {
          if (row.student_id) activeStudentIds.add(row.student_id);
        });
        if (!data || data.length < pageSize) break;
        from += pageSize;
      }

      setStats({
        totalStudents: totalStudents || 0,
        activeStudents: activeStudentIds.size,
      });
    } catch (error) {
      console.error("fetchStats error:", error);
      toast.error("تعذر تحديث الإحصائيات");
    }
  }, []);

  const fetchActiveTest = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("tests")
        .select("*")
        .eq("is_open", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      setActiveTest(data || null);
    } catch (err) {
      console.error("fetchActiveTest error:", err);
      toast.error("تعذر تحميل الاختبار المفتوح");
    }
  }, []);

  const fetchActiveTestMap = useCallback(async () => {
    if (!activeTest) { setActiveTestMap({}); return; }
    try {
      const { data, error } = await supabase
        .from("test_activations")
        .select("student_id, status")
        .eq("test_id", activeTest.id)
        .in("status", ["active", "completed"]);
      if (error) throw error;
      const map = {};
      (data || []).forEach((activation) => {
        if (activation.student_id) map[activation.student_id] = true;
      });
      setActiveTestMap(map);
    } catch (err) { console.error("fetchActiveTestMap error:", err); }
  }, [activeTest]);

  const fetchTests = useCallback(async () => {
    setResultsLoading(true);
    try {
      const { data, error } = await supabase
        .from("tests")
        .select(`*, activations:test_activations(id, student_id, status, score)`)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const processed = (data || []).map((t) => ({
        id: t.id, title: t.title, total_marks: t.total_marks,
        questions_count: t.questions_count, is_open: t.is_open,
        created_at: t.created_at,
        studentCount: t.activations?.length || 0,
        completedCount: t.activations?.filter((a) => a.status === "completed").length || 0,
        activeCount: t.activations?.filter((a) => a.status === "active").length || 0,
      }));
      setTests(processed);
      setTestsLoaded(true);
    } catch (err) {
      console.error("fetchTests error:", err);
      toast.error("تعذر تحميل كشوف الاختبارات");
    } finally {
      setTestsLoaded(true);
      setResultsLoading(false);
    }
  }, []);

  const markTestAsSeen = useCallback((testId) => {
    const adminId = adminProfile?.id;
    const storageKey = adminId ? `${ADMIN_SEEN_TESTS_KEY_PREFIX}${adminId}` : null;
    const normalizedId = String(testId);

    setSeenTestIds((currentIds) => {
      let baseIds = Array.isArray(currentIds) ? currentIds : [];

      // Guard against a very quick tap before the initial read-state effect runs.
      if (!Array.isArray(currentIds) && storageKey) {
        try {
          const stored = JSON.parse(window.localStorage.getItem(storageKey) || "null");
          if (Array.isArray(stored)) baseIds = stored.map(String);
          else baseIds = tests.map((test) => String(test.id));
        } catch {
          baseIds = tests.map((test) => String(test.id));
        }
      }

      const nextIds = [...new Set([...baseIds.map(String), normalizedId])];
      if (storageKey) {
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(nextIds));
        } catch (err) {
          console.warn("Could not save read grade sheets:", err);
        }
      }
      return nextIds;
    });
  }, [adminProfile?.id, tests]);

  const markAllTestsAsSeen = useCallback(() => {
    const allTestIds = tests.map((test) => String(test.id));
    setSeenTestIds(allTestIds);

    if (adminProfile?.id) {
      try {
        window.localStorage.setItem(
          `${ADMIN_SEEN_TESTS_KEY_PREFIX}${adminProfile.id}`,
          JSON.stringify(allTestIds)
        );
      } catch (err) {
        console.warn("Could not save read grade sheets:", err);
      }
    }
  }, [adminProfile?.id, tests]);

  const fetchTestResults = useCallback(async (testId) => {
    setResultsLoading(true);
    setBranchView(null);
    try {
      const testInfo = tests.find((t) => t.id === testId);
      if (!testInfo) throw new Error("الكشف غير موجود");
      const { data, error } = await supabase
        .from("test_activations")
        .select(`id, student_id, status, score, completed_at, profiles!inner (name, branch, school)`)
        .eq("test_id", testId)
        .eq("status", "completed");


      if (error) throw error;
      const students = (data || []).map((a) => ({
        studentId: a.student_id,
        studentName: a.profiles?.name || "غير معروف",
        branch: a.profiles?.branch || "",
        school: a.profiles?.school || "",
        score: a.score || 0,
        status: a.status,
      }));
      setTestResults({ students, totalMarks: testInfo.total_marks, testTitle: testInfo.title });
      setSelectedTest(testId);
      markTestAsSeen(testId);
      setStudentFilter("");
    } catch (err) {
      console.error("fetchTestResults error:", err);
      toast.error("فشل جلب الكشف: " + err.message);
    } finally { setResultsLoading(false); }
  }, [tests, markTestAsSeen]);

  // ============================================================
  // Actions
  // ============================================================
  const performActivation = async (studentIds, testId) => {
    const records = studentIds.map((id) => ({
      test_id: testId, student_id: id, status: "active",
      started_at: new Date().toISOString(),
    }));
    const { error } = await supabase
      .from("test_activations")
      .upsert(records, { onConflict: "test_id,student_id", ignoreDuplicates: true });
    if (error) throw error;
    return studentIds.length;
  };

  const handleActivateSingle = (studentId) => {
    if (!activeTest) { toast.error("لا يوجد اختبار مفتوح حالياً"); return; }
    buzz("light");
    setActivateSheet({ isOpen: true, studentIds: [studentId], mode: "single" });
  };

  const handleActivateAll = () => {
    if (!activeTest) { toast.error("لا يوجد اختبار مفتوح حالياً"); return; }
    const ids = filteredUsers.filter((u) => !activeTestMap[u.id]).map((u) => u.id);
    if (ids.length === 0) { toast("لا يوجد طلاب بحاجة إلى تفعيل", { icon: "ℹ️" }); return; }
    buzz("light");
    setActivateSheet({ isOpen: true, studentIds: ids, mode: "all" });
  };

  const confirmActivation = async () => {
    if (!activateSheet.studentIds.length || !activeTest) return;
    setActivatingAll(true);
    buzz("medium");
    try {
      const count = await performActivation(activateSheet.studentIds, activeTest.id);
      buzz("success");
      toast.success(`تم تفعيل ${count} طالب ✅`);
      setActivateSheet({ isOpen: false, studentIds: [], mode: null });
      await Promise.all([fetchStats(), fetchActiveTestMap(), fetchTests()]);
    } catch (err) {
      buzz("error");
      toast.error("فشل التفعيل: " + err.message);
    } finally { setActivatingAll(false); }
  };

  const handleActivateBySchool = async () => {
    if (!schoolActivateSheet.school || !activeTest) return;
    const ids = users.filter((u) => u.school === schoolActivateSheet.school && !activeTestMap[u.id]).map((u) => u.id);
    if (ids.length === 0) {
      toast(`لا يوجد طلاب في "${schoolActivateSheet.school}" بحاجة للتفعيل`, { icon: "ℹ️" });
      return;
    }
    const school = schoolActivateSheet.school;
    setSchoolActivateSheet({ isOpen: false, school: "" });
    setActivateSheet({ isOpen: true, studentIds: ids, mode: "school", school });
  };

  const handleDeleteTest = (testId) => {
    buzz("warning");
    setDeleteSheet({ isOpen: true, type: "test", id: testId, name: "", deleting: false });
  };

  const confirmDeleteTest = async () => {
    const testId = deleteSheet.id;
    setDeleteSheet((p) => ({ ...p, deleting: true }));
    setDeletingTest(testId);
    try {
      const { error } = await supabase.from("tests").delete().eq("id", testId);
      if (error) throw error;
      buzz("success");
      toast.success("تم حذف الكشف");
      setTests((prev) => prev.filter((t) => t.id !== testId));
      if (selectedTest === testId) { setSelectedTest(null); setTestResults({ students: [] }); }
      if (activeTest?.id === testId) { setActiveTest(null); await fetchActiveTest(); }
      setDeleteSheet({ isOpen: false, type: null, id: null, name: "", deleting: false });
    } catch (err) {
      buzz("error");
      toast.error("فشل الحذف: " + err.message);
      setDeleteSheet((p) => ({ ...p, deleting: false }));
    } finally { setDeletingTest(null); }
  };

  const handleDeleteStudent = (student) => {
    buzz("warning");
    setDeleteSheet({ isOpen: true, type: "student", id: student.id, name: student.name, deleting: false });
  };

  const confirmDeleteStudent = async () => {
    const studentId = deleteSheet.id;
    setDeleteSheet((p) => ({ ...p, deleting: true }));
    try {
      const { error: activationsError } = await supabase
        .from("test_activations")
        .delete()
        .eq("student_id", studentId);
      if (activationsError) throw activationsError;

      const { error } = await supabase.from("profiles").delete().eq("id", studentId);
      if (error) throw error;
      buzz("success");
      toast.success("تم حذف الطالب");
      setUsers((prev) => prev.filter((u) => u.id !== studentId));
      setActiveTestMap((prev) => { const c = { ...prev }; delete c[studentId]; return c; });
      setDeleteSheet({ isOpen: false, type: null, id: null, name: "", deleting: false });
      fetchStats();
    } catch (err) {
      buzz("error");
      toast.error("فشل الحذف: " + err.message);
      setDeleteSheet((p) => ({ ...p, deleting: false }));
    }
  };

  const handleEditField = (student, field) => {
    buzz("light");
    setActionsSheet({ isOpen: false, student: null });
    setEditFieldSheet({
      isOpen: true, student, field, value: student[field] || "", saving: false,
    });
  };

  const saveEditField = async () => {
    const { student, field, value } = editFieldSheet;
    const trimmed = String(value ?? "").trim();
    if (!trimmed) { toast.error("القيمة مطلوبة"); return; }
    if (field === "name" && trimmed === student.name) { toast.error("لم تغيّر الاسم"); return; }
    if (field === "school" && trimmed === student.school) { toast.error("لم تغيّر المدرسة"); return; }
    setEditFieldSheet((p) => ({ ...p, saving: true }));
    const { error } = await supabase.from("profiles").update({ [field]: trimmed }).eq("id", student.id);
    if (error) {
      buzz("error");
      toast.error("فشل الحفظ: " + error.message);
      setEditFieldSheet((p) => ({ ...p, saving: false }));
    } else {
      buzz("success");
      toast.success("تم التحديث ✅");
      setUsers((prev) => prev.map((u) => u.id === student.id ? { ...u, [field]: trimmed } : u));
      setEditFieldSheet({ isOpen: false, student: null, field: null, value: "", saving: false });
    }
  };

  // ⭐ Export — mobile-safe using Filesystem + Share
  const exportGradesToExcel = async () => {
    if (!selectedTest || filteredResultStudents.length === 0) {
      toast.error("لا توجد بيانات للتصدير");
      return;
    }
    const testInfo = tests.find((t) => t.id === selectedTest);
    if (!testInfo) { toast.error("الكشف غير موجود"); return; }

    const header = ["#", "اسم الطالب", "المدرسة", "الفرع", "الدرجة", "النسبة", "الحالة"];
    const rows = filteredResultStudents.map((s, i) => [
      i + 1,
      s.studentName,
      s.school || "—",
      s.branch || "—",
      s.score,
      `${testInfo.total_marks > 0 ? Math.round((s.score / testInfo.total_marks) * 100) : 0}%`,
      s.status === "completed" ? "مكتمل" : "قيد الانتظار",
    ]);
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);
    XLSX.utils.book_append_sheet(wb, ws, "كشف الدرجات");

    const fileName = `كشف_${testInfo.title}_${new Date().toISOString().slice(0, 10)}.xlsx`;

    // Native (Android/iOS): base64 → Filesystem → Share
    if (Capacitor.isNativePlatform()) {
      try {
        const { Filesystem, Directory } = await import("@capacitor/filesystem");
        const { Share } = await import("@capacitor/share");

        const base64 = XLSX.write(wb, { bookType: "xlsx", type: "base64" });
        await Filesystem.writeFile({
          path: fileName,
          data: base64,
          directory: Directory.Cache,
        });
        const result = await Filesystem.getUri({
          path: fileName,
          directory: Directory.Cache,
        });
        await Share.share({
          title: "كشف الدرجات",
          url: result.uri,
          dialogTitle: "شارك أو احفظ",
        });
        toast.success("تم التصدير ✅");
      } catch (err) {
        console.error("Export error:", err);
        if (err.message?.includes("not implemented") || err.message?.includes("not found")) {
          toast.error("مكتبة التصدير غير مثبتة — يرجى تحديث التطبيق", { duration: 5000 });
        } else {
          toast.error("فشل التصدير: " + err.message);
        }
      }
    } else {
      // Web: direct download
      XLSX.writeFile(wb, fileName);
      toast.success("تم التصدير ✅");
    }
  };

  // ⭐ فتح نافذة تعديل الملف الشخصي
  const handleEditProfile = () => {
    buzz("light");
    const email = adminProfile?.email || "";
    const username = adminProfile?.username || email.split("@")[0] || "";
    setProfileEditSheet({
      isOpen: true,
      name: adminProfile?.name || "",
      username: username,
      newPassword: "",
      confirmPassword: "",
      saving: false,
    });
  };

  // ⭐ حفظ تعديلات الملف الشخصي
  const saveProfileEdit = async () => {
    const { name, username, newPassword, confirmPassword } = profileEditSheet;
    const trimmedName = name.trim();
    const trimmedUsername = username.trim().toLowerCase();

    if (!trimmedName) { toast.error("الاسم مطلوب"); return; }
    if (!trimmedUsername) { toast.error("اسم المستخدم مطلوب"); return; }
    if (!/^[a-zA-Z0-9._-]{3,20}$/.test(trimmedUsername)) {
      toast.error("اسم المستخدم: من 3 إلى 20 حرفاً، ويُسمح بالأحرف الإنجليزية والأرقام والنقطة والشرطة");
      return;
    }
    if (newPassword && newPassword.length < 6) {
      toast.error("كلمة المرور: 6 أحرف على الأقل"); return;
    }
    if (newPassword && newPassword !== confirmPassword) {
      toast.error("كلمتا المرور غير متطابقتين"); return;
    }

    setProfileEditSheet((p) => ({ ...p, saving: true }));

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const currentUser = session?.user;
      if (!currentUser) throw new Error("لم يتم العثور على المستخدم");

      const currentEmail = currentUser.email || "";
      const emailSeparator = currentEmail.lastIndexOf("@");
      if (emailSeparator <= 0 || emailSeparator === currentEmail.length - 1) {
        throw new Error("تعذر تحديد نطاق بريد حساب الأدمن لتحديث اسم المستخدم");
      }
      const emailDomain = currentEmail.slice(emailSeparator + 1);
      const authUsername = currentEmail.slice(0, emailSeparator);
      const profileUsername = adminProfile?.username || authUsername;

      let changed = false;

      // 1) الاسم
      if (trimmedName !== adminProfile?.name) {
        const { error } = await supabase
          .from("profiles").update({ name: trimmedName }).eq("id", currentUser.id);
        if (error) throw new Error("فشل تحديث الاسم: " + error.message);
        setAdminProfile((p) => ({ ...p, name: trimmedName }));
        changed = true;
      }

      // 2) اسم المستخدم: تتم مزامنته مع بريد Auth ومع profiles.username.
      // نحافظ على نطاق البريد الحالي، ولا نحدّث profiles قبل اكتمال تغيير بريد Auth.
      const newEmail = `${trimmedUsername}@${emailDomain}`;
      if (trimmedUsername !== authUsername) {
        const { data: emailUpdateData, error: emailError } = await supabase.auth.updateUser({ email: newEmail });
        if (emailError) throw new Error("فشل تحديث اسم المستخدم: " + emailError.message);

        const confirmedEmail = emailUpdateData?.user?.email || "";
        if (confirmedEmail.toLowerCase() !== newEmail.toLowerCase()) {
          throw new Error("تم إرسال رابط تأكيد إلى البريد الجديد. أكّد التغيير أولاً، ثم اضغط حفظ مرة أخرى لتحديث اسم المستخدم.");
        }
        changed = true;
      }

      // If Auth already has the requested email (or the change was immediate),
      // make sure the public profile username is synchronized as well.
      if (trimmedUsername !== profileUsername) {
        const { error: usernameError } = await supabase
          .from("profiles")
          .update({ username: trimmedUsername })
          .eq("id", currentUser.id);
        if (usernameError) {
          throw new Error("تم تحديث البريد في حساب الدخول، لكن تعذر تحديث اسم المستخدم في الملف الشخصي: " + usernameError.message);
        }
        setAdminProfile((p) => ({ ...p, username: trimmedUsername, email: newEmail }));
        changed = true;
      }

      // 3) كلمة المرور
      if (newPassword) {
        const { error: passError } = await supabase.auth.updateUser({ password: newPassword });
        if (passError) throw new Error("فشل تحديث كلمة المرور: " + passError.message);
        changed = true;
      }

      if (!changed) {
        toast("لم تغيّر أي بيانات", { icon: "ℹ️" });
        setProfileEditSheet((p) => ({ ...p, saving: false }));
        return;
      }

      buzz("success");
      toast.success("تم تحديث الملف الشخصي ✅");
      await fetchAdminProfile();
      setProfileEditSheet({
        isOpen: false, name: "", username: "", newPassword: "", confirmPassword: "", saving: false,
      });
    } catch (err) {
      console.error("Profile update error:", err);
      buzz("error");
      toast.error(err.message || "فشل التحديث");
      setProfileEditSheet((p) => ({ ...p, saving: false }));
    }
  };
  const handleLogout = async () => {
    buzz("light");
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);
      toast.error("تعذر تسجيل الخروج. حاول مرة أخرى.");
    }
  };

  const refreshAllData = async () => {
    if (isRefreshing) return;
    buzz("light");
    setIsRefreshing(true);
    try {
      await Promise.all([fetchUsers(), fetchStats(), fetchActiveTest(), fetchTests()]);
      buzz("success");
    } catch (error) {
      console.error("Dashboard refresh error:", error);
      buzz("error");
      toast.error("تعذر تحديث بعض بيانات اللوحة");
    } finally {
      setIsRefreshing(false);
    }
  };

  // ============================================================
  // Derived Data
  // ============================================================
  const filteredUsers = useMemo(() => {
    let list = users.filter((u) => {
      const matchesSearch = !searchTerm || u.name?.includes(searchTerm) || u.username?.includes(searchTerm);
      const matchesBranch = !filterBranch || u.branch === filterBranch;
      const matchesSchool = !filterSchool || u.school === filterSchool;
      return matchesSearch && matchesBranch && matchesSchool;
    });

    list.sort((a, b) => {
      let comparison = 0;
      if (sortBy === "name") {
        comparison = (a.name || "").trim().localeCompare((b.name || "").trim(), "ar", { sensitivity: "base" });
      } else if (sortBy === "branch") {
        comparison = (a.branch || "").localeCompare((b.branch || ""), "ar");
      } else if (sortBy === "school") {
        comparison = (a.school || "").localeCompare((b.school || ""), "ar");
      }
      return sortOrder === "asc" ? comparison : -comparison;
    });

    return list;
  }, [users, searchTerm, filterBranch, filterSchool, sortBy, sortOrder]);

  const filteredResultStudents = useMemo(() => {
    return testResults.students
      .filter((s) => {
        const nameOk = !studentFilter || s.studentName.includes(studentFilter);
        const branchOk = !branchView ||
          (branchView === "scientific" && s.branch === "العلمي") ||
          (branchView === "literary" && s.branch === "الأدبي");
        return nameOk && branchOk;
      })
      .sort((a, b) => (a.studentName || "").localeCompare(b.studentName || "", "ar"));
  }, [testResults.students, studentFilter, branchView]);

  const visibleUsers = useMemo(
    () => filteredUsers.slice(0, visibleStudentCount),
    [filteredUsers, visibleStudentCount]
  );
  const hasMoreStudents = visibleUsers.length < filteredUsers.length;
  const activeFiltersCount = (filterBranch ? 1 : 0) + (filterSchool ? 1 : 0);
  const pendingActivationCount = filteredUsers.filter((u) => !activeTestMap[u.id]).length;
  // ⭐ حسابات كرت الإحصائيات الرئيسي (على مستوى المكوّن — مش داخل دالة)
  const todayRegisteredCount = useMemo(() => {
    const today = new Date().toDateString();
    return users.filter((u) => {
      if (!u.created_at) return false;
      return new Date(u.created_at).toDateString() === today;
    }).length;
  }, [users]);

  const activeTestCompletedCount = useMemo(() => {
    if (!activeTest) return 0;
    const testInfo = tests.find((t) => t.id === activeTest.id);
    return testInfo?.completedCount || 0;
  }, [activeTest, tests]);

  const unseenTestsCount = useMemo(() => {
    if (!Array.isArray(seenTestIds)) return 0;
    const seenIds = new Set(seenTestIds.map(String));
    return tests.filter((test) => !seenIds.has(String(test.id))).length;
  }, [tests, seenTestIds]);

  const handleLoadMoreStudents = () => {
    buzz("light");
    setVisibleStudentCount((count) => Math.min(count + preferences.pageSize, filteredUsers.length));
  };


  // ============================================================
  // Effects
  // ============================================================
  useEffect(() => {
    let isMounted = true;
    const checkAdmin = async () => {
      try {
        const profile = await fetchAdminProfile();
        if (!isMounted) return;
        if (!profile || profile.role !== "admin") {
          toast.error("غير مصرح لك بالدخول");
          navigate("/login", { replace: true });
        } else {
          setAuthChecked(true);
        }
      } catch (error) {
        console.error("Admin authorization error:", error);
        if (isMounted) {
          toast.error("تعذر التحقق من صلاحيات الحساب");
          navigate("/login", { replace: true });
        }
      }
    };
    checkAdmin();
    return () => { isMounted = false; };
  }, [fetchAdminProfile, navigate]);

  // Load the dashboard data automatically after authorization succeeds.
  useEffect(() => {
    if (!authChecked) return;
    fetchUsers();
    fetchStats();
    fetchActiveTest();
    fetchTests();
  }, [authChecked, fetchUsers, fetchStats, fetchActiveTest, fetchTests]);

  useEffect(() => {
    if (!authChecked || !adminProfile?.id || !testsLoaded) return;

    const storageKey = `${ADMIN_SEEN_TESTS_KEY_PREFIX}${adminProfile.id}`;
    try {
      const savedValue = window.localStorage.getItem(storageKey);
      if (savedValue === null) {
        // First run after this feature is introduced: do not flag old sheets.
        const baselineIds = tests.map((test) => String(test.id));
        window.localStorage.setItem(storageKey, JSON.stringify(baselineIds));
        setSeenTestIds(baselineIds);
        return;
      }

      const parsed = JSON.parse(savedValue);
      if (Array.isArray(parsed)) {
        setSeenTestIds(parsed.map(String));
      } else {
        const baselineIds = tests.map((test) => String(test.id));
        window.localStorage.setItem(storageKey, JSON.stringify(baselineIds));
        setSeenTestIds(baselineIds);
      }
    } catch (err) {
      console.warn("Could not initialize read grade sheets:", err);
      setSeenTestIds(tests.map((test) => String(test.id)));
    }
  }, [authChecked, adminProfile?.id, testsLoaded]);

  useEffect(() => {
    if (authChecked) fetchActiveTestMap();
  }, [authChecked, activeTest, fetchActiveTestMap]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ADMIN_PREFERENCES_KEY, JSON.stringify(preferences));
    } catch (err) {
      console.warn("Could not save admin preferences:", err);
    }
  }, [preferences]);

  useEffect(() => {
    setVisibleStudentCount(preferences.pageSize);
  }, [searchTerm, filterBranch, filterSchool, sortBy, sortOrder, preferences.pageSize]);

  // ============================================================
  // Handlers for Sort/Filter
  // ============================================================
  const handleSortSelect = (key) => {
    buzz("light");
    if (sortBy === key) {
      setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(key);
      setSortOrder("asc");
    }
  };

  const clearFilters = () => {
    buzz("light");
    setFilterBranch("");
    setFilterSchool("");
  };

  // ============================================================
  // Loading state (before auth check)
  // ============================================================
  if (!authChecked) {
    return (
      <div className="ma-app ma-auth-loading">
        <div className="ma-auth-card">
          <div className="ma-auth-mark"><Shield size={25} /></div>
          <div className="ma-auth-title">جارٍ التحقق من الصلاحيات</div>
          <div className="ma-auth-sub">نجهّز لوحة الإدارة...</div>
          <div className="ma-auth-progress"><span /></div>
        </div>
      </div>
    );
  }

  // ============================================================
  // Render
  // ============================================================
  return (
    <div className="ma-app">
      {/* ============ TOP BAR ============ */}
      <header className="ma-topbar">
        {/* يمين: أفاتار + اسم الأدمن */}
        <div className="ma-topbar-user">
          <div className="ma-topbar-avatar">
            {(adminProfile?.name || "؟").charAt(0)}
          </div>
          <div className="ma-topbar-user-text">
            <div className="ma-topbar-user-name">
              {(adminProfile?.name || "").trim().split(/\s+/)[0] || "مدير النظام"}
            </div>
            <div className="ma-topbar-user-role">مدير النظام</div>
          </div>
        </div>

        {/* وسط: اللوجو */}
        <div className="ma-topbar-logo-slot">
          <img
            src="https://i.imgur.com/U5iofms.png"
            alt="شعار المنصة"
            className="ma-topbar-logo-img"
            draggable={false}
          />
        </div>

        {/* يسار: زر التحديث */}
        <button
          className="ma-topbar-refresh"
          onClick={refreshAllData}
          aria-label="تحديث البيانات"
          title="تحديث البيانات"
          disabled={isRefreshing}
          type="button"
        >
          <RefreshCw className={isRefreshing ? "ma-spin" : ""} size={20} />
        </button>
      </header>

      {/* ============ MAIN ============ */}
      <main className="ma-main">
        {activeTab === "students" && (
          <StudentsTab
            activeTest={activeTest}
            users={visibleUsers}
            totalUsers={filteredUsers.length}
            hasMoreStudents={hasMoreStudents}
            onLoadMore={handleLoadMoreStudents}
            listDensity={preferences.listDensity}
            pageSize={preferences.pageSize}
            showPhone={preferences.showPhone}
            todayRegisteredCount={todayRegisteredCount}
            activeTestCompletedCount={activeTestCompletedCount}
            loading={loading}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onOpenSort={() => { buzz("light"); setSortSheet(true); }}
            activeFiltersCount={activeFiltersCount}
            onOpenFilter={() => { buzz("light"); setFilterSheet(true); }}
            filterBranch={filterBranch}
            filterSchool={filterSchool}
            onClearBranch={() => setFilterBranch("")}
            onClearSchool={() => setFilterSchool("")}
            activeTestMap={activeTestMap}
            onActivateSingle={handleActivateSingle}
            onOpenActions={(student) => { buzz("light"); setActionsSheet({ isOpen: true, student }); }}
            onOpenSchoolActivate={() => { buzz("light"); setSchoolActivateSheet({ isOpen: true, school: "" }); }}
            pendingActivationCount={pendingActivationCount}
            onActivateAll={handleActivateAll}
            activatingAll={activatingAll}
          />
        )}

        {activeTab === "tests" && (
          <TestsTab
            tests={tests}
            resultsLoading={resultsLoading}
            selectedTest={selectedTest}
            testResults={testResults}
            filteredResultStudents={filteredResultStudents}
            studentFilter={studentFilter}
            setStudentFilter={setStudentFilter}
            branchView={branchView}
            setBranchView={setBranchView}
            onSelectTest={(id) => { buzz("light"); fetchTestResults(id); }}
            onBack={() => { buzz("light"); setSelectedTest(null); setTestResults({ students: [] }); setBranchView(null); }}
            onDeleteTest={handleDeleteTest}
            deletingTest={deletingTest}
            onExport={exportGradesToExcel}
            onHaptic={buzz}
          />
        )}

        {activeTab === "stats" && <StatsTab stats={stats} tests={tests} users={users} />}

        {activeTab === "settings" && (
          <SettingsTab
            adminProfile={adminProfile}
            onLogout={handleLogout}
            preferences={preferences}
            onPreferenceChange={updatePreference}
            onRefresh={refreshAllData}
            isRefreshing={isRefreshing}
            onEditProfile={handleEditProfile}
          />
        )}
      </main>

      {/* ============ BOTTOM NAV ============ */}
      <nav className="ma-bottom-nav">
        <NavButton icon={Users} label="الطلاب" active={activeTab === "students"} onClick={() => { buzz("light"); setActiveTab("students"); }} />
        <NavButton icon={FileText} label="الكشوف" active={activeTab === "tests"} onClick={() => { buzz("light"); setActiveTab("tests"); markAllTestsAsSeen(); }} badge={unseenTestsCount || null} />
        <NavButton icon={BarChart3} label="الإحصائيات" active={activeTab === "stats"} onClick={() => { buzz("light"); setActiveTab("stats"); }} />
        <NavButton icon={Settings} label="الإعدادات" active={activeTab === "settings"} onClick={() => { buzz("light"); setActiveTab("settings"); }} />
      </nav>

      {/* ============ SORT SHEET ============ */}
      {sortSheet && (
        <Sheet onClose={() => setSortSheet(false)} title="ترتيب الطلاب">
          <div className="ma-sheet-list">
            {SORT_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isActive = sortBy === opt.key;
              return (
                <button
                  key={opt.key}
                  className={`ma-sheet-list-item ${isActive ? "active" : ""}`}
                  onClick={() => handleSortSelect(opt.key)}
                >
                  <div className="ma-sheet-item-left">
                    <div className="ma-sheet-item-icon"><Icon size={18} /></div>
                    <span>{opt.label}</span>
                  </div>
                  {isActive && (
                    <div className="ma-sheet-item-right">
                      {sortOrder === "asc" ? <ArrowUp size={18} /> : <ArrowDown size={18} />}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
          <div className="ma-sheet-hint">
            اضغط على الخيار نفسه مرتين لتبديل الاتجاه
          </div>
        </Sheet>
      )}

      {/* ============ FILTER SHEET ============ */}
      {filterSheet && (
        <Sheet onClose={() => setFilterSheet(false)} title="فلترة الطلاب">
          <div className="ma-filter-section">
            <div className="ma-filter-section-heading">
              <label className="ma-filter-label">الفرع الدراسي</label>
              <span className="ma-filter-section-hint">يمكن اختيار فرع واحد</span>
            </div>
            <div className="ma-filter-switch-list">
              {BRANCHES.map((branch) => (
                <ToggleRow
                  key={branch}
                  title={branch}
                  description={filterBranch === branch ? "الفلتر مفعّل" : "اضغط لتفعيل هذا الفرع"}
                  checked={filterBranch === branch}
                  compact
                  onChange={(enabled) => {
                    buzz("light");
                    setFilterBranch(enabled ? branch : "");
                  }}
                />
              ))}
            </div>
          </div>

          <div className="ma-filter-section">
            <div className="ma-filter-section-heading">
              <label className="ma-filter-label">المدرسة / المركز</label>
              <span className="ma-filter-section-hint">يمكن اختيار جهة واحدة</span>
            </div>
            <div className="ma-filter-switch-list">
              {SCHOOLS.map((school) => (
                <ToggleRow
                  key={school}
                  title={school}
                  description={filterSchool === school ? "الفلتر مفعّل" : "اضغط لتفعيل هذه الجهة"}
                  checked={filterSchool === school}
                  compact
                  onChange={(enabled) => {
                    buzz("light");
                    setFilterSchool(enabled ? school : "");
                  }}
                />
              ))}
            </div>
          </div>

          <div className="ma-sheet-actions">
            <button className="ma-btn-secondary" onClick={clearFilters}>
              مسح الفلاتر
            </button>
            <button className="ma-btn-primary" onClick={() => setFilterSheet(false)}>
              عرض {filteredUsers.length} طالب
            </button>
          </div>
        </Sheet>
      )}

      {/* ============ ACTIVATION SHEET ============ */}
      {activateSheet.isOpen && activeTest && (
        <Sheet onClose={() => setActivateSheet({ isOpen: false, studentIds: [], mode: null })} title="تأكيد التفعيل">
          <div className="ma-activate-info">
            <div className="ma-activate-icon">
              <UserCheck size={32} />
            </div>
            <div className="ma-activate-count">
              <strong>{activateSheet.studentIds.length}</strong> طالب
            </div>
            <div className="ma-activate-sub">سيتم تفعيلهم للاختبار:</div>
            <div className="ma-activate-test-name">{activeTest.title}</div>
            <div className="ma-activate-meta">
              <span>{activeTest.questions_count} سؤال</span>
              <span>•</span>
              <span>{activeTest.total_marks} درجة</span>
            </div>
          </div>
          <div className="ma-sheet-actions">
            <button className="ma-btn-secondary" onClick={() => setActivateSheet({ isOpen: false, studentIds: [], mode: null })} disabled={activatingAll}>
              إلغاء
            </button>
            <button className="ma-btn-primary" onClick={confirmActivation} disabled={activatingAll}>
              {activatingAll ? "جاري..." : "تفعيل"}
            </button>
          </div>
        </Sheet>
      )}

      {/* ============ SCHOOL ACTIVATE SHEET ============ */}
      {schoolActivateSheet.isOpen && (
        <Sheet onClose={() => setSchoolActivateSheet({ isOpen: false, school: "" })} title="تفعيل حسب المدرسة">
          <div className="ma-filter-section">
            <label className="ma-filter-label">اختر المدرسة / المركز</label>
            <div className="ma-sheet-list">
              {SCHOOLS.map((s) => (
                <button
                  key={s}
                  className={`ma-sheet-list-item ${schoolActivateSheet.school === s ? "active" : ""}`}
                  onClick={() => { buzz("light"); setSchoolActivateSheet((p) => ({ ...p, school: s })); }}
                >
                  <div className="ma-sheet-item-left">
                    <div className="ma-sheet-item-icon"><SchoolIcon size={18} /></div>
                    <span>{s}</span>
                  </div>
                  {schoolActivateSheet.school === s && (
                    <div className="ma-sheet-item-right"><Check size={18} /></div>
                  )}
                </button>
              ))}
            </div>
          </div>
          <div className="ma-sheet-actions">
            <button className="ma-btn-secondary" onClick={() => setSchoolActivateSheet({ isOpen: false, school: "" })}>إلغاء</button>
            <button className="ma-btn-primary" onClick={handleActivateBySchool} disabled={!schoolActivateSheet.school}>تفعيل</button>
          </div>
        </Sheet>
      )}

      {/* ============ STUDENT ACTIONS SHEET ============ */}
      {actionsSheet.isOpen && actionsSheet.student && (
        <Sheet onClose={() => setActionsSheet({ isOpen: false, student: null })} title={actionsSheet.student.name}>
          <div className="ma-sheet-list">
            <button className="ma-sheet-list-item" onClick={() => handleEditField(actionsSheet.student, "name")}>
              <div className="ma-sheet-item-left">
                <div className="ma-sheet-item-icon"><Pencil size={18} /></div>
                <span>تعديل الاسم</span>
              </div>
            </button>
            <button className="ma-sheet-list-item" onClick={() => handleEditField(actionsSheet.student, "school")}>
              <div className="ma-sheet-item-left">
                <div className="ma-sheet-item-icon"><SchoolIcon size={18} /></div>
                <span>تعديل المدرسة</span>
              </div>
            </button>
            <button className="ma-sheet-list-item" onClick={() => handleEditField(actionsSheet.student, "phone")}>
              <div className="ma-sheet-item-left">
                <div className="ma-sheet-item-icon"><Phone size={18} /></div>
                <span>تعديل رقم الجوال</span>
              </div>
            </button>
            <button className="ma-sheet-list-item danger" onClick={() => { setActionsSheet({ isOpen: false, student: null }); handleDeleteStudent(actionsSheet.student); }}>
              <div className="ma-sheet-item-left">
                <div className="ma-sheet-item-icon danger"><Trash2 size={18} /></div>
                <span>حذف الطالب</span>
              </div>
            </button>
          </div>
        </Sheet>
      )}

      {/* ============ EDIT FIELD SHEET ============ */}
      {editFieldSheet.isOpen && editFieldSheet.student && (
        <Sheet onClose={() => !editFieldSheet.saving && setEditFieldSheet({ isOpen: false, student: null, field: null, value: "", saving: false })} title={`تعديل ${editFieldSheet.field === "name" ? "الاسم" : editFieldSheet.field === "school" ? "المدرسة" : "الجوال"}`}>
          <div className="ma-edit-body">
            <div className="ma-edit-label">القيمة الحالية:</div>
            <div className="ma-edit-current">{editFieldSheet.student[editFieldSheet.field] || "—"}</div>
            <div className="ma-edit-label" style={{ marginTop: 16 }}>القيمة الجديدة:</div>
            {editFieldSheet.field === "school" ? (
              <select
                className="ma-edit-input"
                value={editFieldSheet.value}
                onChange={(e) => setEditFieldSheet((p) => ({ ...p, value: e.target.value }))}
              >
                <option value="">اختر المدرسة</option>
                {SCHOOLS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            ) : (
              <input
                type={editFieldSheet.field === "phone" ? "tel" : "text"}
                className="ma-edit-input"
                value={editFieldSheet.value}
                onChange={(e) => setEditFieldSheet((p) => ({ ...p, value: e.target.value }))}
                autoFocus
              />
            )}
          </div>
          <div className="ma-sheet-actions">
            <button className="ma-btn-secondary" onClick={() => setEditFieldSheet({ isOpen: false, student: null, field: null, value: "", saving: false })} disabled={editFieldSheet.saving}>إلغاء</button>
            <button className="ma-btn-primary" onClick={saveEditField} disabled={editFieldSheet.saving}>
              {editFieldSheet.saving ? "جاري الحفظ..." : "حفظ"}
            </button>
          </div>
        </Sheet>
      )}

      {/* ============ DELETE SHEET ============ */}
      {deleteSheet.isOpen && (
        <Sheet title="تأكيد الحذف" onClose={() => !deleteSheet.deleting && setDeleteSheet({ isOpen: false, type: null, id: null, name: "", deleting: false })}>
          <div className="ma-delete-body">
            <div className="ma-delete-icon">
              <AlertTriangle size={32} />
            </div>
            <h3 className="ma-delete-title">
              {deleteSheet.type === "test" ? "حذف الكشف؟" : "حذف الطالب؟"}
            </h3>
            <p className="ma-delete-msg">
              {deleteSheet.type === "test"
                ? "سيتم حذف الكشف وجميع التفعيلات والدرجات نهائياً. لا يمكن التراجع."
                : `سيتم حذف الطالب "${deleteSheet.name}" وجميع تفعيلاته ودرجاته نهائياً.`}
            </p>
          </div>
          <div className="ma-sheet-actions">
            <button className="ma-btn-secondary" onClick={() => setDeleteSheet({ isOpen: false, type: null, id: null, name: "", deleting: false })} disabled={deleteSheet.deleting}>إلغاء</button>
            <button
              className="ma-btn-danger"
              onClick={deleteSheet.type === "test" ? confirmDeleteTest : confirmDeleteStudent}
              disabled={deleteSheet.deleting}
            >
              {deleteSheet.deleting ? "جاري الحذف..." : "نعم، احذف"}
            </button>
          </div>
        </Sheet>
      )}

      {/* ============ PROFILE EDIT SHEET ============ */}
      {profileEditSheet.isOpen && (
        <Sheet
          title="تعديل الملف الشخصي"
          onClose={() => !profileEditSheet.saving && setProfileEditSheet((p) => ({ ...p, isOpen: false }))}
        >
          <div className="ma-edit-body">
            <div className="ma-edit-label">الاسم</div>
            <input
              type="text"
              className="ma-edit-input"
              value={profileEditSheet.name}
              onChange={(e) => setProfileEditSheet((p) => ({ ...p, name: e.target.value }))}
              placeholder="الاسم الكامل"
              autoFocus
            />

            <div className="ma-edit-label" style={{ marginTop: 14 }}>اسم المستخدم</div>
            <input
              type="text"
              className="ma-edit-input"
              value={profileEditSheet.username}
              onChange={(e) => setProfileEditSheet((p) => ({ ...p, username: e.target.value }))}
              placeholder="username"
              dir="ltr"
              style={{ textAlign: "left" }}
            />
            <div className="ma-edit-hint">
              يُستخدم لتسجيل الدخول — قد يتطلب تأكيد البريد الإلكتروني
            </div>

            <div className="ma-edit-label" style={{ marginTop: 14 }}>كلمة المرور الجديدة</div>
            <input
              type="password"
              className="ma-edit-input"
              value={profileEditSheet.newPassword}
              onChange={(e) => setProfileEditSheet((p) => ({ ...p, newPassword: e.target.value }))}
              placeholder="اتركها فارغة لعدم التغيير"
              dir="ltr"
            />

            <div className="ma-edit-label" style={{ marginTop: 14 }}>تأكيد كلمة المرور</div>
            <input
              type="password"
              className="ma-edit-input"
              value={profileEditSheet.confirmPassword}
              onChange={(e) => setProfileEditSheet((p) => ({ ...p, confirmPassword: e.target.value }))}
              placeholder="أعد إدخال كلمة المرور"
              dir="ltr"
            />
          </div>
          <div className="ma-sheet-actions">
            <button
              className="ma-btn-secondary"
              onClick={() => setProfileEditSheet((p) => ({ ...p, isOpen: false }))}
              disabled={profileEditSheet.saving}
            >
              إلغاء
            </button>
            <button
              className="ma-btn-primary"
              onClick={saveProfileEdit}
              disabled={profileEditSheet.saving}
            >
              {profileEditSheet.saving ? "جاري الحفظ..." : "حفظ"}
            </button>
          </div>
        </Sheet>
      )}
    </div>
  );
}

// ============================================================
// Sub Components
// ============================================================
function NavButton({ icon: Icon, label, active, onClick, badge }) {
  return (
    <button
      className={`ma-nav-item ${active ? "active" : ""}`}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      aria-label={label}
      type="button"
    >
      <div className="ma-nav-icon-wrapper">
        <Icon size={22} strokeWidth={active ? 2.5 : 2} />
        {badge ? <span className="ma-nav-badge">{badge > 99 ? "99+" : badge}</span> : null}
      </div>
      <span className="ma-nav-label">{label}</span>
    </button>
  );
}

function Sheet({ children, onClose, title }) {
  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  return (
    <div className="ma-sheet-overlay" onClick={onClose} role="presentation">
      <section
        className="ma-sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title || "تأكيد الإجراء"}
      >
        <div className="ma-sheet-handle" />
        <div className="ma-sheet-header">
          <h3 className="ma-sheet-title">{title || "تأكيد الإجراء"}</h3>
          <button className="ma-sheet-close" onClick={onClose} aria-label="إغلاق النافذة" type="button">
            <X size={19} />
          </button>
        </div>
        <div className="ma-sheet-body">{children}</div>
      </section>
    </div>
  );
}

// ============================================================
// Tabs
// ============================================================
function StudentsTab({
  activeTest, users, totalUsers, hasMoreStudents, onLoadMore, listDensity, pageSize, showPhone,
  todayRegisteredCount, activeTestCompletedCount,
  loading, searchTerm, setSearchTerm,
  sortBy, sortOrder, onOpenSort, activeFiltersCount, onOpenFilter,
  filterBranch, filterSchool, onClearBranch, onClearSchool, activeTestMap,
  onActivateSingle, onOpenActions, onOpenSchoolActivate,
  pendingActivationCount, onActivateAll, activatingAll,
}) {
  return (
    <div className="ma-tab">
      {activeTest ? (
        <div className="ma-active-banner">
          <div className="ma-active-icon"><Award size={22} /></div>
          <div className="ma-active-body">
            <div className="ma-active-label">اختبار مفتوح حالياً</div>
            <div className="ma-active-title">{activeTest.title}</div>
            <div className="ma-active-meta">
              <span><FileText size={12} /> {activeTest.questions_count}</span>
              <span><Award size={12} /> {activeTest.total_marks}</span>
              <span><Clock size={12} /> {new Date(activeTest.created_at).toLocaleDateString("ar-EG")}</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="ma-no-active-banner">
          <AlertTriangle size={20} />
          <span>لا يوجد اختبار مفتوح حالياً</span>
        </div>
      )}

      {/* ⭐ كرت إحصائيات رئيسي واحد */}
      <div className="ma-stats-hero">
        <div className="ma-stats-hero-item">
          <UserPlus size={28} strokeWidth={2.5} className="ma-stats-hero-icon blue" />
          <div className="ma-stats-hero-body">
            <div className="ma-stats-hero-value">{todayRegisteredCount}</div>
            <div className="ma-stats-hero-label">مسجلين اليوم</div>
          </div>
        </div>
        <div className="ma-stats-hero-divider" />
        <div className="ma-stats-hero-item">
          <CheckCircle size={28} strokeWidth={2.5} className="ma-stats-hero-icon green" />
          <div className="ma-stats-hero-body">
            <div className="ma-stats-hero-value">{activeTestCompletedCount}</div>
            <div className="ma-stats-hero-label">أنهوا الاختبار</div>
          </div>
        </div>
      </div>

      <div className="ma-search-wrapper">
        <Search size={18} className="ma-search-icon" />
        <input
          type="text"
          placeholder="ابحث بإسم الطالب"
          className="ma-search-input"
          aria-label="البحث عن طالب"
          dir="auto"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        {searchTerm && (
          <button className="ma-search-clear" onClick={() => setSearchTerm("")}>
            <X size={16} />
          </button>
        )}
      </div>

      <div className="ma-sort-filter-bar">
        <button className="ma-sf-btn" onClick={onOpenSort}>
          <ArrowUpDown size={16} />
          <span>ترتيب</span>
          <span className="ma-sf-value">
            {SORT_OPTIONS.find((o) => o.key === sortBy)?.label}
            {sortOrder === "asc" ? <ArrowUp size={12} /> : <ArrowDown size={12} />}
          </span>
        </button>
        <button className={`ma-sf-btn ${activeFiltersCount > 0 ? "active" : ""}`} onClick={onOpenFilter}>
          <Filter size={16} />
          <span>فلاتر</span>
          {activeFiltersCount > 0 && <span className="ma-sf-badge">{activeFiltersCount}</span>}
        </button>
      </div>



      <div className="ma-actions-row">
        <button className="ma-action-btn" onClick={onActivateAll} disabled={activatingAll || !activeTest || pendingActivationCount === 0}>
          <UserCheck size={16} />
          <span>تفعيل الكل ({pendingActivationCount})</span>
        </button>
        <button className="ma-action-btn" onClick={onOpenSchoolActivate} disabled={!activeTest}>
          <SchoolIcon size={16} />
          <span>حسب المدرسة</span>
        </button>
      </div>



      <div className="ma-list-heading">
        <div className="ma-list-heading-copy">
          <div className="ma-list-heading-title">قائمة الطلاب</div>
          <div className="ma-list-heading-sub">
            {totalUsers > 0 ? `يعرض ${users.length} من ${totalUsers} طالب` : "لا توجد سجلات مطابقة"}
          </div>
        </div>
        <span className="ma-list-count">{totalUsers} طالب</span>
      </div>

      {loading ? (
        <>
          <StudentCardSkeleton />
          <StudentCardSkeleton />
          <StudentCardSkeleton />
        </>
      ) : users.length === 0 ? (
        <div className="ma-empty">
          <div className="ma-empty-icon"><Users size={28} /></div>
          <div className="ma-empty-title">لا يوجد طلاب</div>
          <div className="ma-empty-sub">{searchTerm || activeFiltersCount > 0 ? "جرب تغيير البحث أو الفلاتر" : "لم يتم تسجيل أي طالب بعد"}</div>
        </div>
      ) : (
        <>
          {users.map((user) => (
            <StudentCard
              key={user.id}
              user={user}
              isActivated={!!activeTestMap[user.id]}
              onActivate={() => onActivateSingle(user.id)}
              onOpenActions={() => onOpenActions(user)}
              disabled={!activeTest}
              density={listDensity}
              showPhone={showPhone}
            />
          ))}
                   {hasMoreStudents && (
            <button className="ma-load-more" onClick={onLoadMore} type="button">
              <span>عرض المزيد</span>
              <ChevronDown size={16} strokeWidth={2.5} />
            </button>
          )}
        </>
      )}
    </div>
  );
}

function StudentCard({ user, isActivated, onActivate, onOpenActions, disabled, density = "compact", showPhone = false }) {
  return (
    <div className={`ma-student-card ${density === "comfortable" ? "is-comfortable" : "is-compact"}`}>
      <div className="ma-student-header">
        <div className="ma-student-avatar">
          {(user.name || "؟").charAt(0)}
        </div>
        <div className="ma-student-info">
          <div className="ma-student-name">{user.name || "غير محدد"}</div>
          <div className="ma-student-meta">
            {user.branch && (
              <span className="ma-meta-item ma-meta-branch">
                {user.branch === "العلمي"
                  ? <FlaskConical size={12} strokeWidth={2.5} />
                  : <BookOpen size={12} strokeWidth={2.5} />}
                <span>{user.branch}</span>
              </span>
            )}
            {user.school && (
              <span className="ma-meta-item ma-meta-school">
                <SchoolIcon size={12} strokeWidth={2.5} />
                <span className="ma-meta-school-name">{user.school}</span>
              </span>
            )}
            {showPhone && user.phone && (
              <span className="ma-meta-item ma-meta-phone">
                <Phone size={12} strokeWidth={2.5} />
                <span dir="ltr">{user.phone}</span>
              </span>
            )}
          </div>
        </div>
        <button className="ma-student-more" onClick={onOpenActions} aria-label={`خيارات ${user.name || "الطالب"}`} type="button">
          <MoreVertical size={19} />
        </button>
      </div>

      <div className="ma-student-actions">
        {isActivated ? (
          <div className="ma-activated-badge">
            <CheckCircle size={14} />
            <span>مفعّل</span>
          </div>
        ) : (
          <button className="ma-activate-btn" onClick={onActivate} disabled={disabled} type="button">
            <Play size={13} fill="currentColor" />
            <span>تفعيل</span>
          </button>
        )}
      </div>
    </div>
  );
}

function StudentCardSkeleton() {
  return (
    <div className="ma-student-card ma-skeleton">
      <div className="ma-skeleton-row">
        <div className="ma-skeleton-circle" />
        <div className="ma-skeleton-lines">
          <div className="ma-skeleton-line w-60" />
          <div className="ma-skeleton-line w-40" />
        </div>
      </div>
      <div className="ma-skeleton-line w-80" />
      <div className="ma-skeleton-btn" />
    </div>
  );
}

// ============================================================
function TestsTab({
  tests, resultsLoading, selectedTest, testResults,
  filteredResultStudents, studentFilter, setStudentFilter,
  branchView, setBranchView, onSelectTest, onBack,
  onDeleteTest, deletingTest, onExport, onHaptic,
}) {
  if (selectedTest) {
    const testInfo = tests.find((t) => t.id === selectedTest);
    return (
      <div className="ma-tab">
        <div className="ma-detail-header">
          <button className="ma-back-btn" onClick={onBack}>
            <ChevronLeft size={22} />
            <span>رجوع</span>
          </button>
          <button className="ma-delete-btn" onClick={() => onDeleteTest(selectedTest)} disabled={deletingTest === selectedTest}>
            <Trash2 size={18} />
          </button>
        </div>

        <div className="ma-detail-title-card">
          <div className="ma-detail-title">{testInfo?.title}</div>
          <div className="ma-detail-meta">
            <span><Users size={14} /> {testResults.students.length} طالب</span>
            <span><Award size={14} /> {testInfo?.total_marks} درجة</span>
          </div>
        </div>

        <div className="ma-search-wrapper">
          <Search size={18} className="ma-search-icon" />
          <input
            type="text"
            placeholder="ابحث عن طالب في الكشف"
            className="ma-search-input"
            aria-label="البحث في كشف الدرجات"
            dir="auto"
            value={studentFilter}
            onChange={(e) => setStudentFilter(e.target.value)}
          />
        </div>

        <div className="ma-chip-row">
          <button className={`ma-chip ${!branchView ? "active" : ""}`} onClick={() => { onHaptic?.("light"); setBranchView(null); }}>الكل</button>
          <button className={`ma-chip ${branchView === "scientific" ? "active" : ""}`} onClick={() => { onHaptic?.("light"); setBranchView("scientific"); }}>
            <FlaskConical size={14} /> العلمي
          </button>
          <button className={`ma-chip ${branchView === "literary" ? "active" : ""}`} onClick={() => { onHaptic?.("light"); setBranchView("literary"); }}>
            <BookOpen size={14} /> الأدبي
          </button>
        </div>

        <button className="ma-action-btn full" onClick={onExport}>
          <Download size={16} />
          <span>تصدير Excel</span>
        </button>

        {resultsLoading ? (
          <div className="ma-empty"><div className="ma-empty-icon"><RefreshCw className="ma-spin" size={26} /></div><div className="ma-empty-title">جارٍ تحميل النتائج</div><div className="ma-empty-sub">يتم تجهيز كشف الدرجات الآن</div></div>
        ) : filteredResultStudents.length === 0 ? (
          <div className="ma-empty">
            <div className="ma-empty-icon"><Search size={28} /></div>
            <div className="ma-empty-title">لا توجد نتائج</div>
            <div className="ma-empty-sub">لا يوجد طلاب يطابقون الفلاتر</div>
          </div>
        ) : (
          filteredResultStudents.map((s) => (
            <ResultCard key={s.studentId} student={s} totalMarks={testResults.totalMarks} />
          ))
        )}
      </div>
    );
  }

  return (
    <div className="ma-tab">
      {resultsLoading ? (
        <div className="ma-empty"><div className="ma-empty-icon"><RefreshCw className="ma-spin" size={26} /></div><div className="ma-empty-title">جارٍ تحميل الكشوف</div><div className="ma-empty-sub">يتم تحديث البيانات</div></div>
      ) : tests.length === 0 ? (
        <div className="ma-empty">
          <div className="ma-empty-icon"><FileText size={28} /></div>
          <div className="ma-empty-title">لا توجد كشوف</div>
          <div className="ma-empty-sub">لم يقم المعلم بإنشاء أي اختبار بعد</div>
        </div>
      ) : (
        tests.map((t, i) => (
          <button key={t.id} className="ma-test-card" onClick={() => onSelectTest(t.id)}>
            <div className="ma-test-header">
              <div className="ma-test-number">#{tests.length - i}</div>
              {t.is_open ? (
                <span className="ma-status-open">مفتوح</span>
              ) : (
                <span className="ma-status-closed">مغلق</span>
              )}
            </div>
            <div className="ma-test-title">{t.title}</div>
            <div className="ma-test-stats">
              <span><Users size={14} /> {t.studentCount}</span>
              <span><CheckCircle size={14} /> {t.completedCount}</span>
              <span><Award size={14} /> {t.total_marks}</span>
            </div>
            <div className="ma-test-date">{new Date(t.created_at).toLocaleDateString("ar-EG")}</div>
          </button>
        ))
      )}
    </div>
  );
}

function ResultCard({ student, totalMarks }) {
  const percentage = totalMarks > 0
    ? Math.max(0, Math.min(100, Math.round((student.score / totalMarks) * 100)))
    : 0;
  const isPass = percentage >= 50;

  const gradeLabel =
    percentage >= 90 ? "ممتاز" :
    percentage >= 80 ? "جيد جداً" :
    percentage >= 65 ? "جيد" :
    isPass ? "مقبول" : "راسب";

  return (
    <div className="ma-result-card">
      <div className="ma-result-header">
        <div className="ma-result-name">{student.studentName}</div>
        <div className={`ma-result-score ${isPass ? "pass" : "fail"}`}>
          {student.score}/{totalMarks}
        </div>
      </div>
      <div className="ma-result-meta">
        {student.branch && <span className="ma-branch-tag">{student.branch}</span>}
        {student.school && <span className="ma-school-text">{student.school}</span>}
      </div>
      <div className="ma-result-footer">
        <div className="ma-progress-bar">
          <div className={`ma-progress-fill ${isPass ? "pass" : "fail"}`} style={{ width: `${percentage}%` }} />
        </div>
        <div className={`ma-result-grade ${isPass ? "pass" : "fail"}`}>{gradeLabel}</div>
      </div>
    </div>
  );
}

// ============================================================
function StatsTab({ stats, tests, users }) {
  const branchStats = useMemo(() => {
    const sci = users.filter((u) => u.branch === "العلمي").length;
    const lit = users.filter((u) => u.branch === "الأدبي").length;
    const other = users.length - sci - lit;
    return { sci, lit, other };
  }, [users]);

  const schoolStats = useMemo(() => {
    return SCHOOLS.map((s) => ({
      name: s,
      count: users.filter((u) => u.school === s).length,
    }));
  }, [users]);

  return (
    <div className="ma-tab">
      <div className="ma-stats-card">
        <div className="ma-stats-card-title">نظرة عامة</div>
        <div className="ma-stats-big">
          <div className="ma-stats-big-item">
            <Users size={24} />
            <div className="ma-stats-big-value">{stats.totalStudents}</div>
            <div className="ma-stats-big-label">إجمالي الطلاب</div>
          </div>
          <div className="ma-stats-big-item">
            <CheckCircle size={24} />
            <div className="ma-stats-big-value">{stats.activeStudents}</div>
            <div className="ma-stats-big-label">نشط حالياً</div>
          </div>
        </div>
      </div>

      <div className="ma-stats-card">
        <div className="ma-stats-card-title">توزيع الفروع</div>
        <div className="ma-bar-chart">
          <BarChart label="العلمي" value={branchStats.sci} total={users.length} color="blue" />
          <BarChart label="الأدبي" value={branchStats.lit} total={users.length} color="green" />
          {branchStats.other > 0 && <BarChart label="غير محدد" value={branchStats.other} total={users.length} color="gray" />}
        </div>
      </div>

      <div className="ma-stats-card">
        <div className="ma-stats-card-title">الطلاب حسب المدرسة</div>
        <div className="ma-bar-chart">
          {schoolStats.map((s) => (
            <BarChart key={s.name} label={s.name} value={s.count} total={users.length} color="purple" />
          ))}
        </div>
      </div>

      <div className="ma-stats-card">
        <div className="ma-stats-card-title">الكشوف</div>
        <div className="ma-stats-big">
          <div className="ma-stats-big-item">
            <FileText size={24} />
            <div className="ma-stats-big-value">{tests.length}</div>
            <div className="ma-stats-big-label">إجمالي الكشوف</div>
          </div>
          <div className="ma-stats-big-item">
            <Award size={24} />
            <div className="ma-stats-big-value">{tests.filter((t) => t.is_open).length}</div>
            <div className="ma-stats-big-label">مفتوح حالياً</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function BarChart({ label, value, total, color }) {
  const percentage = total > 0 ? (value / total) * 100 : 0;
  return (
    <div className="ma-bar-item">
      <div className="ma-bar-label">
        <span>{label}</span>
        <span className="ma-bar-value">{value}</span>
      </div>
      <div className="ma-bar-track">
        <div className={`ma-bar-fill bar-${color}`} style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
}

// ============================================================
function ToggleRow({ icon: Icon, title, description, checked, onChange, compact = false }) {
  return (
    <button
      className={`ma-toggle-row ${compact ? "is-compact" : ""} ${checked ? "is-on" : ""}`}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
    >
      {Icon && <span className="ma-toggle-icon"><Icon size={18} /></span>}
      <span className="ma-toggle-copy">
        <span className="ma-toggle-title">{title}</span>
        {description && <span className="ma-toggle-description">{description}</span>}
      </span>
      <span className="ma-switch" aria-hidden="true"><span /></span>
    </button>
  );
}

function SettingsTab({ adminProfile, onLogout, preferences, onPreferenceChange, onRefresh, isRefreshing, onEditProfile }) {
  return (
    <div className="ma-tab ma-settings-tab">
      <div className="ma-profile-card">
        <div className="ma-profile-avatar">
          {(adminProfile?.name || "؟").charAt(0)}
        </div>
        <div className="ma-profile-name">{adminProfile?.name || "مدير النظام"}</div>
        <button
          className="ma-profile-edit-btn"
          onClick={onEditProfile}
          type="button"
        >
          <Pencil size={14} />
          <span>تعديل الملف الشخصي</span>
        </button>
      </div>

      <section className="ma-settings-group">
        <div className="ma-settings-group-heading">
          <div className="ma-settings-group-icon"><SlidersHorizontal size={17} /></div>
          <div>
            <div className="ma-settings-group-title">تخصيص تجربة الاستخدام</div>
            <div className="ma-settings-group-sub">اضبط طريقة عرض البيانات بما يناسبك</div>
          </div>
        </div>

        <div className="ma-settings-control">
          <div className="ma-settings-control-copy">
            <div className="ma-settings-item-title">كثافة قائمة الطلاب</div>
            <div className="ma-settings-item-sub">اختر المساحة المناسبة لكل طالب</div>
          </div>
          <div className="ma-segmented-control" role="group" aria-label="كثافة قائمة الطلاب">
            <button
              type="button"
              className={preferences.listDensity === "compact" ? "active" : ""}
              aria-pressed={preferences.listDensity === "compact"}
              onClick={() => onPreferenceChange("listDensity", "compact")}
            >
              <List size={15} /> مضغوط
            </button>
            <button
              type="button"
              className={preferences.listDensity === "comfortable" ? "active" : ""}
              aria-pressed={preferences.listDensity === "comfortable"}
              onClick={() => onPreferenceChange("listDensity", "comfortable")}
            >
              <Smartphone size={15} /> مريح
            </button>
          </div>
        </div>

        <div className="ma-settings-control ma-settings-page-size">
          <div className="ma-settings-control-copy">
            <div className="ma-settings-item-title">عدد الطلاب في كل دفعة</div>
            <div className="ma-settings-item-sub">يتم تحميل المزيد عند الحاجة</div>
          </div>
          <div className="ma-page-size-options" role="group" aria-label="عدد الطلاب في كل دفعة">
            {[20, 30, 50].map((size) => (
              <button
                type="button"
                key={size}
                className={preferences.pageSize === size ? "active" : ""}
                aria-pressed={preferences.pageSize === size}
                onClick={() => onPreferenceChange("pageSize", size)}
              >
                {size}
              </button>
            ))}
          </div>
        </div>

        <div className="ma-settings-divider" />
        <ToggleRow
          icon={Phone}
          title="إظهار أرقام الهواتف"
          description="عرض رقم الطالب ضمن بيانات القائمة"
          checked={preferences.showPhone}
          onChange={(value) => onPreferenceChange("showPhone", value)}
        />
        <ToggleRow
          icon={Smartphone}
          title="الاهتزاز عند التفاعل"
          description="تغذية لمسية على الأجهزة المدعومة"
          checked={preferences.haptics}
          onChange={(value) => onPreferenceChange("haptics", value)}
        />
      </section>

      <section className="ma-settings-group">
        <div className="ma-settings-group-heading">
          <div className="ma-settings-group-icon"><Shield size={17} /></div>
          <div>
            <div className="ma-settings-group-title">التطبيق والبيانات</div>
            <div className="ma-settings-group-sub">إجراءات ومعلومات عامة</div>
          </div>
        </div>
        <button className="ma-settings-action" type="button" onClick={onRefresh} disabled={isRefreshing}>
          <span className="ma-settings-action-icon"><RefreshCw className={isRefreshing ? "ma-spin" : ""} size={17} /></span>
          <span className="ma-settings-action-copy">
            <span className="ma-settings-item-title">تحديث بيانات اللوحة</span>
            <span className="ma-settings-item-sub">مزامنة الطلاب والكشوف والإحصائيات</span>
          </span>
          <ChevronLeft size={17} />
        </button>
        <div className="ma-settings-action ma-settings-about">
          <span className="ma-settings-action-icon"><Info size={17} /></span>
          <span className="ma-settings-action-copy">
            <span className="ma-settings-item-title">Elite English</span>
            <span className="ma-settings-item-sub">الإصدار 1.0.0 · لوحة الإدارة</span>
          </span>
        </div>
      </section>

      <button className="ma-logout-btn" onClick={onLogout} type="button">
        <LogOut size={18} />
        <span>تسجيل الخروج</span>
      </button>
      <div className="ma-settings-footer">إعدادات العرض تُحفظ على هذا الجهاز فقط</div>
    </div>
  );
}

// ============================================================
// STYLES
// ============================================================
const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800;900&display=swap');
  :root {
    --ma-primary: #2563eb;
    --ma-primary-dark: #1d4ed8;
    --ma-primary-light: #eff6ff;
    --ma-primary-subtle: #dbeafe;
    --ma-success: #10b981;
    --ma-success-dark: #059669;
    --ma-success-light: #d1fae5;
    --ma-danger: #ef4444;
    --ma-danger-dark: #dc2626;
    --ma-danger-light: #fee2e2;
    --ma-warning: #f59e0b;
    --ma-warning-light: #fef3c7;
    --ma-purple: #8b5cf6;
    --ma-purple-light: #ede9fe;
    --ma-bg: #f4f7fc;
    --ma-surface: #ffffff;
    --ma-text: #0f172a;
    --ma-text-secondary: #64748b;
    --ma-text-muted: #94a3b8;
    --ma-border: #e2e8f0;
    --ma-border-light: #f1f5f9;
    --ma-safe-top: env(safe-area-inset-top, 0px);
    --ma-safe-bottom: env(safe-area-inset-bottom, 0px);
    --ma-shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.04), 0 1px 3px rgba(15, 23, 42, 0.03);
    --ma-shadow-md: 0 4px 6px -1px rgba(15, 23, 42, 0.05), 0 2px 4px -1px rgba(15, 23, 42, 0.03);
    --ma-shadow-lg: 0 10px 15px -3px rgba(15, 23, 42, 0.08), 0 4px 6px -2px rgba(15, 23, 42, 0.04);
    --ma-radius-md: 12px;
    --ma-radius-lg: 16px;
    --ma-radius-xl: 20px;
  }

  body { background-color: #f4f7fc; margin: 0; padding: 0; }
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }

  /* ============ ANIMATIONS ============ */
  @keyframes ma-shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
  @keyframes ma-fade-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes ma-slide-up { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes ma-fade-in-overlay { from { opacity: 0; } to { opacity: 1; } }
  @keyframes ma-card-in { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes ma-spin-anim { to { transform: rotate(360deg); } }
  @keyframes ma-pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.5; transform: scale(0.9); } }
  @keyframes ma-progress-bar { 0% { transform: translateX(-100%); } 100% { transform: translateX(350%); } }

  .ma-spin { animation: ma-spin-anim 0.8s linear infinite; }

  /* ============ APP SHELL ============ */
  .ma-app {
    direction: rtl;
    font-family: 'Cairo', -apple-system, BlinkMacSystemFont, sans-serif;
    background: var(--ma-bg);
    height: 100%; 
    display: flex;
    flex-direction: column;
    color: var(--ma-text);
    -webkit-font-smoothing: antialiased;
    -webkit-user-select: none;
    user-select: none;
  }
  input, textarea, select, button { font-family: inherit; }
  input, textarea, select { -webkit-user-select: text; user-select: text; }

  /* ============ AUTH LOADING ============ */
  .ma-auth-loading {
    align-items: center;
    justify-content: center;
    padding: 24px;
    min-height: 100vh;
  }
  .ma-auth-card {
    background: var(--ma-surface);
    border-radius: 24px;
    padding: 40px 28px;
    text-align: center;
    box-shadow: var(--ma-shadow-lg);
    border: 1px solid var(--ma-border);
    max-width: 340px;
    width: 100%;
    animation: ma-fade-in 0.4s ease-out;
  }
  .ma-auth-mark {
    width: 72px;
    height: 72px;
    margin: 0 auto 20px;
    border-radius: 50%;
    background: linear-gradient(135deg, var(--ma-primary), var(--ma-primary-dark));
    color: white;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 10px 24px rgba(37, 99, 235, 0.3);
    animation: ma-pulse 2s ease-in-out infinite;
  }
  .ma-auth-title {
    font-size: 17px;
    font-weight: 800;
    color: var(--ma-text);
    margin-bottom: 6px;
    letter-spacing: -0.3px;
  }
  .ma-auth-sub {
    font-size: 13px;
    color: var(--ma-text-secondary);
    margin-bottom: 20px;
    font-weight: 500;
  }
  .ma-auth-progress {
    height: 4px;
    background: var(--ma-border-light);
    border-radius: 2px;
    overflow: hidden;
    position: relative;
  }
  .ma-auth-progress span {
    position: absolute;
    top: 0;
    left: 0;
    width: 30%;
    height: 100%;
    background: linear-gradient(90deg, var(--ma-primary), var(--ma-primary-dark));
    border-radius: 2px;
    animation: ma-progress-bar 1.4s cubic-bezier(0.65, 0, 0.35, 1) infinite;
  }

  /* ============ TOP BAR ============ */
  .ma-topbar {
    position: sticky;
    top: 0;
    z-index: 50;
    background: rgba(255, 255, 255, 0.72);
    backdrop-filter: saturate(180%) blur(18px);
    -webkit-backdrop-filter: saturate(180%) blur(18px);
    border-bottom: 1px solid rgba(226, 232, 240, 0.7);
    padding: calc(10px + var(--ma-safe-top)) 14px 10px;
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 10px;
    box-shadow: 0 4px 20px rgba(15, 23, 42, 0.05);
  }

  .ma-topbar-user {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .ma-topbar-avatar {
    width: 38px;
    height: 38px;
    border-radius: 50%;
    background: linear-gradient(135deg, var(--ma-primary), var(--ma-primary-dark));
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 800;
    font-size: 16px;
    box-shadow: 0 4px 10px rgba(37, 99, 235, 0.25);
    flex-shrink: 0;
  }

  .ma-topbar-user-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .ma-topbar-user-name {
    font-size: 13px;
    font-weight: 800;
    color: var(--ma-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    max-width: 120px;
    line-height: 1.2;
  }

  .ma-topbar-user-role {
    font-size: 10px;
    color: var(--ma-text-secondary);
    font-weight: 600;
    margin-top: 1px;
  }

  .ma-topbar-logo-slot {
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .ma-topbar-logo-img {
    height: 38px;
    width: auto;
    object-fit: contain;
    display: block;
    filter: drop-shadow(0 2px 4px rgba(15, 23, 42, 0.08));
  }

  .ma-topbar-refresh {
    justify-self: end;
    width: 42px;
    height: 42px;
    border-radius: 14px;
    border: none;
    background: linear-gradient(135deg, var(--ma-primary), var(--ma-primary-dark));
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    box-shadow: 0 6px 16px rgba(37, 99, 235, 0.35);
    transition: transform 0.15s ease, box-shadow 0.15s ease, opacity 0.15s;
  }

  .ma-topbar-refresh:active:not(:disabled) {
    transform: scale(0.92);
    box-shadow: 0 3px 8px rgba(37, 99, 235, 0.4);
  }

  .ma-topbar-refresh:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
  /* ============ MAIN ============ */
  .ma-main {
    flex: 1;
    padding: 16px 16px calc(96px + var(--ma-safe-bottom));
    overflow-y: auto;
    overflow-x: hidden;
  }
  .ma-tab {
    display: flex;
    flex-direction: column;
    gap: 12px;
    animation: ma-fade-in 0.3s ease-out;
  }

  /* ============ ACTIVE TEST BANNER ============ */
  .ma-active-banner {
    background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 50%, #bfdbfe 100%);
    border: 1px solid #93c5fd;
    border-radius: 18px;
    padding: 14px;
    display: flex;
    gap: 12px;
    align-items: flex-start;
    box-shadow: 0 4px 16px rgba(59, 130, 246, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.5);
  }
  .ma-active-icon {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: white;
    color: var(--ma-primary-dark);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    box-shadow: 0 4px 10px rgba(59, 130, 246, 0.15);
  }
  .ma-active-body { flex: 1; min-width: 0; }
  .ma-active-label {
    text-align: right;
    font-size: 11px;
    color: var(--ma-primary-dark);
    font-weight: 700;
    margin-bottom: 3px;
    letter-spacing: 0.3px;
  }
  .ma-active-title {
    font-size: 15px;
    text-align: right;
    font-weight: 800;
    color: #1e3a8a;
    margin-bottom: 8px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ma-active-meta {
    display: flex;
    gap: 8px;
    font-size: 11.5px;
    color: var(--ma-primary-dark);
    font-weight: 600;
    flex-wrap: wrap;
  }
  .ma-active-meta span {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    background: rgba(255, 255, 255, 0.65);
    padding: 3px 8px;
    border-radius: 8px;
  }
  .ma-no-active-banner {
    background: linear-gradient(135deg, #fffbeb, #fef3c7);
    border: 1px solid #fcd34d;
    border-radius: 16px;
    padding: 14px;
    display: flex;
    align-items: center;
    gap: 10px;
    color: #92400e;
    font-size: 14px;
    font-weight: 700;
  }

  /* ============ STATS ROW ============ */
  .ma-stats-row {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
  }
  .ma-stat-mini {
    background: var(--ma-surface);
    border-radius: 14px;
    padding: 12px 8px;
    text-align: center;
    border: 1px solid var(--ma-border);
    box-shadow: var(--ma-shadow-sm);
    transition: transform 0.15s ease;
  }
  .ma-stat-mini:active { transform: scale(0.96); }
  .ma-stat-mini-icon {
    width: 36px;
    height: 36px;
    border-radius: 11px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto 8px;
  }
  .ma-stat-blue .ma-stat-mini-icon {
    background: linear-gradient(135deg, #dbeafe, #bfdbfe);
    color: var(--ma-primary-dark);
  }
  .ma-stat-green .ma-stat-mini-icon {
    background: linear-gradient(135deg, #d1fae5, #a7f3d0);
    color: var(--ma-success-dark);
  }
  .ma-stat-purple .ma-stat-mini-icon {
    background: linear-gradient(135deg, #ede9fe, #ddd6fe);
    color: var(--ma-purple);
  }
  .ma-stat-mini-value {
    font-size: 20px;
    font-weight: 800;
    color: var(--ma-text);
    line-height: 1;
    letter-spacing: -0.5px;
  }
  .ma-stat-mini-label {
    font-size: 11px;
    color: var(--ma-text-secondary);
    margin-top: 4px;
    font-weight: 700;
  }
  /* ⭐ كرت الإحصائيات الرئيسي */
  .ma-stats-hero {
    background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
    border: 1px solid var(--ma-border);
    border-radius: 20px;
    box-shadow: 0 6px 20px rgba(15, 23, 42, 0.05);
    padding: 16px 14px;
    display: flex;
    align-items: center;
    gap: 6px;
    animation: ma-card-in 0.35s cubic-bezier(0.16, 1, 0.3, 1) both;
  }

  .ma-stats-hero-item {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }

  .ma-stats-hero-icon {
    flex-shrink: 0;
  }

  .ma-stats-hero-icon.blue {
    color: #1d4ed8;
  }

  .ma-stats-hero-icon.green {
    color: #059669;
  }

  .ma-stats-hero-body {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .ma-stats-hero-value {
    font-size: 24px;
    font-weight: 800;
    color: var(--ma-text);
    line-height: 1;
    letter-spacing: -0.5px;
  }

  .ma-stats-hero-label {
    font-size: 11px;
    color: var(--ma-text-secondary);
    font-weight: 700;
    margin-top: 4px;
    white-space: nowrap;
  }

  .ma-stats-hero-divider {
    width: 1px;
    height: 40px;
    background: var(--ma-border);
    flex-shrink: 0;
  }

  /* ============ SEARCH ============ */
  .ma-search-wrapper { position: relative; }
  .ma-search-icon {
    position: absolute;
    right: 14px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--ma-text-muted);
    pointer-events: none;
  }
  .ma-search-input {
    width: 100%;
    height: 46px;
    padding: 0 42px 0 42px;
    border: 1.5px solid var(--ma-border);
    border-radius: 14px;
    background: var(--ma-surface);
    font-size: 14px;
    font-weight: 500;
    color: var(--ma-text);
    text-align: right;
    outline: none;
    transition: all 0.2s ease;
    box-shadow: var(--ma-shadow-sm);
  }
  .ma-search-input::placeholder {
    color: var(--ma-text-muted);
    font-weight: 500;
    text-align: right;
    direction: rtl;
  }
  .ma-search-input:focus {
    border-color: var(--ma-primary);
    box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.12);
  }
  .ma-search-clear {
    position: absolute;
    left: 10px;
    top: 50%;
    transform: translateY(-50%);
    background: var(--ma-border-light);
    border: none;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--ma-text-secondary);
    cursor: pointer;
    transition: all 0.15s;
  }
  .ma-search-clear:active {
    background: var(--ma-danger-light);
    color: var(--ma-danger);
    transform: translateY(-50%) scale(0.9);
  }

  /* ============ SORT / FILTER BAR ============ */
  .ma-sort-filter-bar {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .ma-sf-btn {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 10px 12px;
    background: var(--ma-surface);
    border: 1.5px solid var(--ma-border);
    border-radius: 13px;
    font-size: 13px;
    font-weight: 700;
    color: var(--ma-text-secondary);
    cursor: pointer;
    transition: all 0.2s ease;
    min-height: 44px;
    box-shadow: var(--ma-shadow-sm);
  }
  .ma-sf-btn:active {
    transform: scale(0.97);
    background: var(--ma-primary-light);
  }
  .ma-sf-btn.active {
    background: linear-gradient(135deg, var(--ma-primary-light), var(--ma-primary-subtle));
    border-color: var(--ma-primary);
    color: var(--ma-primary-dark);
  }
  .ma-sf-value {
    margin-inline-start: auto;
    font-size: 12px;
    color: var(--ma-primary-dark);
    display: inline-flex;
    align-items: center;
    gap: 2px;
    font-weight: 700;
  }
  .ma-sf-badge {
    background: var(--ma-primary);
    color: white;
    font-size: 10px;
    font-weight: 800;
    min-width: 20px;
    height: 20px;
    padding: 0 5px;
    border-radius: 10px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-inline-start: auto;
    box-shadow: 0 2px 6px rgba(59, 130, 246, 0.35);
  }

  /* ============ ACTIVE FILTERS ============ */
  .ma-active-filters {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .ma-active-filter-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 7px 12px;
    background: linear-gradient(135deg, var(--ma-primary-light), var(--ma-primary-subtle));
    border: 1px solid var(--ma-primary);
    border-radius: 20px;
    font-size: 12px;
    font-weight: 700;
    color: var(--ma-primary-dark);
    cursor: pointer;
    transition: all 0.15s;
  }
  .ma-active-filter-chip:active {
    transform: scale(0.94);
    background: var(--ma-primary);
    color: white;
  }

  /* ============ ACTIONS ROW ============ */
  .ma-actions-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .ma-action-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 11px 12px;
    background: var(--ma-surface);
    border: 1.5px solid var(--ma-border);
    border-radius: 13px;
    font-size: 13px;
    font-weight: 700;
    color: var(--ma-primary);
    cursor: pointer;
    transition: all 0.2s ease;
    min-height: 44px;
    box-shadow: var(--ma-shadow-sm);
  }
  .ma-action-btn:active:not(:disabled) {
    transform: scale(0.97);
    background: var(--ma-primary-light);
    border-color: var(--ma-primary-subtle);
  }
  .ma-action-btn:disabled { opacity: 0.45; cursor: not-allowed; }
  .ma-action-btn.full {
    grid-column: 1 / -1;
    background: linear-gradient(135deg, var(--ma-primary), var(--ma-primary-dark));
    color: white;
    border-color: var(--ma-primary-dark);
    box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);
  }
  .ma-action-btn.full:active:not(:disabled) {
    transform: scale(0.97);
    box-shadow: 0 2px 6px rgba(37, 99, 235, 0.4);
  }

  /* ============ LIST HEADING (NEW) ============ */
  .ma-list-heading {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 4px 4px 0;
    margin-top: 4px;
  }
  .ma-list-heading-copy {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .ma-list-heading-title {
    font-size: 14px;
    font-weight: 800;
    color: var(--ma-text);
    letter-spacing: -0.2px;
  }
  .ma-list-heading-sub {
    font-size: 11.5px;
    color: var(--ma-text-secondary);
    font-weight: 600;
  }
  .ma-list-count {
    font-size: 11px;
    font-weight: 800;
    color: var(--ma-primary-dark);
    background: linear-gradient(135deg, var(--ma-primary-light), var(--ma-primary-subtle));
    padding: 4px 10px;
    border-radius: 10px;
    border: 1px solid var(--ma-primary-subtle);
  }

  /* ============ STUDENT CARD ============ */
  .ma-student-card {
    background: var(--ma-surface);
    border-radius: 16px;
    padding: 14px;
    border: 1px solid var(--ma-border);
    box-shadow: var(--ma-shadow-sm);
    transition: all 0.2s ease;
    animation: ma-card-in 0.35s cubic-bezier(0.16, 1, 0.3, 1) both;
  }
  .ma-student-card:active {
    transform: scale(0.99);
    box-shadow: var(--ma-shadow-md);
  }
  .ma-student-card.is-comfortable {
    padding: 18px;
    gap: 12px;
  }
  .ma-student-card.is-comfortable .ma-student-avatar {
    width: 52px;
    height: 52px;
    font-size: 21px;
  }
  .ma-student-card.is-comfortable .ma-student-name {
    font-size: 16px;
    margin-bottom: 6px;
  }
  .ma-student-header {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 10px;
  }
  .ma-student-card.is-comfortable .ma-student-header {
    margin-bottom: 14px;
  }
  .ma-student-avatar {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: linear-gradient(135deg, #dbeafe, #bfdbfe);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 18px;
    font-weight: 800;
    color: var(--ma-primary-dark);
    flex-shrink: 0;
    box-shadow: 0 2px 8px rgba(59, 130, 246, 0.15);
  }
  .ma-student-info {
    flex: 1;
    min-width: 0;
  }
  .ma-student-name {
    font-size: 10px;
    font-weight: 700;
    color: var(--ma-text);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    margin-bottom: 5px;
    letter-spacing: -0.2px;
  }
  .ma-student-meta {
    display: flex;
    gap: 8px;
    align-items: center;
    justify-content: center;
    flex-wrap: nowrap;
    overflow: hidden;
    min-width: 0;
  }
  .ma-meta-item {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    font-size: 11px;
    font-weight: 600;
    color: var(--ma-text-secondary);
    white-space: nowrap;
    flex-shrink: 0;
    line-height: 1.2;
  }

  .ma-meta-branch {
    color: var(--ma-primary-dark);
    font-weight: 700;
  }

  .ma-meta-school {
    flex-shrink: 1;
    min-width: 0;
    overflow: hidden;
  }

  .ma-meta-school-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 100%;
  }

  .ma-meta-phone {
    color: var(--ma-text);
    font-weight: 700;
  }
  .ma-student-meta.with-phone {
    gap: 4px;
  }

  .ma-student-meta.with-phone .ma-meta-item {
    font-size: 9.5px;
    gap: 1px;
  }

  .ma-student-meta.with-phone .ma-meta-item svg {
    width: 9px;
    height: 9px;
  }
  .ma-branch-tag {
    font-size: 10.5px;
    font-weight: 700;
    padding: 2px 8px;
    background: linear-gradient(135deg, var(--ma-primary-light), var(--ma-primary-subtle));
    color: var(--ma-primary-dark);
    border-radius: 7px;
    border: 1px solid var(--ma-primary-subtle);
  }
  .ma-school-text {
    font-size: 11px;
    color: var(--ma-text-secondary);
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 150px;
  }
  .ma-student-phone-inline {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    font-size: 11px;
    color: var(--ma-text-secondary);
    background: var(--ma-border-light);
    padding: 2px 6px;
    border-radius: 6px;
    font-weight: 700;
  }
  .ma-student-phone-inline b {
    font-weight: 800;
    color: var(--ma-text);
  }
  .ma-student-more {
    width: 36px;
    height: 36px;
    background: transparent;
    border: none;
    color: var(--ma-text-secondary);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 10px;
    transition: all 0.15s;
    flex-shrink: 0;
  }
  .ma-student-more:active {
    background: var(--ma-border-light);
    transform: scale(0.92);
  }

  /* ============ STUDENT ACTIONS (NEW) ============ */
  .ma-student-actions {
    display: flex;
    gap: 8px;
    margin-top: 10px;
  }
  .ma-student-card.is-comfortable .ma-student-actions {
    margin-top: 14px;
  }
  .ma-activate-btn {
    flex: 1;
    height: 40px;
    background: linear-gradient(135deg, var(--ma-primary), var(--ma-primary-dark));
    border: none;
    border-radius: 11px;
    color: white;
    font-size: 13px;
    font-weight: 800;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    cursor: pointer;
    transition: all 0.2s ease;
    box-shadow: 0 3px 10px rgba(59, 130, 246, 0.25);
  }
  .ma-activate-btn:active:not(:disabled) {
    transform: scale(0.97);
    box-shadow: 0 1px 4px rgba(59, 130, 246, 0.4);
  }
  .ma-activate-btn:disabled { opacity: 0.45; cursor: not-allowed; box-shadow: none; }
  .ma-activated-badge {
    flex: 1;
    height: 40px;
    background: linear-gradient(135deg, var(--ma-success-light), #a7f3d0);
    border: 1px solid var(--ma-success);
    border-radius: 11px;
    color: var(--ma-success-dark);
    font-size: 13px;
    font-weight: 800;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
  }

  /* ============ LOAD MORE (NEW) ============ */
  /* ⭐ زر "عرض المزيد" — حديث */
  .ma-load-more {
    width: 100%;
    height: 50px;
    background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
    border: 1.5px solid var(--ma-primary-subtle);
    border-radius: 999px;
    color: var(--ma-primary-dark);
    font-size: 14px;
    font-weight: 800;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    cursor: pointer;
    transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
    box-shadow: 0 3px 12px rgba(37, 99, 235, 0.1);
    margin-top: 8px;
    position: relative;
    overflow: hidden;
  }

  .ma-load-more::before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(135deg, var(--ma-primary) 0%, var(--ma-primary-dark) 100%);
    opacity: 0;
    transition: opacity 0.25s ease;
  }

  .ma-load-more > * {
    position: relative;
    z-index: 1;
  }

  .ma-load-more:active::before {
    opacity: 1;
  }

  .ma-load-more:active {
    transform: scale(0.98);
    color: #ffffff;
    border-color: var(--ma-primary-dark);
    box-shadow: 0 2px 8px rgba(37, 99, 235, 0.3);
  }

  .ma-load-more-count {
    background: var(--ma-primary-light);
    color: var(--ma-primary-dark);
    font-size: 11px;
    padding: 3px 10px;
    border-radius: 8px;
    font-weight: 800;
    border: 1px solid var(--ma-primary-subtle);
    transition: all 0.25s ease;
  }

  .ma-load-more:active .ma-load-more-count {
    background: rgba(255, 255, 255, 0.25);
    color: #ffffff;
    border-color: transparent;
  }

  /* ============ SKELETON ============ */
  .ma-skeleton { opacity: 0.6; }
  .ma-skeleton-row { display: flex; gap: 12px; margin-bottom: 12px; }
  .ma-skeleton-circle {
    width: 44px; height: 44px; border-radius: 12px;
    background: linear-gradient(90deg, #f1f5f9, #e2e8f0, #f1f5f9);
    background-size: 200% 100%;
    animation: ma-shimmer 1.5s infinite;
  }
  .ma-skeleton-lines { flex: 1; }
  .ma-skeleton-line {
    height: 12px; border-radius: 6px;
    background: linear-gradient(90deg, #f1f5f9, #e2e8f0, #f1f5f9);
    background-size: 200% 100%;
    animation: ma-shimmer 1.5s infinite;
    margin-bottom: 8px;
  }
  .w-60 { width: 60%; }
  .w-40 { width: 40%; }
  .w-80 { width: 80%; }
  .ma-skeleton-btn {
    height: 44px; border-radius: 12px;
    background: linear-gradient(90deg, #f1f5f9, #e2e8f0, #f1f5f9);
    background-size: 200% 100%;
    animation: ma-shimmer 1.5s infinite;
  }

  /* ============ EMPTY ============ */
  .ma-empty {
    text-align: center;
    padding: 40px 20px;
    color: var(--ma-text-secondary);
    animation: ma-fade-in 0.3s ease-out;
  }
  .ma-empty-icon {
    width: 72px;
    height: 72px;
    border-radius: 20px;
    background: linear-gradient(135deg, var(--ma-border-light), var(--ma-border));
    color: var(--ma-text-muted);
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto 14px;
  }
  .ma-empty-title {
    font-size: 16px;
    font-weight: 800;
    color: var(--ma-text);
    margin-bottom: 6px;
  }
  .ma-empty-sub {
    font-size: 13px;
    color: var(--ma-text-muted);
    font-weight: 500;
    line-height: 1.5;
  }

  /* ============ TESTS TAB ============ */
  .ma-test-card {
    background: var(--ma-surface);
    border-radius: 16px;
    padding: 16px;
    border: 1px solid var(--ma-border);
    text-align: right;
    cursor: pointer;
    transition: all 0.2s ease;
    box-shadow: var(--ma-shadow-sm);
    display: block;
    width: 100%;
    animation: ma-card-in 0.35s cubic-bezier(0.16, 1, 0.3, 1) both;
  }
  .ma-test-card:active {
    transform: scale(0.98);
    background: var(--ma-primary-light);
    border-color: var(--ma-primary-subtle);
  }
  .ma-test-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
  }
  .ma-test-number {
    font-size: 12px;
    font-weight: 700;
    color: var(--ma-text-muted);
  }
  .ma-status-open {
    padding: 4px 10px;
    border-radius: 10px;
    background: linear-gradient(135deg, var(--ma-success-light), #a7f3d0);
    color: var(--ma-success-dark);
    font-size: 11px;
    font-weight: 800;
  }
  .ma-status-closed {
    padding: 4px 10px;
    border-radius: 10px;
    background: var(--ma-border-light);
    color: var(--ma-text-secondary);
    font-size: 11px;
    font-weight: 800;
  }
  .ma-test-title {
    font-size: 16px;
    font-weight: 800;
    color: var(--ma-text);
    margin-bottom: 10px;
    line-height: 1.35;
    letter-spacing: -0.3px;
  }
  .ma-test-stats {
    display: flex;
    gap: 12px;
    font-size: 12px;
    color: var(--ma-text-secondary);
    font-weight: 700;
    margin-bottom: 8px;
    flex-wrap: wrap;
  }
  .ma-test-stats span {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  .ma-test-date {
    font-size: 11px;
    color: var(--ma-text-muted);
    font-weight: 600;
  }

  /* ============ DETAIL VIEW ============ */
  .ma-detail-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
  }
.ma-back-btn,
.ma-delete-btn {
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  user-select: none;
  flex-shrink: 0;
}

.ma-back-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 44px;
  padding: 8px 14px;
  background: var(--ma-surface);
  color: var(--ma-text);
  border: 1px solid var(--ma-border);
  border-radius: 12px;
  font-size: 14px;
  font-weight: 700;
  line-height: 1;
  cursor: pointer;
  box-shadow: var(--ma-shadow-sm);
  transition:
    background-color 0.14s ease,
    border-color 0.14s ease,
    transform 0.12s cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 0.14s ease;
}

.ma-back-btn svg,
.ma-back-btn i {
  flex-shrink: 0;
  transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1);
}

.ma-back-btn:active:not(:disabled) {
  background: var(--ma-primary-light);
  border-color: var(--ma-primary, var(--ma-border));
  transform: scale(0.96);
  box-shadow: none;
}

.ma-back-btn:focus-visible {
  outline: 2px solid var(--ma-primary, currentColor);
  outline-offset: 2px;
}

.ma-back-btn:disabled,
.ma-back-btn[aria-disabled="true"] {
  opacity: 0.5;
  cursor: not-allowed;
  pointer-events: none;
  box-shadow: none;
}

.ma-delete-btn {
  width: 44px;
  height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--ma-danger-light);
  color: var(--ma-danger-dark);
  border: 1px solid var(--ma-danger);
  border-radius: 12px;
  cursor: pointer;
  box-shadow: var(--ma-shadow-sm);
  transition:
    background-color 0.14s ease,
    border-color 0.14s ease,
    color 0.14s ease,
    transform 0.12s cubic-bezier(0.22, 1, 0.36, 1),
    box-shadow 0.14s ease;
}

.ma-delete-btn svg,
.ma-delete-btn i {
  flex-shrink: 0;
  transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1);
}

.ma-delete-btn:active:not(:disabled) {
  background: var(--ma-danger);
  border-color: var(--ma-danger-dark);
  color: #fff;
  transform: scale(0.93);
  box-shadow: none;
}

.ma-delete-btn:focus-visible {
  outline: 2px solid var(--ma-danger);
  outline-offset: 2px;
}

.ma-delete-btn:disabled,
.ma-delete-btn[aria-disabled="true"] {
  opacity: 0.48;
  cursor: not-allowed;
  pointer-events: none;
  box-shadow: none;
}

.ma-detail-title-card {
min-width: 0;
    background: var(--ma-surface);
    border: 1px solid var(--ma-border);
    border-radius: 16px;
    padding: 16px;
    box-shadow: var(--ma-shadow-sm);
    text-align: center;
}

/* Hover للأجهزة اللي بتدعم مؤشر دقيق فقط */
@media (hover: hover) and (pointer: fine) {
  .ma-back-btn:hover:not(:disabled) {
    background: var(--ma-primary-light);
    border-color: var(--ma-primary, var(--ma-border));
  }

  .ma-back-btn:hover:not(:disabled) svg,
  .ma-back-btn:hover:not(:disabled) i {
    transform: translateX(3px);
  }

  [dir="ltr"] .ma-back-btn:hover:not(:disabled) svg,
  [dir="ltr"] .ma-back-btn:hover:not(:disabled) i {
    transform: translateX(-3px);
  }

  .ma-delete-btn:hover:not(:disabled) {
    box-shadow: var(--ma-shadow-sm), 0 6px 14px rgba(0, 0, 0, 0.1);
  }

  .ma-delete-btn:hover:not(:disabled) svg,
  .ma-delete-btn:hover:not(:disabled) i {
    transform: scale(1.06) rotate(-4deg);
  }
}

/* دعم color-mix فقط لو الـ WebView بيدعمه */
@supports (background: color-mix(in srgb, red 50%, white)) {
  .ma-detail-title-card {
    background: linear-gradient(
      145deg,
      var(--ma-surface),
      color-mix(in srgb, var(--ma-surface) 92%, var(--ma-border))
    );
  }

  @media (hover: hover) and (pointer: fine) {
    .ma-back-btn:hover:not(:disabled) {
      background: color-mix(in srgb, var(--ma-surface) 88%, var(--ma-primary-light));
    }
  }
}
  .ma-detail-title {
font-size: 17px;
    font-weight: 800;
    color: var(--ma-text);
    margin-bottom: 8px;
    letter-spacing: -0.3px;
    text-align: center;
  }
  .ma-detail-meta {
display: flex;
    gap: 14px;
    font-size: 13px;
    color: var(--ma-text-secondary);
    font-weight: 700;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
  }
  .ma-detail-meta span {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  /* ============ RESULT CARD ============ */
  .ma-result-card {
    background: var(--ma-surface);
    border: 1px solid var(--ma-border);
    border-radius: 16px;
    padding: 14px;
    box-shadow: var(--ma-shadow-sm);
    animation: ma-card-in 0.35s cubic-bezier(0.16, 1, 0.3, 1) both;
text-align: center
  }
  .ma-result-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
    gap: 8px;
    text-align: right;
  }
  .ma-result-name {
    font-size: 15px;
    font-weight: 800;
    color: var(--ma-text);
    flex: 1;
    min-width: 0;
    text-align: right;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    letter-spacing: -0.2px;
  }
  .ma-result-score {
    padding: 4px 12px;
    border-radius: 10px;
    font-size: 14px;
    font-weight: 800;
    letter-spacing: 0.3px;
  }
  .ma-result-score.pass {
    background: linear-gradient(135deg, var(--ma-success-light), #a7f3d0);
    color: var(--ma-success-dark);
  }
  .ma-result-score.fail {
    background: linear-gradient(135deg, var(--ma-danger-light), #fecaca);
    color: var(--ma-danger-dark);
  }
  .ma-result-meta {
    display: flex;
    gap: 6px;
    align-items: center;
    justify-content: flex-start;
    margin-bottom: 12px;
    flex-wrap: wrap;
    text-align: right;
  }
  .ma-result-footer {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .ma-progress-bar {
    flex: 1;
    height: 6px;
    background: var(--ma-border-light);
    border-radius: 3px;
    overflow: hidden;
  }
  .ma-progress-fill {
    height: 100%;
    border-radius: 3px;
    transition: width 0.5s;
  }
  .ma-progress-fill.pass { background: var(--ma-success); }
  .ma-progress-fill.fail { background: var(--ma-danger); }
  .ma-result-percent {
    font-size: 13px;
    font-weight: 800;
    color: var(--ma-text);
  }
  .ma-result-status {
    padding: 3px 8px;
    border-radius: 8px;
    font-size: 11px;
    font-weight: 800;
  }
  .ma-result-status.done {
    background: var(--ma-success-light);
    color: var(--ma-success-dark);
  }
  .ma-result-status.pending {
    background: var(--ma-warning-light);
    color: #92400e;
  }

  /* ============ STATS CARD ============ */
  .ma-stats-card {
    background: var(--ma-surface);
    border-radius: 16px;
    padding: 16px;
    border: 1px solid var(--ma-border);
    box-shadow: var(--ma-shadow-sm);
  }
  .ma-stats-card-title {
    font-size: 15px;
    font-weight: 800;
    color: var(--ma-text);
    margin-bottom: 14px;
    letter-spacing: -0.2px;
  }
  .ma-stats-big {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }
  .ma-stats-big-item {
    text-align: center;
    padding: 12px;
    background: linear-gradient(135deg, var(--ma-bg), var(--ma-border-light));
    border-radius: 12px;
    color: var(--ma-primary-dark);
    border: 1px solid var(--ma-border);
  }
  .ma-stats-big-value {
    font-size: 22px;
    font-weight: 800;
    color: var(--ma-text);
    margin-top: 4px;
    line-height: 1;
    letter-spacing: -0.5px;
  }
  .ma-stats-big-label {
    font-size: 12px;
    color: var(--ma-text-secondary);
    margin-top: 4px;
    font-weight: 700;
  }
  .ma-bar-chart {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .ma-bar-item {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .ma-bar-label {
    display: flex;
    justify-content: space-between;
    font-size: 13px;
    font-weight: 700;
    color: var(--ma-text);
  }
  .ma-bar-value {
    color: var(--ma-primary-dark);
    font-weight: 800;
  }
  .ma-bar-track {
    height: 8px;
    background: var(--ma-border-light);
    border-radius: 4px;
    overflow: hidden;
  }
  .ma-bar-fill {
    height: 100%;
    border-radius: 4px;
    transition: width 0.5s ease;
  }
  .bar-blue { background: var(--ma-primary); }
  .bar-green { background: var(--ma-success); }
  .bar-purple { background: var(--ma-purple); }
  .bar-gray { background: var(--ma-text-muted); }

  /* ============ SETTINGS TAB (NEW) ============ */
  .ma-settings-tab {
    gap: 14px;
  }
  .ma-profile-card {
    background: linear-gradient(135deg, var(--ma-surface) 0%, #f8fafc 100%);
    border-radius: 20px;
    padding: 28px 24px;
    text-align: center;
    border: 1px solid var(--ma-border);
    box-shadow: var(--ma-shadow-md);
  }
.ma-result-grade {
    font-size: 11.5px;
    font-weight: 800;
    line-height: 1;
    padding: 4px 10px;
    border-radius: 8px;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .ma-result-grade.pass {
    background: var(--ma-success-light);
    color: var(--ma-success-dark);
  }
  .ma-result-grade.fail {
    background: var(--ma-danger-light);
    color: var(--ma-danger-dark);
  }
  .ma-profile-avatar {
    width: 80px;
    height: 80px;
    border-radius: 50%;
    background: linear-gradient(135deg, var(--ma-primary), var(--ma-primary-dark));
    color: white;
    font-size: 32px;
    font-weight: 800;
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto 14px;
    box-shadow: 0 8px 20px rgba(37, 99, 235, 0.3);
  }
  .ma-profile-name {
    font-size: 18px;
    font-weight: 800;
    color: var(--ma-text);
    margin-bottom: 4px;
    letter-spacing: -0.3px;
  }
  .ma-profile-role {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 12px;
    color: var(--ma-primary-dark);
    background: var(--ma-primary-light);
    padding: 4px 10px;
    border-radius: 10px;
    font-weight: 700;
  }
  .ma-profile-edit-btn {
    margin-top: 12px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 9px 16px;
    background: var(--ma-primary-light);
    color: var(--ma-primary-dark);
    border: 1px solid var(--ma-primary-subtle);
    border-radius: 10px;
    font-family: inherit;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .ma-profile-edit-btn:active {
    transform: scale(0.97);
    background: var(--ma-primary);
    color: white;
    border-color: var(--ma-primary-dark);
  }

  .ma-edit-hint {
    font-size: 10.5px;
    color: var(--ma-text-muted);
    font-weight: 500;
    margin-top: 4px;
    line-height: 1.4;
  }

  /* Settings Group */
  .ma-settings-group {
    background: var(--ma-surface);
    border-radius: 16px;
    border: 1px solid var(--ma-border);
    padding: 16px;
    box-shadow: var(--ma-shadow-sm);
    display: flex;
    flex-direction: column;
    gap: 14px;
  }
  .ma-settings-group-heading {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .ma-settings-group-icon {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    
    color: var(--ma-primary-dark);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .ma-settings-group-title {
    font-size: 14px;
    font-weight: 800;
    color: var(--ma-text);
    line-height: 1.2;
    margin-bottom: 2px;
  }
  .ma-settings-group-sub {
    font-size: 12px;
    color: var(--ma-text-secondary);
    font-weight: 500;
    line-height: 1.4;
  }

  /* Settings Control */
  .ma-settings-control {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px;
    background: var(--ma-bg);
    border-radius: 12px;
    border: 1px solid var(--ma-border-light);
  }
  .ma-settings-control-copy {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .ma-settings-item-title {
    font-size: 13.5px;
    font-weight: 700;
    color: var(--ma-text);
    line-height: 1.3;
  }
  .ma-settings-item-sub {
    font-size: 11.5px;
    color: var(--ma-text-secondary);
    font-weight: 500;
    line-height: 1.4;
  }
  .ma-settings-divider {
    height: 1px;
    background: var(--ma-border-light);
    margin: 4px 0;
  }

  /* Segmented Control */
  .ma-segmented-control {
    display: grid;
    grid-template-columns: 1fr 1fr;
    background: var(--ma-border-light);
    padding: 3px;
    border-radius: 11px;
    gap: 3px;
  }
  .ma-segmented-control button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    padding: 9px 12px;
    background: transparent;
    border: none;
    border-radius: 8px;
    font-size: 12.5px;
    font-weight: 700;
    color: var(--ma-text-secondary);
    cursor: pointer;
    transition: all 0.2s ease;
    min-height: 38px;
  }
  .ma-segmented-control button:active { transform: scale(0.97); }
  .ma-segmented-control button.active {
    background: var(--ma-surface);
    color: var(--ma-primary-dark);
    box-shadow: var(--ma-shadow-sm);
  }

  /* Page Size Options */
  .ma-page-size-options {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 6px;
  }
  .ma-page-size-options button {
    height: 40px;
    background: var(--ma-surface);
    border: 1.5px solid var(--ma-border);
    border-radius: 10px;
    font-size: 14px;
    font-weight: 800;
    color: var(--ma-text-secondary);
    cursor: pointer;
    transition: all 0.15s;
  }
  .ma-page-size-options button:active { transform: scale(0.95); }
  .ma-page-size-options button.active {
    background: linear-gradient(135deg, var(--ma-primary), var(--ma-primary-dark));
    border-color: var(--ma-primary-dark);
    color: white;
    box-shadow: 0 3px 10px rgba(37, 99, 235, 0.3);
  }

  /* Toggle Row (NEW) */
  .ma-toggle-row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px;
    background: var(--ma-bg);
    border: 1px solid var(--ma-border-light);
    border-radius: 12px;
    cursor: pointer;
    transition: all 0.15s;
    text-align: right;
    width: 100%;
    min-height: 56px;
  }
  .ma-toggle-row:active { background: var(--ma-border-light); }
  .ma-toggle-row.is-on {
    background: linear-gradient(135deg, var(--ma-primary-light), #f0f9ff);
    border-color: var(--ma-primary-subtle);
  }
  .ma-toggle-icon {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: var(--ma-primary-light);
    color: var(--ma-primary-dark);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .ma-toggle-row.is-on .ma-toggle-icon {
    background: var(--ma-primary);
    color: white;
  }
  .ma-toggle-copy {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .ma-toggle-title {
    font-size: 13.5px;
    font-weight: 700;
    color: var(--ma-text);
    line-height: 1.3;
  }
  .ma-toggle-description {
    font-size: 11.5px;
    color: var(--ma-text-secondary);
    font-weight: 500;
    line-height: 1.4;
  }
  .ma-switch {
    width: 44px;
    height: 26px;
    background: var(--ma-border);
    border-radius: 13px;
    position: relative;
    transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
    flex-shrink: 0;
  }
  .ma-switch span {
    position: absolute;
    top: 3px;
    right: 3px;
    width: 20px;
    height: 20px;
    background: white;
    border-radius: 50%;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.15);
    transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .ma-toggle-row.is-on .ma-switch {
    background: var(--ma-success);
  }
  .ma-toggle-row.is-on .ma-switch span {
    right: calc(100% - 23px);
  }

  /* Settings Action */
  .ma-settings-action {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px;
    background: var(--ma-bg);
    border: 1px solid var(--ma-border-light);
    border-radius: 12px;
    cursor: pointer;
    transition: all 0.15s;
    text-align: right;
    width: 100%;
    color: var(--ma-text);
    min-height: 56px;
  }
  .ma-settings-action:active:not(:disabled) {
    background: var(--ma-border-light);
    transform: scale(0.98);
  }
  .ma-settings-action:disabled { opacity: 0.5; cursor: not-allowed; }
  .ma-settings-action-icon {
    width: 36px;
    height: 36px;
    color: var(--ma-primary-dark);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .ma-settings-action-copy {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .ma-settings-about {
    cursor: default;
  }
  .ma-settings-about:active { transform: none; background: var(--ma-bg); }

  /* Settings Footer */
  .ma-settings-footer {
    text-align: center;
    font-size: 11px;
    color: var(--ma-text-muted);
    padding: 8px;
    font-weight: 600;
  }

  /* Logout */
  .ma-logout-btn {
    width: 100%;
    height: 52px;
    background: linear-gradient(135deg, var(--ma-danger-light), #fecaca);
    border: 1px solid var(--ma-danger);
    border-radius: 14px;
    color: var(--ma-danger-dark);
    font-size: 15px;
    font-weight: 800;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    cursor: pointer;
    transition: all 0.2s ease;
  }
  .ma-logout-btn:active {
    transform: scale(0.97);
    background: var(--ma-danger);
    color: white;
  }

  /* ============ BOTTOM NAV ============ */
  .ma-bottom-nav {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: saturate(180%) blur(20px);
    -webkit-backdrop-filter: saturate(180%) blur(20px);
    border-top: 1px solid var(--ma-border-light);
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    padding: 6px 8px calc(6px + var(--ma-safe-bottom));
    z-index: 40;
    box-shadow: 0 -4px 16px rgba(15, 23, 42, 0.06);
  }
  .ma-nav-item {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    padding: 6px 4px;
    background: transparent;
    border: none;
    cursor: pointer;
    color: var(--ma-text-muted);
    transition: color 0.2s;
    min-height: 52px;
    -webkit-tap-highlight-color: transparent;
  }
  .ma-nav-item.active {
    color: var(--ma-primary-dark);
  }
  .ma-nav-icon-wrapper {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 42px;
    height: 28px;
    border-radius: 10px;
    transition: background 0.2s, transform 0.2s;
  }
  .ma-nav-item.active .ma-nav-icon-wrapper {
    background: linear-gradient(135deg, var(--ma-primary-light), var(--ma-primary-subtle));
    transform: translateY(-1px);
  }
  .ma-nav-badge {
    position: absolute;
    top: -3px;
    right: -6px;
    background: var(--ma-danger);
    color: white;
    font-size: 9px;
    font-weight: 800;
    min-width: 16px;
    height: 16px;
    padding: 0 4px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 2px 4px rgba(239, 68, 68, 0.4);
  }
  .ma-nav-label {
    font-size: 10.5px;
    font-weight: 700;
  }

  /* ============ SHEETS ============ */
  .ma-sheet-overlay {
    position: fixed;
    inset: 0;
    background: rgba(15, 23, 42, 0.55);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    z-index: 9999;
    display: flex;
    align-items: flex-end;
    animation: ma-fade-in-overlay 0.2s ease-out;
  }
  .ma-sheet {
    width: 100%;
    background: var(--ma-surface);
    border-top-left-radius: 24px;
    border-top-right-radius: 24px;
    padding: 8px 16px calc(16px + var(--ma-safe-bottom));
    max-height: 88vh;
    overflow-y: auto;
    animation: ma-slide-up 0.32s cubic-bezier(0.16, 1, 0.3, 1);
    box-shadow: 0 -10px 40px rgba(15, 23, 42, 0.2);
  }
  .ma-sheet-handle {
    width: 40px;
    height: 4px;
    background: var(--ma-border);
    border-radius: 2px;
    margin: 4px auto 12px;
  }
  .ma-sheet-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
  }
  .ma-sheet-title {
    font-size: 18px;
    font-weight: 800;
    color: var(--ma-text);
    margin: 0;
    letter-spacing: -0.3px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    flex: 1;
  }
  .ma-sheet-close {
    width: 38px;
    height: 38px;
    background: var(--ma-border-light);
    border: none;
    border-radius: 11px;
    color: var(--ma-text-secondary);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.15s;
    flex-shrink: 0;
  }
  .ma-sheet-close:active {
    background: var(--ma-danger-light);
    color: var(--ma-danger);
    transform: scale(0.92);
  }
  .ma-sheet-body {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .ma-sheet-list {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .ma-sheet-list-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px;
    background: transparent;
    border: 1.5px solid transparent;
    border-radius: 13px;
    cursor: pointer;
    transition: all 0.15s;
    min-height: 52px;
    text-align: right;
  }
  .ma-sheet-list-item:active {
    background: var(--ma-border-light);
    transform: scale(0.98);
  }
  .ma-sheet-list-item.active {
    background: linear-gradient(135deg, var(--ma-primary-light), var(--ma-primary-subtle));
    border-color: var(--ma-primary);
  }
  .ma-sheet-list-item.danger { color: var(--ma-danger-dark); }
  .ma-sheet-item-left {
    display: flex;
    align-items: center;
    gap: 12px;
    flex: 1;
    font-size: 15px;
    font-weight: 700;
    color: var(--ma-text);
  }
  .ma-sheet-list-item.danger .ma-sheet-item-left { color: var(--ma-danger-dark); }
  .ma-sheet-item-icon {
    width: 38px;
    height: 38px;
    border-radius: 50%;
    background: var(--ma-primary-light);
    color: var(--ma-primary-dark);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }
  .ma-sheet-item-icon.danger {
    background: var(--ma-danger-light);
    color: var(--ma-danger);
  }
  .ma-sheet-item-right {
    color: var(--ma-primary-dark);
    display: flex;
    align-items: center;
  }
  .ma-sheet-hint {
    font-size: 12px;
    color: var(--ma-text-muted);
    text-align: center;
    padding: 8px;
    font-weight: 600;
  }
  .ma-sheet-actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-top: 8px;
  }
  .ma-btn-primary, .ma-btn-secondary, .ma-btn-danger {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 48px;
    border-radius: 12px;
    font-size: 15px;
    font-weight: 800;
    cursor: pointer;
    transition: all 0.15s;
    border: none;
    font-family: inherit;
  }
  .ma-btn-primary {
    background: linear-gradient(135deg, var(--ma-primary), var(--ma-primary-dark));
    color: white;
    box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);
  }
  .ma-btn-primary:active:not(:disabled) {
    transform: scale(0.97);
    box-shadow: 0 2px 6px rgba(37, 99, 235, 0.4);
  }
  .ma-btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
  .ma-btn-secondary {
    background: var(--ma-surface);
    border: 1.5px solid var(--ma-border);
    color: var(--ma-text-secondary);
  }
  .ma-btn-secondary:active:not(:disabled) {
    transform: scale(0.97);
    background: var(--ma-border-light);
  }
  .ma-btn-secondary:disabled { opacity: 0.5; cursor: not-allowed; }
  .ma-btn-danger {
    background: linear-gradient(135deg, var(--ma-danger), var(--ma-danger-dark));
    color: white;
    box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
  }
  .ma-btn-danger:active:not(:disabled) {
    transform: scale(0.97);
    box-shadow: 0 2px 6px rgba(239, 68, 68, 0.4);
  }
  .ma-btn-danger:disabled { opacity: 0.5; cursor: not-allowed; }

  /* ============ FILTER SECTION ============ */
  .ma-filter-section {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .ma-filter-section-heading {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
    margin-bottom: 2px;
  }
  .ma-filter-label {
    font-size: 13px;
    font-weight: 800;
    color: var(--ma-text);
  }
  .ma-filter-section-hint {
    font-size: 10.5px;
    color: var(--ma-text-muted);
    font-weight: 600;
  }
  .ma-filter-switch-list {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .ma-toggle-row.is-compact {
    min-height: 48px;
    padding: 10px 12px;
  }
  .ma-toggle-row.is-compact .ma-toggle-icon {
    width: 30px;
    height: 30px;
  }
  .ma-toggle-row.is-compact .ma-toggle-title {
    font-size: 13px;
  }
  .ma-toggle-row.is-compact .ma-toggle-description {
    font-size: 11px;
  }
  .ma-chip-row {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .ma-chip {
    padding: 8px 14px;
    background: var(--ma-surface);
    border: 1.5px solid var(--ma-border);
    border-radius: 20px;
    font-size: 13px;
    font-weight: 700;
    color: var(--ma-text-secondary);
    cursor: pointer;
    transition: all 0.2s ease;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-height: 40px;
  }
  .ma-chip:active { transform: scale(0.94); }
  .ma-chip.active {
    background: linear-gradient(135deg, var(--ma-primary), var(--ma-primary-dark));
    border-color: var(--ma-primary-dark);
    color: white;
    box-shadow: 0 3px 10px rgba(37, 99, 235, 0.3);
  }

  /* ============ ACTIVATE SHEET ============ */
  .ma-activate-info {
    text-align: center;
    padding: 8px;
  }
  .ma-activate-icon {
    width: 68px;
    height: 68px;
    border-radius: 20px;
    background: linear-gradient(135deg, var(--ma-primary-light), var(--ma-primary-subtle));
    color: var(--ma-primary-dark);
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto 14px;
    box-shadow: 0 8px 20px rgba(59, 130, 246, 0.15);
  }
  .ma-activate-count {
    font-size: 20px;
    font-weight: 800;
    color: var(--ma-text);
    margin-bottom: 4px;
  }
  .ma-activate-count strong {
    color: var(--ma-primary-dark);
    font-size: 32px;
    margin: 0 4px;
  }
  .ma-activate-sub {
    font-size: 13px;
    color: var(--ma-text-secondary);
    margin-bottom: 14px;
    font-weight: 600;
  }
  .ma-activate-test-name {
    font-size: 15px;
    font-weight: 800;
    color: var(--ma-text);
    margin-bottom: 10px;
    padding: 12px;
    background: var(--ma-bg);
    border-radius: 12px;
    border: 1px solid var(--ma-border);
  }
  .ma-activate-meta {
    display: flex;
    gap: 10px;
    justify-content: center;
    font-size: 12px;
    color: var(--ma-text-secondary);
    font-weight: 700;
    flex-wrap: wrap;
  }

  /* ============ EDIT SHEET ============ */
  .ma-edit-body {
    padding: 4px 0;
    direction: rtl;
    text-align: right;
  }
  .ma-edit-label {
    font-size: 12px;
    font-weight: 800;
    color: var(--ma-text-secondary);
    margin-bottom: 6px;
    text-align: right;
  }
  .ma-edit-current {
    font-size: 14px;
    color: var(--ma-text);
    padding: 12px;
    background: var(--ma-bg);
    border-radius: 11px;
    font-weight: 700;
    border: 1px solid var(--ma-border);
    text-align: right;
    direction: rtl;
  }
  .ma-edit-input {
    width: 100%;
    height: 48px;
    padding: 0 14px;
    border: 1.5px solid var(--ma-border);
    border-radius: 12px;
    background: var(--ma-surface);
    font-size: 15px;
    font-weight: 600;
    color: var(--ma-text);
    text-align: right;
    direction: rtl;
    outline: none;
    transition: all 0.2s ease;
  }
  .ma-edit-input:focus {
    border-color: var(--ma-primary);
    box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.12);
  }


  /* ============ DELETE SHEET ============ */
  .ma-delete-body { text-align: center; padding: 4px 0; }
  .ma-delete-icon {
    width: 68px;
    height: 68px;
    border-radius: 20px;
    background: linear-gradient(135deg, var(--ma-danger-light), #fecaca);
    color: var(--ma-danger-dark);
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto 16px;
    box-shadow: 0 8px 20px rgba(239, 68, 68, 0.15);
  }
  .ma-delete-title {
    font-size: 18px;
    font-weight: 800;
    color: var(--ma-text);
    margin: 0 0 8px;
    letter-spacing: -0.3px;
  }
  .ma-delete-msg {
    font-size: 14px;
    color: var(--ma-text-secondary);
    line-height: 1.7;
    margin: 0;
    font-weight: 500;
  }

  /* ============ RESPONSIVE ============ */
  @media (max-width: 380px) {
    .ma-main { padding-left: 12px; padding-right: 12px; }
    .ma-topbar { padding-left: 12px; padding-right: 12px; }
    .ma-sheet { padding-left: 14px; padding-right: 14px; }
    .ma-topbar-title { font-size: 15px; }
    .ma-student-name { font-size: 14px; }
  }
`;

if (typeof document !== "undefined") {
  let styleEl = document.getElementById("ma-styles");
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = "ma-styles";
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = styles;
}