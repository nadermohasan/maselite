import { Capacitor } from "@capacitor/core";

// هل العنصر input/textarea/select/contenteditable؟
const isInput = (el) => {
  if (!el) return false;
  const tag = el.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    el.isContentEditable === true
  );
};

/**
 * يفعّل منع النسخ/القص/القائمة/التحديد
 *
 * @param {object} opts
 * @param {boolean} opts.strict
 *   - true: يمنع حتى نسخ القيم من داخل الـinputs
 *   - false: يسمح بالنسخ من الـinputs فقط
 * @param {boolean} opts.allowPasteInInputs
 *   - true: يسمح باللصق في الـinputs (لتسهيل التعديل)
 *   - false: يمنع اللصق تماماً
 * @returns {function} cleanup — استدعيه لإلغاء الحماية
 */
export function enableCopyProtection({
  strict = true,
  allowPasteInInputs = true,
} = {}) {
  // على الويب: ما نعملش حاجة (المستخدم يقدر يفتح DevTools)
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  // 1) Copy / Cut
  const handleCopy = (e) => {
    // لو داخل input و strict=false → اسمح
    if (isInput(e.target) && !strict) return;
    e.preventDefault();
    return false;
  };

  // 2) Paste
  const handlePaste = (e) => {
    if (allowPasteInInputs && isInput(e.target)) return;
    e.preventDefault();
    return false;
  };

  // 3) Context menu (long-press / right-click)
  const handleContextMenu = (e) => {
    e.preventDefault();
    return false;
  };

  // 4) Selection start — نمنع التحديد برّه الـinputs دايماً
  const handleSelectStart = (e) => {
    if (isInput(e.target)) return;
    e.preventDefault();
    return false;
  };

  // 5) Drag start (سحب نص/صورة)
  const handleDragStart = (e) => {
    e.preventDefault();
    return false;
  };

  // نربط كل الـlisteners
  document.addEventListener("copy", handleCopy);
  document.addEventListener("cut", handleCopy);
  document.addEventListener("paste", handlePaste);
  document.addEventListener("contextmenu", handleContextMenu);
  document.addEventListener("selectstart", handleSelectStart);
  document.addEventListener("dragstart", handleDragStart);

  // cleanup
  return () => {
    document.removeEventListener("copy", handleCopy);
    document.removeEventListener("cut", handleCopy);
    document.removeEventListener("paste", handlePaste);
    document.removeEventListener("contextmenu", handleContextMenu);
    document.removeEventListener("selectstart", handleSelectStart);
    document.removeEventListener("dragstart", handleDragStart);
  };
}