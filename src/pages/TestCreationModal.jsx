import { useState, useEffect, useMemo } from "react";
import { supabase } from "../supabaseClient";
import { toast } from "react-hot-toast";
import { Search, Check, X, Filter, AlertTriangle, Award, FileText } from "lucide-react";

const CLASSIFICATIONS = ["Reading", "Grammar", "Vocabulary"];

export default function TestCreationModal({ isOpen, onClose, onCreated, teacherId }) {
  const [questions, setQuestions] = useState([]);
  const [passages, setPassages] = useState([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [subjectId, setSubjectId] = useState(null);

  const [filterClassification, setFilterClassification] = useState("");
  const [filterUnit, setFilterUnit] = useState("");
  const [filterSearch, setFilterSearch] = useState("");
  const [sortBy, setSortBy] = useState("classification");

  const [title, setTitle] = useState("");
  const [totalMarks, setTotalMarks] = useState(40);
  const [selectedQuestions, setSelectedQuestions] = useState({});
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const load = async () => {
      setLoadingQuestions(true);
      try {
        const { data: subject } = await supabase
          .from("subjects").select("id, name").ilike("name", "%إنجليزية%").single();
        if (!subject) throw new Error("لا توجد مادة إنجليزية");
        setSubjectId(subject.id);

        const { data: qs, error: qErr } = await supabase
          .from("questions")
          .select("id, question_text, classification, unit_number, passage_id, degree, branch, options, correct_option")
          .eq("subject_id", subject.id)
          .eq("is_active", true)
          .order("unit_number", { ascending: true });
        if (qErr) throw qErr;
        setQuestions(qs || []);

        const { data: ps } = await supabase.from("passages").select("id, title");
        setPassages(ps || []);
      } catch (err) {
        toast.error("فشل جلب الأسئلة: " + err.message);
      } finally {
        setLoadingQuestions(false);
      }
    };
    load();
    setSelectedQuestions({});
    setTitle("");
    setTotalMarks(40);
    setFilterClassification("");
    setFilterUnit("");
    setFilterSearch("");
    setSortBy("classification");
  }, [isOpen]);

  const passageMap = useMemo(() => {
    const m = {};
    passages.forEach((p) => { m[p.id] = p; });
    return m;
  }, [passages]);

  const filteredQuestions = useMemo(() => {
    let list = [...questions];
    if (filterClassification) list = list.filter((q) => q.classification === filterClassification);
    if (filterUnit) list = list.filter((q) => String(q.unit_number) === String(filterUnit));
    if (filterSearch) {
      const t = filterSearch.toLowerCase();
      list = list.filter((q) => (q.question_text || "").toLowerCase().includes(t));
    }
    if (sortBy === "classification") {
      const order = { Reading: 0, Vocabulary: 1, Grammar: 2 };
      list.sort((a, b) => (order[a.classification] ?? 9) - (order[b.classification] ?? 9));
    } else if (sortBy === "unit") {
      list.sort((a, b) => (a.unit_number || 999) - (b.unit_number || 999));
    }
    return list;
  }, [questions, filterClassification, filterUnit, filterSearch, sortBy]);

  const totalSelectedDegrees = useMemo(
    () => Object.values(selectedQuestions).reduce((s, d) => s + Number(d || 0), 0),
    [selectedQuestions]
  );
  const selectedCount = Object.keys(selectedQuestions).length;
  const remainingMarks = totalMarks - totalSelectedDegrees;
  const canCreate = title.trim() && selectedCount > 0 && remainingMarks === 0 && !creating;

  const toggleQuestion = (q) => {
    setSelectedQuestions((prev) => {
      const copy = { ...prev };
      if (copy[q.id] !== undefined) delete copy[q.id];
      else copy[q.id] = 1;
      return copy;
    });
  };

  const setDegree = (qid, v) =>
    setSelectedQuestions((prev) => ({ ...prev, [qid]: Number(v) || 0 }));

  const handleCreate = async () => {
    if (!canCreate) return;
    setCreating(true);
    try {
      await supabase
        .from("tests")
        .update({ is_open: false, is_active: false, closed_at: new Date().toISOString() })
        .eq("is_open", true);

      const { data: newTest, error: te } = await supabase
        .from("tests")
        .insert([{
          title: title.trim(),
          subject_id: subjectId,
          total_marks: Number(totalMarks),
          questions_count: selectedCount,
          is_open: true,
          is_active: true,
          created_by: teacherId,
        }])
        .select().single();
      if (te) throw te;

      const selected = Object.entries(selectedQuestions).map(([qid, deg]) => {
        const q = questions.find((x) => String(x.id) === String(qid));
        return { q, deg: Number(deg) };
      });

      const reading = selected.filter((x) => x.q.classification === "Reading");
      const vocab = selected.filter((x) => x.q.classification === "Vocabulary");
      const grammar = selected.filter((x) => x.q.classification === "Grammar");

      const pMap = new Map();
      reading.forEach((x) => {
        const pid = x.q.passage_id || `__standalone_${x.q.id}`;
        if (!pMap.has(pid)) pMap.set(pid, []);
        pMap.get(pid).push(x);
      });
      const readingOrdered = [];
      for (const arr of pMap.values()) readingOrdered.push(...arr);

      const finalOrder = [...readingOrdered, ...vocab, ...grammar];

      const records = finalOrder.map((x, idx) => ({
        test_id: newTest.id,
        question_id: x.q.id,
        degree: x.deg,
        order_index: idx,
      }));

      const { error: tqe } = await supabase.from("test_questions").insert(records);
      if (tqe) {
        await supabase.from("tests").delete().eq("id", newTest.id);
        throw tqe;
      }

      toast.success("تم إنشاء الاختبار بنجاح ✅");
      onCreated?.(newTest);
      onClose?.();
    } catch (err) {
      console.error(err);
      toast.error("فشل الإنشاء: " + err.message);
    } finally {
      setCreating(false);
    }
  };

  if (!isOpen) return null;

  const uniqueUnits = Array.from(new Set(questions.map((q) => q.unit_number).filter(Boolean)))
    .sort((a, b) => a - b);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="tcm-modal" onClick={(e) => e.stopPropagation()}>
        <div className="tcm-header">
          <div className="tcm-icon"><FileText size={24} /></div>
          <h2>إنشاء اختبار جديد</h2>
          <button className="tcm-close" onClick={onClose}><X size={20} /></button>
        </div>

        <div className="tcm-section">
          <h3>إعدادات الاختبار</h3>
          <div className="tcm-grid">
            <div className="tcm-field">
              <label>عنوان الاختبار *</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)}
                placeholder="مثال: اختبار الوحدة الأولى" />
            </div>
            <div className="tcm-field">
              <label>إجمالي الدرجات *</label>
              <input type="number" value={totalMarks}
                onChange={(e) => setTotalMarks(Number(e.target.value) || 0)} min="1" />
            </div>
          </div>
        </div>

        <div className="tcm-section">
          <h3><Filter size={16} /> فلاتر الأسئلة</h3>
          <div className="tcm-filters">
            <div className="tcm-filter">
              <label>التصنيف</label>
              <select value={filterClassification} onChange={(e) => setFilterClassification(e.target.value)}>
                <option value="">الكل</option>
                {CLASSIFICATIONS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="tcm-filter">
              <label>الوحدة</label>
              <select value={filterUnit} onChange={(e) => setFilterUnit(e.target.value)}>
                <option value="">الكل</option>
                {uniqueUnits.map((u) => <option key={u} value={u}>الوحدة {u}</option>)}
              </select>
            </div>
            <div className="tcm-filter">
              <label>بحث</label>
              <div style={{ position: "relative" }}>
                <Search size={14} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
                <input type="text" value={filterSearch} onChange={(e) => setFilterSearch(e.target.value)}
                  placeholder="نص السؤال..." style={{ paddingRight: 32 }} />
              </div>
            </div>
            <div className="tcm-filter">
              <label>ترتيب حسب</label>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="classification">التصنيف</option>
                <option value="unit">الوحدة</option>
              </select>
            </div>
          </div>
        </div>

        <div className={`tcm-summary ${remainingMarks === 0 && selectedCount > 0 ? "ok" : remainingMarks < 0 ? "over" : "pending"}`}>
          <span>مختار: <strong>{selectedCount}</strong></span>
          <span>مجموع الدرجات: <strong>{totalSelectedDegrees} / {totalMarks}</strong></span>
          <span>المتبقي: <strong>{remainingMarks}</strong></span>
          {remainingMarks !== 0 && selectedCount > 0 && (
            <span className="tcm-warn"><AlertTriangle size={14} />
              {remainingMarks > 0 ? `أضف ${remainingMarks} درجة` : `زائد بـ ${Math.abs(remainingMarks)}`}
            </span>
          )}
        </div>

        <div className="tcm-table-wrap">
          {loadingQuestions ? (
            <div className="tcm-loading">جاري التحميل...</div>
          ) : filteredQuestions.length === 0 ? (
            <div className="tcm-loading">لا توجد أسئلة مطابقة</div>
          ) : (
            <table className="tcm-table">
              <thead>
                <tr>
                  <th></th>
                  <th>#</th>
                  <th>السؤال</th>
                  <th>التصنيف</th>
                  <th>الوحدة</th>
                  <th>القطعة</th>
                  <th>الدرجة</th>
                </tr>
              </thead>
              <tbody>
                {filteredQuestions.map((q, idx) => {
                  const sel = selectedQuestions[q.id] !== undefined;
                  const pTitle = q.passage_id ? (passageMap[q.passage_id]?.title || `#${q.passage_id}`) : "—";
                  return (
                    <tr key={q.id} className={sel ? "selected" : ""}>
                      <td><input type="checkbox" checked={sel} onChange={() => toggleQuestion(q)} /></td>
                      <td>{idx + 1}</td>
                      <td className="tcm-qtext">{(q.question_text || "").slice(0, 70)}</td>
                      <td>
                        <span className={`tcm-badge tcm-${(q.classification || "").toLowerCase()}`}>
                          {q.classification || "—"}
                        </span>
                      </td>
                      <td>{q.unit_number || "—"}</td>
                      <td>{pTitle}</td>
                      <td>
                        {sel && (
                          <input type="number" value={selectedQuestions[q.id]}
                            onChange={(e) => setDegree(q.id, e.target.value)}
                            min="0.5" step="0.5" className="tcm-degree" />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="tcm-footer">
          <button className="tcm-btn-secondary" onClick={onClose} disabled={creating}>إلغاء</button>
          <button className="tcm-btn-primary" onClick={handleCreate} disabled={!canCreate}>
            {creating ? "جاري الإنشاء..." : <><Award size={16} /> إنشاء الاختبار</>}
          </button>
        </div>
      </div>

      <style>{`
         .modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  padding: 20px;
  animation: tcmFadeIn 0.2s ease-out;
}
@keyframes tcmFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
        .tcm-modal { background:#fff; border-radius:24px; width:100%; max-width:1100px; max-height:92vh; overflow-y:auto; padding:24px; box-shadow:0 25px 60px rgba(15,23,42,0.3); direction:rtl; }
        .tcm-header { display:flex; align-items:center; gap:12px; margin-bottom:20px; }
        .tcm-icon { width:44px; height:44px; border-radius:12px; background:linear-gradient(135deg,#dbeafe,#bfdbfe); color:#1d4ed8; display:flex; align-items:center; justify-content:center; }
        .tcm-header h2 { margin:0; font-size:1.3rem; color:#0f172a; flex:1; }
        .tcm-close { background:#f1f5f9; border:none; width:36px; height:36px; border-radius:10px; cursor:pointer; display:flex; align-items:center; justify-content:center; color:#64748b; }
        .tcm-close:hover { background:#fee2e2; color:#dc2626; }
        .tcm-section { margin-bottom:18px; }
        .tcm-section h3 { display:flex; align-items:center; gap:6px; font-size:0.95rem; color:#334155; margin-bottom:10px; }
        .tcm-grid { display:grid; grid-template-columns:2fr 1fr; gap:12px; }
        .tcm-field { display:flex; flex-direction:column; gap:4px; }
        .tcm-field label { font-size:0.8rem; font-weight:700; color:#475569; }
        .tcm-field input { padding:10px 12px; border-radius:10px; border:1px solid #cbd5e1; font-family:inherit; outline:none; }
        .tcm-filters { display:grid; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:12px; background:#f8fafc; padding:14px; border-radius:14px; }
        .tcm-filter { display:flex; flex-direction:column; gap:4px; }
        .tcm-filter label { font-size:0.8rem; font-weight:700; color:#475569; }
        .tcm-filter input, .tcm-filter select { padding:8px 12px; border-radius:8px; border:1px solid #cbd5e1; font-family:inherit; background:#fff; }
        .tcm-summary { display:flex; align-items:center; gap:16px; padding:12px 18px; border-radius:12px; margin-bottom:14px; flex-wrap:wrap; font-size:0.88rem; }
        .tcm-summary.ok { background:#dcfce7; color:#16a34a; }
        .tcm-summary.over { background:#fee2e2; color:#dc2626; }
        .tcm-summary.pending { background:#fef3c7; color:#92400e; }
        .tcm-warn { display:flex; align-items:center; gap:4px; font-weight:700; margin-right:auto; }
        .tcm-table-wrap { border:1px solid #e2e8f0; border-radius:14px; overflow:hidden; max-height:400px; overflow-y:auto; margin-bottom:16px; }
        .tcm-loading { padding:40px; text-align:center; color:#64748b; }
        .tcm-table { width:100%; border-collapse:collapse; font-size:0.85rem; }
        .tcm-table th { background:#f8fafc; padding:10px; text-align:right; font-weight:700; color:#475569; position:sticky; top:0; z-index:1; }
        .tcm-table td { padding:8px 10px; border-top:1px solid #f1f5f9; text-align:right; }
        .tcm-table tr.selected { background:#eff6ff; }
        .tcm-table input[type="checkbox"] { width:18px; height:18px; cursor:pointer; }
        .tcm-qtext { max-width:400px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .tcm-badge { display:inline-block; padding:3px 10px; border-radius:10px; font-size:0.78rem; font-weight:700; }
        .tcm-reading { background:#e0e7ff; color:#4338ca; }
        .tcm-grammar { background:#fce7f3; color:#be185d; }
        .tcm-vocabulary { background:#d1fae5; color:#047857; }
        .tcm-degree { width:70px; padding:4px 8px; border-radius:6px; border:1px solid #cbd5e1; text-align:center; font-family:inherit; }
        .tcm-footer { display:flex; gap:10px; justify-content:flex-end; }
        .tcm-btn-primary { display:inline-flex; align-items:center; gap:8px; padding:10px 22px; background:#2563eb; color:#fff; border:none; border-radius:10px; font-family:inherit; font-weight:700; cursor:pointer; }
        .tcm-btn-primary:disabled { opacity:0.5; cursor:not-allowed; }
        .tcm-btn-secondary { padding:10px 22px; background:#fff; color:#475569; border:1px solid #cbd5e1; border-radius:10px; font-family:inherit; font-weight:700; cursor:pointer; }
        @media (max-width:768px){ .tcm-grid{grid-template-columns:1fr;} .tcm-modal{padding:16px;} }
      `}</style>
    </div>
  );
}