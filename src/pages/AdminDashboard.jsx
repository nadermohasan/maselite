import React, { useEffect, useState, useCallback, useRef } from "react";
import { supabase } from "../supabaseClient";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import Footer from "./Footer";
import Navbar from "./Navbar";
import ConfirmDialog from "./ConfirmDialog";
import {
  Users, CheckCircle, Search, TrendingUp, RefreshCw,
  Award, ChevronDown, Download, Trash2, Play,
  FlaskConical, BookOpen, Pencil, Check, X,
  AlertTriangle, FileText, Clock
} from "lucide-react";
import * as XLSX from "xlsx";

const SCHOOLS = [
  "مدرسة بيارق الخاصة",
  "مركز النخبة التعليمي",
  "مركز ماكس للتعليم والتدريب",
];

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [activatingAll, setActivatingAll] = useState(false);
  const [adminProfile, setAdminProfile] = useState(null);
  const [stats, setStats] = useState({ totalStudents: 0, activeStudents: 0 });
  const [activeTestMap, setActiveTestMap] = useState({});
  const [studentSchoolFilter, setStudentSchoolFilter] = useState("");
  const [authChecked, setAuthChecked] = useState(false);

  // ===== الاختبار المفتوح الحالي (كشف الدرجات الحالي) =====
  const [activeTest, setActiveTest] = useState(null);
  const [tests, setTests] = useState([]); // كل الكشوف
  const [selectedTest, setSelectedTest] = useState(null); // كشف معروض حالياً
  const [testResults, setTestResults] = useState({ students: [] });
  const [resultsLoading, setResultsLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [studentFilter, setStudentFilter] = useState("");
  const [schoolFilter, setSchoolFilter] = useState("");
  const [branchView, setBranchView] = useState(null); // 'scientific' | 'literary' | null
  const [deletingTest, setDeletingTest] = useState(null);

  // ===== حوارات التفعيل =====
  const [activationDialog, setActivationDialog] = useState({
    isOpen: false,
    mode: null, // 'single' | 'all' | 'school'
    studentIds: [],
    school: null,
  });
  const [schoolActivationDialog, setSchoolActivationDialog] = useState({ isOpen: false, school: "" });

  // ===== تحرير الحقول =====
  const [editingPhoneId, setEditingPhoneId] = useState(null);
  const [editPhoneValue, setEditPhoneValue] = useState("");
  const [phoneSaveLoadingId, setPhoneSaveLoadingId] = useState(null);
  const [editingSchoolId, setEditingSchoolId] = useState(null);
  const [editSchoolValue, setEditSchoolValue] = useState("");
  const [schoolSaveLoadingId, setSchoolSaveLoadingId] = useState(null);

  const [editNameDialog, setEditNameDialog] = useState({
    isOpen: false, student: null, newName: "", saving: false,
  });
  const [deleteStudentDialog, setDeleteStudentDialog] = useState({
    isOpen: false, student: null, deleting: false,
  });
  const [confirmDeleteTest, setConfirmDeleteTest] = useState({
    isOpen: false, testId: null, message: "",
  });

  const activationLockRef = useRef(false);
  const navigate = useNavigate();

  // =====================================================
  // 1) جلب بيانات الأدمن
  // =====================================================
  const fetchAdminProfile = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    const currentUser = session?.user;
    if (currentUser) {
      const { data: profile } = await supabase
        .from("profiles").select("name, role").eq("id", currentUser.id).single();
      setAdminProfile(profile);
      return profile;
    }
    return null;
  }, []);

  // =====================================================
  // 2) جلب الإحصائيات
  // =====================================================
  const fetchStats = useCallback(async () => {
    try {
      const { count: totalStudents } = await supabase
        .from("profiles").select("*", { count: "exact", head: true }).eq("role", "student");

      const { count: activeStudents } = await supabase
        .from("test_activations")
        .select("*", { count: "exact", head: true })
        .eq("status", "active");

      setStats({ totalStudents: totalStudents || 0, activeStudents: activeStudents || 0 });
    } catch (error) { console.error(error); }
  }, []);

  // =====================================================
  // 3) جلب الاختبار المفتوح الحالي
  // =====================================================
  const fetchActiveTest = useCallback(async () => {
    const { data, error } = await supabase
      .from("tests")
      .select("*")
      .eq("is_open", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) { console.error(error); return; }
    setActiveTest(data || null);
  }, []);

  // =====================================================
  // 4) جلب الطلاب (مرتبين أبجدياً)
  // =====================================================
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("profiles").select("*").eq("role", "student")
      .order("created_at", { ascending: false });
    if (!error) setUsers(data || []);
    setLoading(false);
  }, []);

  // =====================================================
  // 5) خريطة التفعيلات للاختبار المفتوح
  // =====================================================
  const fetchActiveTestMap = useCallback(async () => {
    if (!activeTest) { setActiveTestMap({}); return; }
    const { data } = await supabase
      .from("test_activations")
      .select("student_id")
      .eq("test_id", activeTest.id)
      .eq("status", "active");
    const map = {};
    (data || []).forEach((a) => { map[a.student_id] = true; });
    setActiveTestMap(map);
  }, [activeTest]);

  // =====================================================
  // 6) جلب كل الكشوف (الاختبارات)
  // =====================================================
  const fetchTests = useCallback(async () => {
    setResultsLoading(true);
    try {
      const { data, error } = await supabase
        .from("tests")
        .select(`*, activations:test_activations(id, student_id, status, score)`)
        .order("created_at", { ascending: false });
      if (error) throw error;

      const processed = (data || []).map((t) => ({
        id: t.id,
        title: t.title,
        total_marks: t.total_marks,
        questions_count: t.questions_count,
        is_open: t.is_open,
        created_at: t.created_at,
        closed_at: t.closed_at,
        studentCount: t.activations?.length || 0,
        completedCount: t.activations?.filter((a) => a.status === "completed").length || 0,
        activeCount: t.activations?.filter((a) => a.status === "active").length || 0,
      }));
      setTests(processed);
    } catch (err) {
      console.error("Error fetching tests:", err);
      toast.error("فشل جلب كشوف الدرجات");
    } finally { setResultsLoading(false); }
  }, []);

  // =====================================================
  // 7) جلب نتائج كشف معين
  // =====================================================
  const fetchTestResults = useCallback(async (testId) => {
    setResultsLoading(true);
    setBranchView(null);
    try {
      const testInfo = tests.find((t) => t.id === testId);
      if (!testInfo) throw new Error("الكشف غير موجود");

      const { data, error } = await supabase
        .from("test_activations")
        .select(`
          id, student_id, status, score, completed_at,
          profiles!inner (name, branch, school)
        `)
        .eq("test_id", testId);

      if (error) throw error;

      const students = (data || []).map((a) => ({
        studentId: a.student_id,
        studentName: a.profiles?.name || "غير معروف",
        branch: a.profiles?.branch || "",
        school: a.profiles?.school || "",
        score: a.score || 0,
        status: a.status,
        completedAt: a.completed_at,
      }));

      setTestResults({ students, totalMarks: testInfo.total_marks, testTitle: testInfo.title });
      setSelectedTest(testId);
      setStudentFilter(""); setSchoolFilter("");
    } catch (err) {
      console.error(err);
      toast.error("فشل جلب نتائج الكشف: " + err.message);
    } finally { setResultsLoading(false); }
  }, [tests]);

  // =====================================================
  // 8) تفعيل الطلاب (المنطق الأساسي)
  // =====================================================
  const performActivation = async (studentIds, testId) => {
    const records = studentIds.map((id) => ({
      test_id: testId,
      student_id: id,
      status: "active",
      started_at: new Date().toISOString(),
    }));

    // تجاهل الموجود مسبقاً (UNIQUE constraint)
    const { error } = await supabase
      .from("test_activations")
      .upsert(records, { onConflict: "test_id,student_id", ignoreDuplicates: true });

    if (error) throw error;
    return studentIds.length;
  };

  // =====================================================
  // 9) Handlers التفعيل
  // =====================================================
  const handleActivateStudent = (studentId) => {
    if (!activeTest) {
      toast.error("لا يوجد اختبار مفتوح حالياً. بانتظار المعلم لإنشاء اختبار.");
      return;
    }
    setActivationDialog({
      isOpen: true, mode: "single", studentIds: [studentId], school: null,
    });
  };

  const handleActivateAll = () => {
    if (!activeTest) {
      toast.error("لا يوجد اختبار مفتوح حالياً");
      return;
    }
    const ids = filteredUsers.filter((u) => !activeTestMap[u.id]).map((u) => u.id);
    if (ids.length === 0) {
      toast("لا يوجد طلاب بحاجة إلى تفعيل (وفقاً للفلاتر الحالية)", { icon: "ℹ️" });
      return;
    }
    setActivationDialog({ isOpen: true, mode: "all", studentIds: ids, school: null });
  };

  const handleActivateBySchool = (school) => {
    if (!activeTest) {
      toast.error("لا يوجد اختبار مفتوح حالياً");
      return;
    }
    if (!school) { toast.error("اختر مدرسة أولاً"); return; }
    const ids = users.filter((u) => u.school === school && !activeTestMap[u.id]).map((u) => u.id);
    if (ids.length === 0) {
      toast(`لا يوجد طلاب في "${school}" بحاجة إلى تفعيل`, { icon: "ℹ️" });
      return;
    }
    setSchoolActivationDialog({ isOpen: false, school: "" });
    setActivationDialog({ isOpen: true, mode: "school", studentIds: ids, school });
  };

  const confirmActivation = async () => {
    if (activationLockRef.current) return;
    activationLockRef.current = true;
    setActivatingAll(true);
    const { studentIds, mode } = activationDialog;
    setActivationDialog({ isOpen: false, mode: null, studentIds: [], school: null });

    try {
      const count = await performActivation(studentIds, activeTest.id);
      toast.success(`تم تفعيل ${count} طالب للاختبار "${activeTest.title}" ✅`);
      await Promise.all([fetchStats(), fetchActiveTestMap(), fetchTests()]);
    } catch (err) {
      console.error(err);
      toast.error("فشل التفعيل: " + err.message);
    } finally {
      setActivatingAll(false);
      activationLockRef.current = false;
    }
  };

  const cancelActivation = () => {
    setActivationDialog({ isOpen: false, mode: null, studentIds: [], school: null });
  };

  // =====================================================
  // 10) حذف كشف (اختبار)
  // =====================================================
  const handleDeleteTest = (testId) => {
    setConfirmDeleteTest({
      isOpen: true, testId,
      message: "هل أنت متأكد من حذف هذا الكشف وجميع تفعيلاته ودرجاته؟ لا يمكن التراجع.",
    });
  };

  const handleConfirmDeleteTest = async () => {
    const testId = confirmDeleteTest.testId;
    setConfirmDeleteTest({ isOpen: false, testId: null, message: "" });
    setDeletingTest(testId);
    try {
      const { error } = await supabase.from("tests").delete().eq("id", testId);
      if (error) throw error;
      toast.success("تم حذف الكشف بنجاح");
      setTests((prev) => prev.filter((t) => t.id !== testId));
      if (selectedTest === testId) { setSelectedTest(null); setTestResults({ students: [] }); }
      if (activeTest?.id === testId) setActiveTest(null);
    } catch (err) {
      toast.error("فشل الحذف: " + err.message);
    } finally { setDeletingTest(null); }
  };

  // =====================================================
  // 11) تعديل/حذف الطلاب
  // =====================================================
  const handlePhoneEditClick = (user) => { setEditingPhoneId(user.id); setEditPhoneValue(user.phone || ""); };
  const handlePhoneCancel = () => { setEditingPhoneId(null); setEditPhoneValue(""); setPhoneSaveLoadingId(null); };
  const handlePhoneSave = async (userId) => {
    const newPhone = editPhoneValue.trim();
    if (!newPhone) { toast.error("رقم الجوال لا يمكن أن يكون فارغاً"); return; }
    setPhoneSaveLoadingId(userId);
    const { error } = await supabase.from("profiles").update({ phone: newPhone }).eq("id", userId);
    if (error) toast.error("فشل الحفظ: " + error.message);
    else {
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, phone: newPhone } : u)));
      toast.success("تم تحديث رقم الجوال");
      setEditingPhoneId(null);
    }
    setPhoneSaveLoadingId(null);
  };

  const handleSchoolEditClick = (user) => { setEditingSchoolId(user.id); setEditSchoolValue(user.school || ""); };
  const handleSchoolCancel = () => { setEditingSchoolId(null); setEditSchoolValue(""); setSchoolSaveLoadingId(null); };
  const handleSchoolSave = async (userId) => {
    if (!editSchoolValue) { toast.error("اختر المدرسة"); return; }
    setSchoolSaveLoadingId(userId);
    const { error } = await supabase.from("profiles").update({ school: editSchoolValue }).eq("id", userId);
    if (error) toast.error("فشل الحفظ: " + error.message);
    else {
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, school: editSchoolValue } : u)));
      toast.success("تم تحديث المدرسة");
      setEditingSchoolId(null);
    }
    setSchoolSaveLoadingId(null);
  };

  const handleEditNameClick = (user) =>
    setEditNameDialog({ isOpen: true, student: user, newName: user.name || "", saving: false });
  const handleEditNameCancel = () =>
    setEditNameDialog({ isOpen: false, student: null, newName: "", saving: false });
  const handleEditNameSave = async () => {
    const { student, newName } = editNameDialog;
    const trimmed = newName.trim();
    if (!trimmed) { toast.error("الاسم مطلوب"); return; }
    if (trimmed === student.name) { toast.error("لم تغيّر الاسم"); return; }
    setEditNameDialog((p) => ({ ...p, saving: true }));
    const { error } = await supabase.from("profiles").update({ name: trimmed }).eq("id", student.id);
    if (error) { toast.error("فشل الحفظ: " + error.message); setEditNameDialog((p) => ({ ...p, saving: false })); }
    else {
      setUsers((prev) => prev.map((u) => (u.id === student.id ? { ...u, name: trimmed } : u)));
      toast.success("تم تحديث الاسم ✅");
      handleEditNameCancel();
    }
  };

  const handleDeleteStudentClick = (user) =>
    setDeleteStudentDialog({ isOpen: true, student: user, deleting: false });
  const handleDeleteStudentCancel = () =>
    setDeleteStudentDialog({ isOpen: false, student: null, deleting: false });
  const handleConfirmDeleteStudent = async () => {
    const student = deleteStudentDialog.student;
    if (!student) return;
    setDeleteStudentDialog((p) => ({ ...p, deleting: true }));
    try {
      // احذف تفعيلات الطالب (cascade سيحذف student_answers)
      await supabase.from("test_activations").delete().eq("student_id", student.id);
      // احذف البروفايل
      const { error } = await supabase.from("profiles").delete().eq("id", student.id);
      if (error) throw error;
      setUsers((prev) => prev.filter((u) => u.id !== student.id));
      setActiveTestMap((prev) => { const c = { ...prev }; delete c[student.id]; return c; });
      toast.success(`تم حذف "${student.name}" ✅`);
      handleDeleteStudentCancel();
      fetchStats();
    } catch (err) {
      toast.error("فشل الحذف: " + err.message);
      setDeleteStudentDialog((p) => ({ ...p, deleting: false }));
    }
  };

  // =====================================================
  // 12) Refresh
  // =====================================================
  const refreshAllData = useCallback(async () => {
    await Promise.all([
      fetchUsers(), fetchStats(), fetchActiveTest(), fetchTests(),
    ]);
  }, [fetchUsers, fetchStats, fetchActiveTest, fetchTests]);

  // =====================================================
  // 13) فلاتر الطلاب (ترتيب أبجدي)
  // =====================================================
  const filteredUsers = users
    .filter((u) => {
      const matchesSearch = !searchTerm || u.name?.includes(searchTerm) || u.username?.includes(searchTerm);
      const matchesSchool = !studentSchoolFilter || u.school === studentSchoolFilter;
      return matchesSearch && matchesSchool;
    })
    .sort((a, b) =>
      (a.name || "").trim().localeCompare((b.name || "").trim(), "ar", { sensitivity: "base" })
    );

  const todayNewStudents = users.filter((u) => {
    const d = new Date(u.created_at);
    const today = new Date();
    return d.toDateString() === today.toDateString();
  }).length;

  // =====================================================
  // 14) فلاتر كشف الدرجات
  // =====================================================
  const filteredResultStudents = testResults.students
    .filter((s) => {
      const nameOk = !studentFilter || s.studentName.includes(studentFilter);
      const schoolOk = !schoolFilter || s.school === schoolFilter;
      const branchOk = !branchView ||
        (branchView === "scientific" && s.branch === "العلمي") ||
        (branchView === "literary" && s.branch === "الأدبي");
      return nameOk && schoolOk && branchOk;
    })
    .sort((a, b) =>
      (a.studentName || "").localeCompare((b.studentName || ""), "ar", { sensitivity: "base" })
    );

  // =====================================================
  // 15) تصدير Excel
  // =====================================================
  const exportGradesToExcel = () => {
    if (!selectedTest || filteredResultStudents.length === 0) {
      toast.error("لا توجد بيانات للتصدير"); return;
    }
    const testInfo = tests.find((t) => t.id === selectedTest);
    const header = ["#", "اسم الطالب", "المدرسة / المركز", "الفرع", "الدرجة", "إجمالي الدرجات", "النسبة", "الحالة"];
    const rows = filteredResultStudents.map((s, i) => [
      i + 1,
      s.studentName,
      s.school || "—",
      s.branch || "—",
      s.score,
      testInfo.total_marks,
      `${Math.round((s.score / testInfo.total_marks) * 100)}%`,
      s.status === "completed" ? "مكتمل" : "قيد الانتظار",
    ]);
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);
    XLSX.utils.book_append_sheet(wb, ws, "كشف الدرجات");
    XLSX.writeFile(wb, `كشف_درجات_${testInfo.title}_${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast.success("تم التصدير ✅");
  };

  // =====================================================
  // 16) Effects
  // =====================================================
  useEffect(() => {
    const checkAdmin = async () => {
      const profile = await fetchAdminProfile();
      if (!profile || profile.role !== "admin") {
        toast.error("غير مصرح لك بالدخول");
        navigate("/login");
      } else {
        setAuthChecked(true);
      }
    };
    checkAdmin();
  }, [fetchAdminProfile, navigate]);

  useEffect(() => {
    if (authChecked) {
      refreshAllData();
    }
  }, [authChecked, refreshAllData]);

  useEffect(() => {
    if (authChecked && activeTest) fetchActiveTestMap();
  }, [authChecked, activeTest, fetchActiveTestMap]);

  // =====================================================
  // 17) JSX
  // =====================================================
  return (
    <div className="dashboard-container">
      <Navbar userName={adminProfile?.name || "مدير النظام"} />
      <main className="dashboard-main">

        {/* ============ بانتشار الاختبار المفتوح ============ */}
        {activeTest ? (
          <div className="active-test-banner">
            <div className="active-test-icon"><Award size={22} /></div>
            <div className="active-test-text">
              <div className="active-test-title">الاختبار المفتوح حالياً: <strong>{activeTest.title}</strong></div>
              <div className="active-test-meta">
                <span><FileText size={14} /> {activeTest.questions_count} سؤال</span>
                <span><Award size={14} /> {activeTest.total_marks} درجة</span>
                <span><Clock size={14} /> {new Date(activeTest.created_at).toLocaleDateString("ar-EG")}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="no-active-test-banner">
            <AlertTriangle size={20} />
            <span>لا يوجد اختبار مفتوح حالياً. بانتظار المعلم لإنشاء اختبار جديد.</span>
          </div>
        )}

        {/* ============ الإحصائيات ============ */}
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon-wrapper bg-blue"><Users size={24} /></div>
            <div className="stat-content">
              <span className="stat-label">إجمالي الطلاب</span>
              <span className="stat-number">{stats.totalStudents}</span>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon-wrapper bg-green"><CheckCircle size={24} /></div>
            <div className="stat-content">
              <span className="stat-label">طلاب نشطين</span>
              <span className="stat-number">{stats.activeStudents}</span>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon-wrapper bg-purple"><TrendingUp size={24} /></div>
            <div className="stat-content">
              <span className="stat-label">مسجلين اليوم</span>
              <span className="stat-number">{todayNewStudents}</span>
            </div>
          </div>
        </div>

        {/* ============ شريط البحث والفلاتر ============ */}
        <div className="actions-row">
          <div className="search-wrapper">
            <Search className="search-icon" size={20} />
            <input type="text" placeholder="بحث عن اسم الطالب..." value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)} className="search-input" />
          </div>

          <div className="filter-input-wrapper" style={{ maxWidth: "240px" }}>
            <select value={studentSchoolFilter} onChange={(e) => setStudentSchoolFilter(e.target.value)}>
              <option value="">جميع المراكز / المدارس</option>
              {SCHOOLS.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
            <ChevronDown size={16} className="filter-select-icon" />
          </div>

          <button className="btn-primary btn-activate-all" onClick={handleActivateAll}
            disabled={activatingAll || !activeTest || filteredUsers.length === 0}>
            <Play size={18} /> {activatingAll ? "جاري..." : "تفعيل الكل"}
          </button>

          <button className="btn-secondary" onClick={() => setSchoolActivationDialog({ isOpen: true, school: "" })}
            disabled={!activeTest}>
            <Users size={18} /> تفعيل حسب المدرسة
          </button>
        </div>

        {/* ============ جدول الطلاب ============ */}
        <div className="table-card">
          <div className="card-header">
            <h2 className="card-title"><Users size={20} className="icon-blue" /> قائمة الطلاب</h2>
            <div className="card-header-actions">
              <span className="badge-count">{filteredUsers.length} طالب</span>
              <button className="btn-icon-text" onClick={refreshAllData}>
                <RefreshCw size={16} /> <span>تحديث</span>
              </button>
            </div>
          </div>
          <div className="table-responsive">
            {loading ? (
              <div className="empty-state"><div className="spinner"></div><p>جاري التحميل...</p></div>
            ) : filteredUsers.length > 0 ? (
              <table className="modern-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>الاسم</th>
                    <th>الفرع</th>
                    <th>المدرسة / المركز</th>
                    <th>رقم الجوال</th>
                    <th className="text-center">الإجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user, idx) => {
                    const isActivated = activeTestMap[user.id];
                    return (
                      <tr key={user.id}>
                        <td>{idx + 1}</td>
                        <td>
                          <div className="user-cell">
                            <span className="user-name-cell">{user.name || "غير محدد"}</span>
                            <div className="name-actions">
                              <button className="icon-btn-name edit" onClick={() => handleEditNameClick(user)} title="تعديل الاسم">
                                <Pencil size={14} />
                              </button>
                              <button className="icon-btn-name delete" onClick={() => handleDeleteStudentClick(user)} title="حذف">
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        </td>
                        <td><span className="subject-badge" style={{ color: "#475569" }}>{user.branch || "—"}</span></td>
                        <td>
                          {editingSchoolId === user.id ? (
                            <div className="phone-edit-row">
                              <select value={editSchoolValue} onChange={(e) => setEditSchoolValue(e.target.value)} className="phone-input">
                                <option value="">اختر المدرسة</option>
                                {SCHOOLS.map((s) => <option key={s} value={s}>{s}</option>)}
                              </select>
                              <button onClick={() => handleSchoolSave(user.id)} disabled={schoolSaveLoadingId === user.id} className="icon-btn save">
                                {schoolSaveLoadingId === user.id ? <span className="spinner-small"></span> : <Check size={16} />}
                              </button>
                              <button onClick={handleSchoolCancel} className="icon-btn cancel"><X size={16} /></button>
                            </div>
                          ) : (
                            <div className="phone-display-row">
                              <span>{user.school || "—"}</span>
                              <button onClick={() => handleSchoolEditClick(user)} className="icon-btn edit"><Pencil size={14} /></button>
                            </div>
                          )}
                        </td>
                        <td>
                          {editingPhoneId === user.id ? (
                            <div className="phone-edit-row">
                              <input type="tel" value={editPhoneValue} onChange={(e) => setEditPhoneValue(e.target.value)} className="phone-input" autoFocus />
                              <button onClick={() => handlePhoneSave(user.id)} disabled={phoneSaveLoadingId === user.id} className="icon-btn save">
                                {phoneSaveLoadingId === user.id ? <span className="spinner-small"></span> : <Check size={16} />}
                              </button>
                              <button onClick={handlePhoneCancel} className="icon-btn cancel"><X size={16} /></button>
                            </div>
                          ) : (
                            <div className="phone-display-row">
                              <span>{user.phone || "—"}</span>
                              <button onClick={() => handlePhoneEditClick(user)} className="icon-btn edit"><Pencil size={14} /></button>
                            </div>
                          )}
                        </td>
                        <td className="text-center">
                          {isActivated ? (
                            <button className="btn-attempt active" disabled>✔ مفعّل</button>
                          ) : (
                            <button className="btn-attempt" onClick={() => handleActivateStudent(user.id)}
  disabled={activatingAll || !activeTest}>
  ✚ تفعيل
</button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">📭</div>
                <h3>لا يوجد طلاب</h3>
                <p>لم يتم العثور على أي طالب مطابق لبحثك</p>
              </div>
            )}
          </div>
        </div>

        {/* ============ كشوف الدرجات ============ */}
        <div className="table-card results-section-card">
          <div className="card-header" onClick={() => { setShowResults(!showResults); setSelectedTest(null); fetchTests(); }}>
            <h2 className="card-title"><Award size={20} className="icon-blue" /> كشوف الدرجات</h2>
            <div className="card-header-actions">
              <span className="badge-count">{tests.length} كشف</span>
              <ChevronDown size={20} className={`chevron ${showResults ? "open" : ""}`} />
            </div>
          </div>

          {showResults && (
            <div className="table-responsive">
              {resultsLoading ? (
                <div className="empty-state"><div className="spinner"></div><p>جاري التحميل...</p></div>
              ) : selectedTest ? (
                <div className="results-view">
                  {/* Toolbar */}
                  <div className="results-toolbar">
                    <button className="btn-secondary" onClick={() => { setSelectedTest(null); setTestResults({ students: [] }); setBranchView(null); }}>
                      ↪ العودة للكشوف
                    </button>
                    <button className="btn-danger" onClick={() => handleDeleteTest(selectedTest)} disabled={deletingTest === selectedTest}>
                      <Trash2 size={16} /> حذف الكشف
                    </button>
                  </div>

                  {/* Filters */}
                  <div className="filters-bar">
                    <div className="filter-input-wrapper">
                      <Search size={16} className="filter-search-icon" />
                      <input type="text" placeholder="اسم الطالب..." value={studentFilter} onChange={(e) => setStudentFilter(e.target.value)} />
                    </div>
                    <div className="filter-input-wrapper">
                      <select value={schoolFilter} onChange={(e) => setSchoolFilter(e.target.value)}>
                        <option value="">جميع المراكز / المدارس</option>
                        {SCHOOLS.map((name) => <option key={name} value={name}>{name}</option>)}
                      </select>
                      <ChevronDown size={16} className="filter-select-icon" />
                    </div>
                  </div>

                  {/* Branch tabs */}
                  <div className="branch-tabs-row">
                    <button className={`branch-tab scientific ${branchView === "scientific" ? "active" : ""}`}
                      onClick={() => setBranchView(branchView === "scientific" ? null : "scientific")}>
                      <FlaskConical size={18} /> العلمي
                    </button>
                    <button className={`branch-tab literary ${branchView === "literary" ? "active" : ""}`}
                      onClick={() => setBranchView(branchView === "literary" ? null : "literary")}>
                      <BookOpen size={18} /> الأدبي
                    </button>
                  </div>

                  {/* Export */}
                  <div className="results-actions">
                    <button className="btn-primary" onClick={exportGradesToExcel}>
                      <Download size={16} /> تصدير Excel
                    </button>
                  </div>

                  {/* Results table */}
                  {filteredResultStudents.length > 0 ? (
                    <div className="table-scroll">
                      <h3 className="branch-title">
                        <Award size={18} /> {testResults.testTitle} — إجمالي الدرجات: {testResults.totalMarks}
                      </h3>
                      <table className="modern-table results-table">
                        <thead>
                          <tr>
                            <th className="sticky-col-right">#</th>
                            <th className="sticky-col-right-name">اسم الطالب</th>
                            <th>المدرسة / المركز</th>
                            <th>الفرع</th>
                            <th>الدرجة</th>
                            <th>النسبة</th>
                            <th>الحالة</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredResultStudents.map((s, i) => {
                            const percentage = Math.round((s.score / testResults.totalMarks) * 100);
                            return (
                              <tr key={s.studentId}>
                                <td className="sticky-col-right">{i + 1}</td>
                                <td className="sticky-col-right-name">{s.studentName}</td>
                                <td>{s.school || "—"}</td>
                                <td>{s.branch || "—"}</td>
                                <td><strong>{s.score} / {testResults.totalMarks}</strong></td>
                                <td>
                                  <span className={`percentage-badge ${percentage >= 50 ? "pass" : "fail"}`}>
                                    {percentage}%
                                  </span>
                                </td>
                                <td>
                                  {s.status === "completed"
                                    ? <span className="status-badge done">مكتمل</span>
                                    : <span className="status-badge pending">قيد الانتظار</span>}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="empty-state" style={{ marginTop: "20px" }}>
                      <div className="empty-icon">🔍</div>
                      <h3>لا توجد نتائج</h3>
                      <p>لا يوجد طلاب يطابقون الفلاتر الحالية</p>
                    </div>
                  )}
                </div>
              ) : tests.length > 0 ? (
                <div className="batches-list">
                  <table className="modern-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>عنوان الاختبار</th>
                        <th>عدد الطلاب</th>
                        <th>إجمالي الدرجات</th>
                        <th>الحالة</th>
                        <th>تاريخ الإنشاء</th>
                        <th>الإجراءات</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tests.map((t, i) => (
                        <tr key={t.id}>
                          <td>{i + 1}</td>
                          <td><strong>{t.title}</strong></td>
                          <td>{t.studentCount} طالب</td>
                          <td>{t.total_marks} درجة</td>
                          <td>
                            {t.is_open
                              ? <span className="badge-count" style={{ background: "#dcfce7", color: "#16a34a" }}>مفتوح ({t.activeCount} نشط)</span>
                              : <span className="badge-count" style={{ background: "#f1f5f9", color: "#64748b" }}>مغلق</span>}
                          </td>
                          <td>{new Date(t.created_at).toLocaleDateString("ar-EG")}</td>
                          <td>
                            <div className="batch-actions">
                              <button className="btn-view-branch" onClick={() => fetchTestResults(t.id)}>
                                <FileText size={16} /> عرض الكشف
                              </button>
                              <button className="btn-view-branch delete-batch-btn" onClick={() => handleDeleteTest(t.id)} disabled={deletingTest === t.id}>
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state">
                  <h3>لا توجد كشوف</h3>
                  <p>لم يقم المعلم بإنشاء أي اختبار بعد</p>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* ============ حوار تأكيد التفعيل ============ */}
      {activationDialog.isOpen && activeTest && (
        <div className="modal-overlay" onClick={cancelActivation}>
          <div className="activation-confirm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="activation-icon-wrapper"><Play size={28} /></div>
            <h2 className="activation-title">تأكيد التفعيل</h2>
            <p className="activation-text">
              سيتم تفعيل <strong>{activationDialog.studentIds.length}</strong> طالب للاختبار:
            </p>
            <div className="activation-test-info">
              <div className="ati-row"><span>عنوان الاختبار:</span><strong>{activeTest.title}</strong></div>
              <div className="ati-row"><span>عدد الأسئلة:</span><strong>{activeTest.questions_count}</strong></div>
              <div className="ati-row"><span>إجمالي الدرجات:</span><strong>{activeTest.total_marks}</strong></div>
              {activationDialog.mode === "school" && (
                <div className="ati-row"><span>المدرسة:</span><strong>{activationDialog.school}</strong></div>
              )}
            </div>
            <div className="activation-actions">
              <button className="btn-secondary" onClick={cancelActivation} disabled={activatingAll}>إلغاء</button>
              <button className="btn-primary" onClick={confirmActivation} disabled={activatingAll}>
                {activatingAll ? (<><span className="spinner-small"></span> جاري...</>) : (<><Check size={16} /> تفعيل</>)}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ حوار التفعيل حسب المدرسة ============ */}
      {schoolActivationDialog.isOpen && (
        <div className="modal-overlay" onClick={() => setSchoolActivationDialog({ isOpen: false, school: "" })}>
          <div className="activation-confirm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="activation-icon-wrapper"><Users size={28} /></div>
            <h2 className="activation-title">تفعيل حسب المدرسة</h2>
            <p className="activation-text">اختر المدرسة/المركز لتفعيل جميع طلابها:</p>
            <div className="form-group" style={{ marginBottom: "18px" }}>
              <select value={schoolActivationDialog.school}
                onChange={(e) => setSchoolActivationDialog((p) => ({ ...p, school: e.target.value }))}
                className="styled-select">
                <option value="">— اختر المدرسة —</option>
                {SCHOOLS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="activation-actions">
              <button className="btn-secondary" onClick={() => setSchoolActivationDialog({ isOpen: false, school: "" })}>إلغاء</button>
              <button className="btn-primary" onClick={() => handleActivateBySchool(schoolActivationDialog.school)}
                disabled={!schoolActivationDialog.school}>
                <Play size={16} /> تفعيل
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ حوار تعديل الاسم ============ */}
      {editNameDialog.isOpen && (
        <div className="modal-overlay" onClick={handleEditNameCancel}>
          <div className="edit-name-modal" onClick={(e) => e.stopPropagation()}>
            <div className="edit-name-icon-wrapper"><Pencil size={24} /></div>
            <h2 className="edit-name-title">تعديل اسم الطالب</h2>
            <p className="edit-name-subtitle">الاسم الحالي: <strong>{editNameDialog.student?.name || "—"}</strong></p>
            <div className="edit-name-form">
              <label>الاسم الجديد</label>
              <input type="text" value={editNameDialog.newName}
                onChange={(e) => setEditNameDialog((p) => ({ ...p, newName: e.target.value }))}
                autoFocus onKeyDown={(e) => { if (e.key === "Enter") handleEditNameSave(); }}
              />
            </div>
            <div className="edit-name-actions">
              <button className="btn-secondary" onClick={handleEditNameCancel} disabled={editNameDialog.saving}>إلغاء</button>
              <button className="btn-primary" onClick={handleEditNameSave} disabled={editNameDialog.saving}>
                {editNameDialog.saving ? (<><span className="spinner-small"></span> جاري...</>) : (<><Check size={16} /> حفظ</>)}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ حوار حذف الطالب ============ */}
      {deleteStudentDialog.isOpen && (
        <div className="modal-overlay" onClick={handleDeleteStudentCancel}>
          <div className="delete-student-modal" onClick={(e) => e.stopPropagation()}>
            <div className="delete-student-icon-wrapper"><Trash2 size={28} /></div>
            <h2 className="delete-student-title">تأكيد حذف الطالب</h2>
            <p className="delete-student-message">
              هل أنت متأكد من حذف <strong>"{deleteStudentDialog.student?.name}"</strong>؟
            </p>
            <div className="delete-student-warning">
              ⚠️ سيتم حذف جميع تفعيلاته ودرجاته نهائياً. لا يمكن التراجع.
            </div>
            <div className="delete-student-actions">
              <button className="btn-secondary" onClick={handleDeleteStudentCancel} disabled={deleteStudentDialog.deleting}>إلغاء</button>
              <button className="btn-danger" onClick={handleConfirmDeleteStudent} disabled={deleteStudentDialog.deleting}>
                {deleteStudentDialog.deleting ? (<><span className="spinner-small"></span> جاري...</>) : (<><Trash2 size={16} /> نعم، احذف</>)}
              </button>
            </div>
          </div>
        </div>
      )}

            <ConfirmDialog
        isOpen={confirmDeleteTest.isOpen}
        title="تأكيد حذف الكشف"
        message={confirmDeleteTest.message}
        confirmText="نعم، احذف"
        cancelText="إلغاء"
        onConfirm={handleConfirmDeleteTest}
        onCancel={() => setConfirmDeleteTest({ isOpen: false, testId: null, message: "" })}
      />

      <Footer />

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; }
        body { font-family: 'Cairo', sans-serif; }
        .dashboard-container { direction: rtl; background: linear-gradient(180deg, #f4f7fc 0%, #e9f0f9 100%); min-height: 100vh; display: flex; flex-direction: column; }
        .dashboard-main { flex: 1; width: 100%; max-width: 1280px; margin: 0 auto; padding: 20px 24px 32px; }

        /* ===== بانرات الاختبار ===== */
        .active-test-banner {
          background: linear-gradient(135deg, #eff6ff, #dbeafe);
          border: 2px solid #93c5fd; border-radius: 18px;
          padding: 16px 20px; margin-bottom: 24px;
          display: flex; align-items: center; gap: 16px;
          box-shadow: 0 4px 12px rgba(59,130,246,0.08);
        }
        .active-test-icon {
          width: 48px; height: 48px; border-radius: 14px;
          background: white; color: #2563eb;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0; box-shadow: 0 4px 10px rgba(59,130,246,0.15);
        }
        .active-test-text { flex: 1; }
        .active-test-title { font-size: 1rem; color: #1e3a8a; margin-bottom: 4px; }
        .active-test-meta { display: flex; gap: 16px; font-size: 0.85rem; color: #3b82f6; flex-wrap: wrap; }
        .active-test-meta span { display: inline-flex; align-items: center; gap: 4px; }

        .no-active-test-banner {
          background: linear-gradient(135deg, #fef3c7, #fde68a);
          border: 2px solid #fbbf24; border-radius: 18px;
          padding: 16px 20px; margin-bottom: 24px;
          display: flex; align-items: center; gap: 12px;
          color: #92400e; font-weight: 700; font-size: 0.95rem;
        }

        /* ===== Stats ===== */
        .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 20px; margin-bottom: 32px; }
        .stat-card { background: white; border-radius: 20px; padding: 20px 24px; display: flex; align-items: center; gap: 18px; box-shadow: 0 6px 14px rgba(0,0,0,0.02); border: 1px solid #edf2f7; transition: transform 0.2s; }
        .stat-card:hover { transform: translateY(-3px); }
        .stat-icon-wrapper { width: 52px; height: 52px; border-radius: 16px; display: flex; align-items: center; justify-content: center; color: white; flex-shrink: 0; }
        .stat-icon-wrapper.bg-blue { background: linear-gradient(145deg, #3b82f6, #2563eb); }
        .stat-icon-wrapper.bg-green { background: linear-gradient(145deg, #10b981, #059669); }
        .stat-icon-wrapper.bg-purple { background: linear-gradient(145deg, #8b5cf6, #7c3aed); }
        .stat-content { display: flex; flex-direction: column; align-items: center; flex: 1; text-align: center; }
        .stat-label { font-size: 0.9rem; font-weight: 600; color: #64748b; margin-bottom: 4px; }
        .stat-number { font-size: 2rem; font-weight: 800; color: #1e293b; line-height: 1; }

        /* ===== Actions ===== */
        .actions-row { display: flex; align-items: center; gap: 12px; margin-bottom: 28px; flex-wrap: wrap; }
        .search-wrapper { flex: 1; min-width: 240px; position: relative; }
        .search-icon { position: absolute; right: 18px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
        .search-input { width: 100%; padding: 14px 48px 14px 20px; border: 1px solid #e2e8f0; border-radius: 60px; font-family: inherit; font-size: 0.95rem; background: white; transition: all 0.2s; }
        .search-input:focus { outline: none; border-color: #3b82f6; box-shadow: 0 0 0 4px rgba(59,130,246,0.1); }
        .btn-primary { display: inline-flex; align-items: center; gap: 8px; background: #2563eb; color: white; border: none; border-radius: 12px; font-family: inherit; font-weight: 600; cursor: pointer; transition: background 0.2s; white-space: nowrap; padding: 12px 22px; }
        .btn-primary:hover:not(:disabled) { background: #1d4ed8; }
        .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
        .btn-secondary { display: inline-flex; align-items: center; gap: 8px; padding: 12px 22px; background: white; color: #475569; border: 1px solid #cbd5e1; border-radius: 12px; font-family: inherit; font-weight: 600; font-size: 0.9rem; cursor: pointer; transition: 0.2s; }
        .btn-secondary:hover:not(:disabled) { background: #f8fafc; color: #1e293b; }
        .btn-secondary:disabled { opacity: 0.5; cursor: not-allowed; }
        .btn-danger { display: inline-flex; align-items: center; gap: 6px; padding: 8px 16px; background: #ef4444; color: white; border: none; border-radius: 8px; font-family: inherit; font-weight: 600; font-size: 0.85rem; cursor: pointer; }
        .btn-danger:hover:not(:disabled) { background: #dc2626; }
        .btn-danger:disabled { opacity: 0.5; cursor: not-allowed; }
        .btn-activate-all { box-shadow: 0 4px 12px rgba(37,99,235,0.3); }

        /* ===== Tables ===== */
        .table-card { background: #fff; border-radius: 20px; box-shadow: 0 10px 30px rgba(0,0,0,0.03); overflow: hidden; margin-bottom: 30px; }
        .card-header { padding: 20px 25px; border-bottom: 1px solid #f1f5f9; display: flex; justify-content: space-between; align-items: center; cursor: pointer; }
        .card-title { margin: 0; font-size: 1.1rem; color: #1e293b; display: flex; align-items: center; gap: 10px; }
        .icon-blue { color: #3b82f6; }
        .card-header-actions { display: flex; align-items: center; gap: 12px; }
        .badge-count { background: #eff6ff; color: #3b82f6; padding: 4px 12px; border-radius: 20px; font-size: 0.85rem; font-weight: 700; }
        .btn-icon-text { display: flex; align-items: center; gap: 6px; padding: 6px 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; color: #475569; font-family: inherit; font-size: 0.9rem; cursor: pointer; }
        .btn-icon-text:hover { background: #e2e8f0; color: #1e293b; }
        .chevron { transition: transform 0.3s; }
        .chevron.open { transform: rotate(180deg); }
        .table-responsive { width: 100%; overflow-x: auto; }
        .modern-table { width: 100%; border-collapse: collapse; }
        .modern-table th, .modern-table td { padding: 12px 15px; text-align: center; vertical-align: middle; border-bottom: 1px solid #f1f5f9; font-size: 0.9rem; }
        .modern-table th { background: #f8fafc; color: #64748b; font-weight: 700; }
        .modern-table tbody tr:hover { background: #f8fafc; }
        .user-cell { display: flex; align-items: center; gap: 10px; justify-content: center; }
        .user-name-cell { font-weight: 600; color: #1e293b; }
        .name-actions { display: flex; align-items: center; gap: 4px; opacity: 0; transition: opacity 0.2s; }
        .modern-table tbody tr:hover .name-actions { opacity: 1; }
        .icon-btn-name { background: none; border: none; cursor: pointer; padding: 4px; border-radius: 6px; display: flex; }
        .icon-btn-name.edit { color: #3b82f6; }
        .icon-btn-name.edit:hover { background: #dbeafe; }
        .icon-btn-name.delete { color: #dc2626; }
        .icon-btn-name.delete:hover { background: #fee2e2; }
        .subject-badge { padding: 4px 10px; border-radius: 6px; font-size: 0.85rem; font-weight: 600; }
        .phone-display-row { display: flex; align-items: center; gap: 8px; justify-content: center; }
        .phone-edit-row { display: flex; align-items: center; gap: 6px; justify-content: center; }
        .phone-input { padding: 6px 8px; border-radius: 6px; border: 1px solid #cbd5e1; font-family: inherit; width: 160px; text-align: center; }
        .icon-btn { background: none; border: none; cursor: pointer; padding: 4px; border-radius: 6px; display: flex; }
        .icon-btn.save { background: #10b981; color: white; }
        .icon-btn.cancel { background: #ef4444; color: white; }
        .icon-btn.edit { color: #3b82f6; }
        .btn-attempt { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 8px 18px; background: #3b82f6; color: white; border: none; border-radius: 30px; font-family: inherit; font-size: 0.8rem; font-weight: 600; cursor: pointer; min-width: 110px; }
        .btn-attempt:hover:not(:disabled) { background: #2563eb; }
        .btn-attempt:disabled { opacity: 0.5; cursor: not-allowed; }
        .btn-attempt.active { background: #10b981 !important; }

        /* ===== Results ===== */
        .results-view { padding: 20px; }
        .results-toolbar { display: flex; justify-content: space-between; margin-bottom: 16px; flex-wrap: wrap; gap: 10px; }
        .filters-bar { display: flex; align-items: center; gap: 16px; background: #f8fafc; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0; margin-bottom: 16px; flex-wrap: wrap; }
        .filter-input-wrapper { flex: 1; min-width: 200px; position: relative; }
        .filter-input-wrapper input { width: 100%; padding: 10px 36px 10px 12px; border-radius: 8px; border: 1px solid #cbd5e1; outline: none; font-family: inherit; }
        .filter-search-icon { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
        .filter-input-wrapper select { width: 100%; padding: 10px 12px; border-radius: 8px; border: 1px solid #cbd5e1; outline: none; font-family: inherit; appearance: none; background: white; cursor: pointer; }
        .filter-select-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #94a3b8; pointer-events: none; }
        .branch-tabs-row { display: flex; gap: 12px; margin-bottom: 16px; justify-content: center; flex-wrap: wrap; }
        .branch-tab { display: inline-flex; align-items: center; gap: 8px; padding: 10px 24px; border-radius: 12px; border: 2px solid transparent; cursor: pointer; font-family: inherit; font-weight: 700; font-size: 0.95rem; transition: all 0.2s; }
        .branch-tab.scientific { color: #1e3a8a; background: linear-gradient(135deg, #eff6ff, #dbeafe); border-color: #bfdbfe; }
        .branch-tab.scientific.active { border-color: #2563eb; box-shadow: 0 4px 12px rgba(37,99,235,0.15); }
        .branch-tab.literary { color: #991b1b; background: linear-gradient(135deg, #fef2f2, #fee2e2); border-color: #fecaca; }
        .branch-tab.literary.active { border-color: #dc2626; box-shadow: 0 4px 12px rgba(220,38,38,0.15); }
        .results-actions { display: flex; justify-content: flex-end; margin-bottom: 16px; }
        .table-scroll { overflow-x: auto; }
        .branch-title { text-align: center; margin: 16px 0; font-size: 1.15rem; color: #1e293b; display: flex; align-items: center; justify-content: center; gap: 8px; }
        .percentage-badge { display: inline-block; padding: 3px 10px; border-radius: 12px; font-size: 0.82rem; font-weight: 700; }
        .percentage-badge.pass { background: #dcfce7; color: #16a34a; }
        .percentage-badge.fail { background: #fee2e2; color: #dc2626; }
        .status-badge { display: inline-block; padding: 3px 10px; border-radius: 12px; font-size: 0.78rem; font-weight: 600; }
        .status-badge.done { background: #dcfce7; color: #16a34a; }
        .status-badge.pending { background: #fef3c7; color: #92400e; }
        .results-table .sticky-col-right { position: sticky; right: 0; background: inherit; z-index: 1; }
        .results-table .sticky-col-right-name { position: sticky; right: 40px; background: inherit; z-index: 1; white-space: nowrap; }
        .modern-table thead th.sticky-col-right, .modern-table thead th.sticky-col-right-name { background: #f8fafc; }
        .modern-table tbody td.sticky-col-right, .modern-table tbody td.sticky-col-right-name { background: white; }
        .batches-list { padding: 20px; }
        .batch-actions { display: flex; gap: 8px; justify-content: center; }
        .btn-view-branch { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; background: #f1f5f9; border: none; border-radius: 8px; font-family: inherit; font-size: 0.78rem; font-weight: 500; cursor: pointer; color: #334155; }
        .btn-view-branch:hover { background: #e2e8f0; }
        .btn-view-branch.delete-batch-btn { background: #fee2e2; color: #dc2626; }
        .btn-view-branch.delete-batch-btn:hover:not(:disabled) { background: #fecaca; }

        .spinner { border: 3px solid #f3f3f3; border-top: 3px solid #3b82f6; border-radius: 50%; width: 30px; height: 30px; animation: spin 1s linear infinite; margin: 0 auto 10px; }
        .spinner-small { border: 2px solid rgba(255,255,255,0.3); border-top: 2px solid white; border-radius: 50%; width: 14px; height: 14px; animation: spin 1s linear infinite; display: inline-block; }
        @keyframes spin { to { transform: rotate(360deg); } }
        .empty-state { padding: 40px 20px; text-align: center; color: #64748b; }
        .empty-icon { font-size: 3rem; margin-bottom: 10px; }
        .empty-state h3 { color: #1e293b; margin-bottom: 4px; }

        /* ===== Modals ===== */
        .modal-overlay {
          position: fixed; inset: 0;
          background: rgba(15, 23, 42, 0.55);
          backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
          display: flex; align-items: center; justify-content: center;
          z-index: 9999; padding: 20px;
        }
        .activation-confirm-modal, .edit-name-modal, .delete-student-modal {
          background: #fff; border-radius: 24px; width: 100%; max-width: 440px;
          padding: 30px 26px 24px; box-shadow: 0 25px 60px rgba(15,23,42,0.25);
          direction: rtl; text-align: center;
        }
        .activation-icon-wrapper, .edit-name-icon-wrapper, .delete-student-icon-wrapper {
          width: 64px; height: 64px; border-radius: 20px;
          display: flex; align-items: center; justify-content: center;
          margin: 0 auto 16px;
        }
        .activation-icon-wrapper { background: linear-gradient(135deg, #dbeafe, #bfdbfe); color: #1d4ed8; }
        .edit-name-icon-wrapper { background: linear-gradient(135deg, #dbeafe, #bfdbfe); color: #1d4ed8; }
        .delete-student-icon-wrapper { background: linear-gradient(135deg, #fee2e2, #fecaca); color: #dc2626; }
        .activation-title, .edit-name-title, .delete-student-title { font-size: 1.25rem; font-weight: 800; color: #0f172a; margin: 0 0 10px; }
        .activation-text, .edit-name-subtitle, .delete-student-message { font-size: 0.95rem; color: #475569; margin: 0 0 16px; line-height: 1.6; }
        .activation-text strong, .edit-name-subtitle strong, .delete-student-message strong { color: #1e293b; }
        .delete-student-message strong { color: #dc2626; }
        .activation-test-info { background: #f8fafc; border-radius: 12px; padding: 14px 16px; margin-bottom: 18px; text-align: right; }
        .ati-row { display: flex; justify-content: space-between; font-size: 0.88rem; padding: 4px 0; color: #64748b; }
        .ati-row strong { color: #1e293b; }
        .activation-actions, .edit-name-actions, .delete-student-actions { display: flex; gap: 10px; justify-content: center; margin-top: 8px; }
        .activation-actions .btn-secondary, .activation-actions .btn-primary,
        .edit-name-actions .btn-secondary, .edit-name-actions .btn-primary,
        .delete-student-actions .btn-secondary, .delete-student-actions .btn-danger { padding: 10px 24px; font-size: 0.88rem; }
        .edit-name-form { display: flex; flex-direction: column; gap: 8px; margin-bottom: 22px; text-align: right; }
        .edit-name-form label { font-size: 0.85rem; font-weight: 700; color: #334155; }
        .edit-name-form input, .styled-select {
          width: 100%; padding: 12px 14px; border-radius: 10px;
          border: 1px solid #cbd5e1; font-family: inherit;
          font-size: 0.95rem; outline: none; background: #fff; color: #0f172a;
        }
        .edit-name-form input:focus, .styled-select:focus { border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59,130,246,0.12); }
        .delete-student-warning {
          background: #fef2f2; border: 1px solid #fecaca; color: #991b1b;
          padding: 12px 14px; border-radius: 12px;
          font-size: 0.82rem; font-weight: 600;
          margin-bottom: 22px; text-align: right; line-height: 1.6;
        }
        @media (max-width: 480px) {
          .name-actions { opacity: 1; }
          .actions-row { flex-direction: column; align-items: stretch; }
        }
      `}</style>
    </div>
  );
}