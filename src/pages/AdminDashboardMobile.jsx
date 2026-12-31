import React, {
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { supabase } from "../supabaseClient";
import { useNavigate } from "react-router-dom";
import { Capacitor } from "@capacitor/core";
import { App as CapacitorApp } from "@capacitor/app";
import { toast } from "../utils/toast";
import {
  Users,
  Home,
  CalendarDays,
  CheckCircle,
  CheckCircle2,
  ArrowUpLeft,
  Search,
  Award,
  Trash2,
  Play,
  Pencil,
  Check,
  X,
  FileText,
  Clock,
  Download,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Filter,
  BarChart3,
  Settings,
  LogOut,
  FlaskConical,
  BookOpen,
  AlertTriangle,
  RefreshCw,
  UserCheck,
  Phone,
  ChevronLeft,
  ChevronRight,
  School as SchoolIcon,
  Shield,
  SlidersHorizontal,
  Smartphone,
  Info,
  UserPlus,
  ChevronDown,
  ClipboardList,
  Moon,
} from "lucide-react";
import * as XLSX from "xlsx";
import LoadingScreen from "../components/LoadingScreen";
import { useBackButton } from "../hooks/useBackButton";
import { triggerHaptic, triggerNotificationHaptic } from "../utils/haptics";

const ADMIN_BACK_EXIT_WINDOW_MS = 5000;
const ADMIN_BACK_EXIT_STORAGE_KEY = "ma-admin-back-exit-at";

function readAdminBackExitTimestamp() {
  try {
    const timestamp = Number(window.sessionStorage.getItem(ADMIN_BACK_EXIT_STORAGE_KEY));
    if (!Number.isFinite(timestamp) || timestamp <= 0) return 0;
    return Date.now() - timestamp <= ADMIN_BACK_EXIT_WINDOW_MS ? timestamp : 0;
  } catch {
    return 0;
  }
}

// ============================================================
// Admin language support
// ============================================================
const ADMIN_TRANSLATIONS_EN = {
  "جارٍ التحقق من الصلاحيات...": "Checking permissions...",
  "نجهّز لوحة الإدارة...": "Preparing the admin dashboard...",
  "شعار منصة النخبة": "Elite platform logo",
  "تحديث البيانات": "Refresh data",
  "تم تحديث الصفحة. اضغط رجوع مرة أخرى للخروج.": "Page refreshed. Press Back again to exit.",
  "التنقل الرئيسي": "Main navigation",
  الرئيسية: "Home",
  الطلاب: "Students",
  الكشوف: "Grade sheets",
  الإعدادات: "Settings",
  "بحث عن طالب": "Search for a student",
  "ترتيب الطلاب": "Sort students",
  "اضغط على الخيار نفسه مرتين لتبديل الاتجاه":
    "Tap the same option again to reverse the order",
  "فلترة الطلاب": "Filter students",
  "الفرع الدراسي": "Academic track",
  "يمكن اختيار فرع واحد": "Select one track",
  "المدرسة / المركز": "School / Center",
  "يمكن اختيار جهة واحدة": "Select one organization",
  "مسح الفلاتر": "Clear filters",
  عرض: "Show",
  طالب: "student",
  "تأكيد إلغاء التفعيل": "Confirm deactivation",
  "إلغاء التفعيل؟": "Deactivate access?",
  "سيتم إلغاء تفعيل الطالب": "Access will be revoked for the student",
  "من اختبار": "from test",
  "فقط.": "only.",
  "⚠️ سيتم حذف إجاباته إن وُجدت.":
    "⚠️ The student’s answers, if any, will be deleted.",
  إلغاء: "Cancel",
  "إعادة تفعيل الطالب": "Reactivate student",
  "سيتمكن الطالب من الاختبار مرة أخرى":
    "The student will be able to take the test again",
  "الدرجة الحالية:": "Current score:",
  "عند التسليم سيتم احتساب الدرجة الأعلى بين الدرجتين":
    "The higher of the two scores will be kept after submission",
  "اختر المدرسة / المركز": "Choose a school / center",
  "المتوسط": "Average",
  "الأعلى": "Highest",
  "نسبة النجاح": "Pass rate",
  "حذف الكشف": "Delete grade sheet",
  "عرض الكشف": "View grade sheet",
  "جارٍ تسجيل الخروج...": "Signing out...",
  "يتم إنهاء جلستك بأمان...": "Securely ending your session...",
  "تفعيل الاختبار": "Activate test",
  "تأكيد تفعيل الطلاب": "Confirm student activation",
  "مراجعة قبل التنفيذ": "Review before applying",
  "الاختبار المستهدف": "Target test",
  "طالب سيتم تحديث حالة وصولهم": "students will have their access updated",
  "تفعيل لأول مرة": "First-time activation",
  "إعادة تفعيل مكتملين": "Reactivate completed students",
  "سيتمكن الطلاب من الدخول إلى الاختبار بعد التفعيل. إعادة تفعيل من أكملوا الاختبار ستسمح لهم بالمحاولة مجدداً مع الاحتفاظ بأفضل درجة.":
    "Students can access the test after activation. Reactivating completed students allows another attempt while keeping their highest score.",
  "تأكيد التفعيل": "Confirm activation",
  "إجراءات الطالب": "Student actions",
  "ملف الطالب": "Student profile",
  "رقم التواصل": "Contact number",
  "حالة الطالب في الاختبار المحدد": "Student status in the selected test",
  "إدارة الحساب": "Account management",
  "ماذا تريد أن تعدّل؟": "What would you like to edit?",
  "3 خيارات": "3 options",
  "تعديل اسم الطالب": "Edit student name",
  "تغيير الاسم الظاهر في المنصة": "Change the name shown on the platform",
  "تعديل المدرسة أو المركز": "Edit school or center",
  "تحديث جهة الطالب التعليمية": "Update the student’s educational institution",
  "تعديل رقم الجوال": "Edit phone number",
  "تحديث رقم التواصل مع الطالب": "Update the student’s contact number",
  "حذف حساب الطالب": "Delete student account",
  "حذف الحساب وجميع سجلاته المرتبطة نهائياً":
    "Permanently delete the account and all related records",
  "تعديل بيانات الطالب": "Edit student details",
  "سيتم حفظ التغيير مباشرة في ملف الطالب.":
    "Changes will be saved directly to the student’s profile.",
  "الحقل المطلوب تحديثه": "Field to update",
  "القيمة الحالية": "Current value",
  "القيمة الجديدة": "New value",
  "اختر المدرسة أو المركز": "Choose a school or center",
  "راجع القيمة الجديدة قبل الحفظ للتأكد من صحة بيانات الطالب.":
    "Review the new value before saving to ensure the student’s information is correct.",
  "تأكيد الحذف": "Confirm deletion",
  "تعديل الملف الشخصي": "Edit profile",
  "بيانات حساب المسؤول": "Administrator account details",
  "حدّث معلومات الدخول والبيانات الشخصية بأمان.":
    "Securely update your login and personal details.",
  "المعلومات الأساسية": "Basic information",
  "تظهر هذه البيانات داخل لوحة الإدارة":
    "This information appears in the admin dashboard",
  "الاسم الكامل": "Full name",
  "أدخل الاسم الكامل": "Enter full name",
  "اسم المستخدم": "Username",
  "يُستخدم لتسجيل الدخول، وقد يتطلب تأكيد البريد الإلكتروني.":
    "Used to sign in; email confirmation may be required.",
  "تغيير كلمة المرور": "Change password",
  "اترك الحقول فارغة إذا لم ترغب بتغييرها":
    "Leave these fields blank if you do not want to change it",
  "كلمة المرور الجديدة": "New password",
  "6 أحرف على الأقل": "At least 6 characters",
  "تأكيد كلمة المرور": "Confirm password",
  "أعد كتابة كلمة المرور": "Re-enter password",
  "إغلاق النافذة": "Close dialog",
  "لوحة الإدارة": "Admin dashboard",
  "إدارة الطلاب": "Student management",
  "تابع التسجيلات والاختبارات من مكان واحد.":
    "Track registrations and tests in one place.",
  "طالب مسجّل": "Registered students",
  "عرض الطلاب": "View students",
  "اختبار نشط الآن": "Active test now",
  "آخر طالب سجّل": "Latest registered student",
  "عرض الكل": "View all",
  "لا يوجد طلاب مسجلون بعد": "No students registered yet",
  "سيظهر هنا أحدث طالب فور إتمام التسجيل.":
    "The latest student will appear here after registration.",
  "متابعة الاختبارات النشطة": "Active test monitoring",
  "حالة الطلاب في كل اختبار مفتوح": "Student status in each open test",
  الإحصائيات: "Statistics",
  "لا توجد اختبارات نشطة حالياً": "There are no active tests right now",
  "عند فتح اختبار سيظهر هنا لمتابعة تفعيل الطلاب وتقدمهم.":
    "Open tests will appear here so you can monitor student access and progress.",
  "عرض الكشوف": "View grade sheets",
  سؤال: "questions",
  درجة: "marks",
  "مفتوح الآن": "Open now",
  "طالب ضمن الاختبار": "students in this test",
  "الطلاب الذين بدأوا الاختبار أو أكملوه":
    "Students who have started or completed the test",
  "تم التسليم": "Submitted",
  "قيد الحل": "In progress",
  "لم يبدأ بعد": "Not started",
  "عرض الطلاب المفعّل لهم الاختبار": "View students activated for this test",
  "تابع أداء الطلاب وإدارة الوصول إلى الاختبار.":
    "Monitor student performance and manage test access.",
  "عرض تفاصيل الاختبار": "View test details",
  "مساحة الاختبارات": "Tests",
  "لا يوجد اختبار مفتوح": "No open test",
  "يمكنك مراجعة الكشوف السابقة ومتابعة نتائج الطلاب.":
    "You can review previous grade sheets and track student results.",
  "استعراض الكشوف": "Browse grade sheets",
  "اختبار التفعيل": "Test activation",
  "اختر الاختبار الذي تريد إدارة طلابه":
    "Choose the test whose students you want to manage",
  "مسجلين اليوم": "Registered today",
  "أنهوا الاختبار": "Completed the test",
  "ابحث عن الطلاب وتابع حالة تفعيلهم بسهولة.":
    "Search for students and easily track their activation status.",
  "ابحث باسم الطالب": "Search by student name",
  "البحث عن طالب": "Search for a student",
  "مسح البحث": "Clear search",
  ترتيب: "Sort",
  فلاتر: "Filters",
  "تفعيل حسب المدرسة": "Activate by school",
  "لا يوجد طلاب": "No students found",
  "عرض المزيد من الطلاب": "Load more students",
  رجوع: "Back",
  "ابحث عن طالب في الكشف": "Search students in this sheet",
  "البحث في كشف الدرجات": "Search grade sheet",
  الكل: "All",
  العلمي: "Science",
  الأدبي: "Literary",
  "تصدير Excel": "Export Excel",
  "جارٍ تحميل النتائج": "Loading results",
  "يتم تجهيز كشف الدرجات الآن": "Preparing the grade sheet",
  "لا توجد نتائج": "No results",
  "لا يوجد طلاب يطابقون الفلاتر": "No students match the filters",
  "نتائج الاختبارات": "Test results",
  "الكشوف والدرجات": "Grade sheets & scores",
  "راجع النتائج وتابع أداء الطلاب في كل اختبار.":
    "Review results and track student performance in each test.",
  "جارٍ تحميل الكشوف": "Loading grade sheets",
  "يتم تحديث البيانات": "Updating data",
  "لا توجد كشوف": "No grade sheets",
  "لم يقم المعلم بإنشاء أي اختبار بعد":
    "The teacher has not created any tests yet",
  مفتوح: "Open",
  مغلق: "Closed",
  "الدرجة:": "Score:",
  "العودة للرئيسية": "Back to home",
  "مؤشرات المنصة": "Platform insights",
  "نظرة سريعة على الطلاب والاختبارات المسجلة.":
    "A quick overview of registered students and tests.",
  "نظرة عامة": "Overview",
  "إجمالي الطلاب": "Total students",
  "نشط حالياً": "Currently active",
  "توزيع الفروع": "Track distribution",
  "غير محدد": "Unspecified",
  "الطلاب حسب المدرسة": "Students by school",
  "إجمالي الكشوف": "Total grade sheets",
  "مفتوح حالياً": "Currently open",
  "حسابك وتفضيلاتك": "Your account & preferences",
  "خصص طريقة عرض لوحة الإدارة كما تفضل.":
    "Customize how the admin dashboard looks and works.",
  "مسؤول منصة النخبة": "Elite platform administrator",
  "تخصيص تجربة الاستخدام": "Customize your experience",
  "اضبط طريقة عرض البيانات بما يناسبك": "Adjust how data is displayed",
  "عدد الطلاب في كل دفعة": "Students per batch",
  "يتم تحميل المزيد عند الحاجة": "More students load when needed",
  "الوضع الداكن": "Dark mode",
  "المظهر الداكن مفعّل على لوحة الإدارة":
    "Dark mode is enabled for the admin dashboard",
  "استخدم المظهر الداكن مع جميع صفحات اللوحة":
    "Use dark mode across all dashboard pages",
  "إظهار أرقام الهواتف": "Show phone numbers",
  "عرض رقم الطالب ضمن بيانات القائمة":
    "Show the student’s phone number in the list",
  "الاهتزاز عند التفاعل": "Haptic feedback",
  "تغذية لمسية على الأجهزة المدعومة": "Haptic feedback on supported devices",
  "التطبيق والبيانات": "App & data",
  "إجراءات ومعلومات عامة": "General actions and information",
  "إحصائيات المنصة": "Platform statistics",
  "عرض ملخص أعداد الطلاب والاختبارات": "View a summary of students and tests",
  "تحديث بيانات اللوحة": "Refresh dashboard data",
  "مزامنة الطلاب والكشوف والإحصائيات":
    "Sync students, grade sheets, and statistics",
  "الإصدار 1.0.0 · لوحة الإدارة": "Version 1.0.0 · Admin dashboard",
  "تسجيل الخروج": "Log out",
  "تفضيلات المظهر والعرض تُحفظ على هذا الجهاز فقط":
    "Display preferences are saved on this device only",
  الأقدم: "Oldest first",
  الأحدث: "Newest first",
  تصاعدي: "Ascending",
  تنازلي: "Descending",
  "الفلتر مفعّل": "Filter is active",
  "اضغط لتفعيل هذا الفرع": "Tap to filter by this track",
  "اضغط لتفعيل هذه الجهة": "Tap to filter by this institution",
  "لا يوجد اختبار محدد للتفعيل": "No test selected for activation",
  "جارٍ التفعيل...": "Activating...",
  "جارٍ التنفيذ...": "Processing...",
  تفعيل: "Activate",
  "إلغاء التفعيل": "Deactivate",
  "قيد الحل": "In progress",
  "لا توجد سجلات مطابقة": "No matching records",
  "جرب تغيير البحث أو الفلاتر": "Try changing your search or filters",
  "لم يتم تسجيل أي طالب بعد": "No students have registered yet",
  "الطلاب المفعّل لهم الاختبار": "Students activated for this test",
  "قائمة الطلاب": "Student list",
  "تفعيل الكل": "Activate all",
  "مفعّل ولم يبدأ": "Activated · not started",
  "أكمل الاختبار": "Completed the test",
  "بانتظار التفعيل": "Awaiting activation",
  "غير مفعّل": "Not activated",
  "مفعّل بالفعل": "Already activated",
  "طالب مسجل في المنصة": "Student registered on the platform",
  "اكتب اسم الطالب بالكامل": "Enter the student’s full name",
  "أدخل رقم الجوال": "Enter phone number",
  الاسم: "Name",
  الفرع: "Track",
  المدرسة: "School",
  "تاريخ التسجيل": "Registration date",
  "تاريخ الدخول": "Entry date",
  "وقت الدخول": "Entry time",
  "غير معروف": "Unknown",
  "غير محددة": "Not specified",
  "اختبار بدون عنوان": "Untitled test",
  "صباح الخير": "Good morning",
  "مساء الخير": "Good afternoon",
  "أهلاً بعودتك": "Welcome back",
  "مدير النظام": "Administrator",
  "لغة التطبيق": "App language",
  "اختر اللغة التي تفضّل استخدامها في لوحة الإدارة":
    "Choose the language you prefer for the admin dashboard",
  العربية: "Arabic",
  English: "English",
  "Bayareq Private School": "Bayareq Private School",
  "مدرسة بيارق الخاصة": "Bayareq Private School",
  "مركز النخبة التعليمي": "Elite Educational Center",
  "مركز الصخرة تل الهوا": "Al-Sakhra Center · Tal Al-Hawa",
  "تم الحفظ": "Saved",
  "الاختبار المحدد": "Selected test",
  "كشف الدرجات": "Grades Sheet",
  "جاري الإلغاء...": "Deactivating...",
  "نعم، ألغِ التفعيل": "Yes, deactivate",
  "جاري...": "Working...",
  "إعادة التفعيل": "Reactivate",
  "تفعيل طلاب المدرسة": "Activate school students",
  "تفعيل جميع الطلاب": "Activate all students",
  "حساب طالب على منصة النخبة": "Student account on Elite platform",
  "غير مضاف": "Not added",
  "حفظ التغييرات": "Save changes",
  "جارٍ حفظ التعديلات": "Saving changes...",
  حفظ: "Save",
  راسب: "Fail",
  مقبول: "Pass",
  جيد: "Good",
  "جيد جداً": "Very good",
  ممتاز: "Excellent",
  الطالب: "student",
  "رقم الجوال": "Phone number",
  "إجراءات التفعيل للاختبار": "Activation actions for test",
  يعرض: "Showing",
  من: "of",
  إضافة: "Add",
  "طالب إلى القائمة": "students to the list",
  "تحميل بقية القائمة": "Load the rest of the list",
  "طالب إضافي": "additional students",
  "عرض خيارات الطالب": "View options for student",
  "المزيد من خيارات": "More options for",
  "عرض الطالب": "View student",
  "نتيجة الطالب": "Result for student",
  "نسبة الطالب": "Student percentage",
  "سيتم تطبيق الإجراء على الطلاب الظاهرين ضمن القائمة الحالية.":
    "This action will apply to the students currently shown in the list.",
  تعديل: "Edit",
  "طالب غير معروف": "Unknown student",
  "إدارة المنصة": "Platform management",
  "إدارة بيانات الحساب": "Account details",
  "اختبار مفتوح": "Open test",
  "اختيار الاختبار الذي ستتم إدارة تفعيلاته":
    "Select the test whose activations you want to manage",
  "اسم الطالب": "Student name",
  "المدرسة أو المركز": "School or center",
  "جاري الحذف...": "Deleting...",
  "جارٍ حفظ التغييرات": "Saving changes...",
  "حذف الطالب؟": "Delete this student?",
  "حذف الكشف؟": "Delete this grade sheet?",
  'سيتم حذف الطالب "': 'The student "',
  '" وجميع تفعيلاته ودرجاته نهائياً.':
    '" and all related activations and grades will be permanently deleted.',
  "سيتم حذف الكشف وجميع التفعيلات والدرجات نهائياً. لا يمكن التراجع.":
    "This grade sheet and all related activations and grades will be permanently deleted. This action cannot be undone.",
  "طالب غير محدد": "No student selected",
  "نعم، احذف": "Yes, delete",
  " بنجاح": "successfully",
  " طالب": " student",
  " بحاجة للتفعيل لهذا الاختبار": " need activation for this test",
  "اختر اختباراً مفتوحاً أولاً": "Select an open test first",
  "اسم المستخدم مطلوب": "Username is required",
  "اسم المستخدم: من 3 إلى 20 حرفاً": "Username must be 3–20 characters",
  "الاسم مطلوب": "Name is required",
  "الطالب غير مفعّل حالياً": "This student is not currently activated",
  "الطالب لم يكمل الاختبار بعد": "This student has not completed the test yet",
  "الطالب مفعّل بالفعل لهذا الاختبار":
    "This student is already activated for this test",
  "القيمة مطلوبة": "A value is required",
  "الكشف غير موجود": "Grade sheet not found",
  "تعذر التحقق من جلسة الدخول. يرجى المحاولة مرة أخرى.":
    "Could not verify your session. Please try again.",
  "تعذر تحديث الإحصائيات": "Could not update statistics",
  "تعذر تحديث بعض بيانات اللوحة": "Could not update some dashboard data",
  "تعذر تحديث حالات تفعيل الطلاب":
    "Could not update student activation statuses",
  "تعذر تحميل الاختبارات المفتوحة": "Could not load open tests",
  "تعذر تحميل قائمة الطلاب": "Could not load the student list",
  "تعذر تحميل كشوف الاختبارات": "Could not load grade sheets",
  "تعذر تسجيل الخروج. حاول مرة أخرى.": "Could not sign out. Please try again.",
  "تم إعادة التفعيل!": "Reactivated!",
  "تم إلغاء التفعيل": "Activation cancelled",
  "تم التحديث ✅": "Updated ✅",
  "تم التصدير ✅": "Exported ✅",
  "تم تحديث الملف الشخصي ✅": "Profile updated ✅",
  "تم تفعيل ": "Activated ",
  "تم تفعيل الطالب للاختبار: ": "Student activated for test: ",
  "تم حذف الطالب": "Student deleted",
  "تم حذف الكشف": "Grade sheet deleted",
  "تم حفظ البيانات. افتح رابط التأكيد المرسل إلى البريد الجديد لإتمام تغيير اسم المستخدم.":
    "Your changes were saved. Open the confirmation link sent to your new email address to finish changing your username.",
  "خطأ غير معروف": "Unknown error",
  "غير مصرح لك بالدخول": "You are not authorized to access this page",
  "فشل إعادة التفعيل: ": "Failed to reactivate: ",
  "فشل الإلغاء: ": "Failed to cancel activation: ",
  "فشل التحديث": "Update failed",
  "فشل التصدير: ": "Export failed: ",
  "فشل التفعيل: ": "Activation failed: ",
  "فشل الحذف: ": "Delete failed: ",
  "فشل الحفظ: ": "Save failed: ",
  "فشل جلب الكشف: ": "Failed to load grade sheet: ",
  '" بحاجة للتفعيل لهذا الاختبار': '" need activation for this test',
  "كلمة المرور: 6 أحرف على الأقل": "Password must be at least 6 characters",
  "كلمتا المرور غير متطابقتين": "Passwords do not match",
  "لا توجد بيانات للتصدير": "No data to export",
  "لا يوجد اختبار مفتوح حالياً": "There is no test open right now",
  "لا يوجد طلاب بحاجة إلى التفعيل لهذا الاختبار":
    "No students need activation for this test",
  'لا يوجد طلاب في "': 'No students in "',
  "لم تغيّر أي بيانات": "No information was changed",
  "لم تغيّر الاسم": "The name has not changed",
  "لم تغيّر المدرسة": "The school has not changed",
  "مكتبة التصدير غير مثبتة — يرجى تحديث التطبيق":
    "The export library is not installed — please update the app",
  في: "at",
  "للاختبار المحدد": "for the selected test",
  بنجاح: "successfully",
  طلاب: "students",
};
const AdminLanguageContext = React.createContext("ar");

function translateAdminText(value, language = "ar") {
  if (language !== "en" || value === null || value === undefined) return value;
  const key = String(value);
  return ADMIN_TRANSLATIONS_EN[key] || key;
}

function useAdminLanguage() {
  return React.useContext(AdminLanguageContext);
}

function translateAdminTemplate(strings, values, language = "ar") {
  return strings.reduce(
    (result, part, index) =>
      result +
      String(translateAdminText(part, language)) +
      (index < values.length ? String(values[index] ?? "") : ""),
    "",
  );
}

function useAdminT() {
  const language = useAdminLanguage();
  return (value, ...values) =>
    Array.isArray(value) && Object.prototype.hasOwnProperty.call(value, "raw")
      ? translateAdminTemplate(value, values, language)
      : translateAdminText(value, language);
}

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
  { key: "created_at", label: "تاريخ التسجيل", icon: Clock },
];

// ============================================================
// Shared native haptic feedback — preference-aware and de-duplicated
// ============================================================
const haptic = {
  light: () => triggerHaptic("Light"),
  medium: () => triggerHaptic("Medium"),
  success: () => triggerNotificationHaptic("Success"),
  error: () => triggerNotificationHaptic("Error"),
  warning: () => triggerNotificationHaptic("Warning"),
};

// ============================================================
// Local UI preferences
// ============================================================
const ADMIN_PREFERENCES_KEY = "ma-admin-preferences";
const ADMIN_SEEN_TESTS_KEY_PREFIX = "ma-admin-seen-tests:";
const DEFAULT_ADMIN_PREFERENCES = {
  pageSize: 30,
  showPhone: false,
  haptics: true,
  darkMode: false,
  language: "ar",
};

function readAdminPreferences() {
  try {
    if (typeof window === "undefined") return DEFAULT_ADMIN_PREFERENCES;
    const saved =
      JSON.parse(window.localStorage.getItem(ADMIN_PREFERENCES_KEY) || "{}") ||
      {};
    const savedPreferences =
      saved && typeof saved === "object" && !Array.isArray(saved)
        ? { ...saved }
        : {};
    // Remove the retired setting from existing installations as well.
    delete savedPreferences.listDensity;
    return {
      ...DEFAULT_ADMIN_PREFERENCES,
      ...savedPreferences,
      pageSize: [20, 30, 50].includes(Number(savedPreferences.pageSize))
        ? Number(savedPreferences.pageSize)
        : 30,
      showPhone: Boolean(savedPreferences.showPhone),
      haptics: savedPreferences.haptics !== false,
      darkMode: Boolean(savedPreferences.darkMode),
      language: savedPreferences.language === "en" ? "en" : "ar",
    };
  } catch {
    return DEFAULT_ADMIN_PREFERENCES;
  }
}

// Supabase REST endpoints commonly cap a response at 1,000 rows.
// Fetch all rows in stable pages so large student lists and grade sheets are complete.
async function fetchAllRows(queryFactory, pageSize = 500) {
  const rows = [];
  let from = 0;

  while (true) {
    const { data, error } = await queryFactory().range(
      from,
      from + pageSize - 1,
    );
    if (error) throw error;

    const page = Array.isArray(data) ? data : [];
    rows.push(...page);

    if (page.length < pageSize) break;
    from += pageSize;
  }

  return rows;
}

// ============================================================
// Main Component
// ============================================================
export default function AdminDashboardMobile() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("home");
  const [adminProfile, setAdminProfile] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState("asc");
  const [filterBranch, setFilterBranch] = useState("");
  const [filterSchool, setFilterSchool] = useState("");
  const [preferences, setPreferences] = useState(readAdminPreferences);
  const tr = (value, ...values) =>
    Array.isArray(value) && Object.prototype.hasOwnProperty.call(value, "raw")
      ? translateAdminTemplate(value, values, preferences.language)
      : translateAdminText(value, preferences.language);
  const [visibleStudentCount, setVisibleStudentCount] = useState(
    () => readAdminPreferences().pageSize,
  );

  // Multiple tests can remain open at the same time. Each student activation
  // is scoped by test ID so one test never overwrites another test's status.
  const [openTests, setOpenTests] = useState([]);
  const [activeTest, setActiveTest] = useState(null);
  const [activeTestMap, setActiveTestMap] = useState({});

  const [tests, setTests] = useState([]);
  const [testsLoaded, setTestsLoaded] = useState(false);
  const [seenTestIds, setSeenTestIds] = useState(null);
  const [selectedTest, setSelectedTest] = useState(null);
  const [testResults, setTestResults] = useState({ students: [] });
  const [resultsLoading, setResultsLoading] = useState(false);
  const [studentFilter, setStudentFilter] = useState("");
  const [branchView, setBranchView] = useState(null);

  const [stats, setStats] = useState({ totalStudents: 0, activeStudents: 0 });

  // ===== Sheets =====
  const [sortSheet, setSortSheet] = useState(false);
  const [filterSheet, setFilterSheet] = useState(false);
  const [deactivateSheet, setDeactivateSheet] = useState({
    isOpen: false,
    studentId: null,
    activationId: null,
    studentName: "",
    deleting: false,
  });
  const [reactivateSheet, setReactivateSheet] = useState({
    isOpen: false,
    studentId: null,
    activationId: null,
    studentName: "",
    score: 0,
    reactivating: false,
  });
  const [actionsSheet, setActionsSheet] = useState({
    isOpen: false,
    student: null,
  });
  const [editFieldSheet, setEditFieldSheet] = useState({
    isOpen: false,
    student: null,
    field: null,
    value: "",
    saving: false,
  });
  const [deleteSheet, setDeleteSheet] = useState({
    isOpen: false,
    type: null,
    id: null,
    name: "",
    deleting: false,
  });
  const [schoolActivateSheet, setSchoolActivateSheet] = useState({
    isOpen: false,
    school: "",
  });
  const [activationConfirmSheet, setActivationConfirmSheet] = useState({
    isOpen: false,
    testId: null,
    testTitle: "",
    studentIds: [],
    completedActivationIds: [],
    mode: null,
    school: null,
  });
  const [studentListScope, setStudentListScope] = useState("all"); // all | assigned
  const [profileEditSheet, setProfileEditSheet] = useState({
    isOpen: false,
    name: "",
    username: "",
    newPassword: "",
    confirmPassword: "",
    saving: false,
  });

  const [activatingAll, setActivatingAll] = useState(false);
  const [busyStudentIds, setBusyStudentIds] = useState({});
  const [deletingTest, setDeletingTest] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  // Persist the first Back timestamp across the full page reload so the second
  // Back press can exit even though React has remounted.
  const lastHomeBackAtRef = useRef(readAdminBackExitTimestamp());

  const buzz = useCallback(
    (type = "light") => {
      if (preferences.haptics) haptic[type]?.();
    },
    [preferences.haptics],
  );

  const updatePreference = (key, value) => {
    const nextPreferences = { ...preferences, [key]: value };
    setPreferences(nextPreferences);
    // Persist immediately so the login screen can read the selected admin language
    // as soon as the administrator leaves this dashboard.
    try {
      window.localStorage.setItem(
        ADMIN_PREFERENCES_KEY,
        JSON.stringify(nextPreferences),
      );
    } catch (err) {
      console.warn("Could not immediately save admin preferences:", err);
    }
  };

  // ============================================================
  // Fetch Callbacks
  // ============================================================
  const fetchAdminProfile = useCallback(async () => {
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
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await fetchAllRows(() =>
        supabase
          .from("profiles")
          .select("*")
          .eq("role", "student")
          .order("created_at", { ascending: false })
          .order("id", { ascending: true }),
      );
      setUsers(rows);
    } catch (err) {
      console.error("fetchUsers error:", err);
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("تعذر تحميل قائمة الطلاب"));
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

      const { data: openTestRows, error: openTestError } = await supabase
        .from("tests")
        .select("id")
        .eq("is_open", true);
      if (openTestError) throw openTestError;

      const openTestIds = (openTestRows || [])
        .map((test) => test.id)
        .filter(Boolean);
      const activeStudentIds = new Set();

      if (openTestIds.length > 0) {
        const pageSize = 500;
        let from = 0;
        while (true) {
          const { data, error } = await supabase
            .from("test_activations")
            .select("student_id")
            .in("test_id", openTestIds)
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
      }

      setStats({
        totalStudents: totalStudents || 0,
        activeStudents: activeStudentIds.size,
      });
    } catch (error) {
      console.error("fetchStats error:", error);
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("تعذر تحديث الإحصائيات"));
    }
  }, []);

  // Load every currently open test, while preserving the administrator's
  // selected test whenever it is still open.
  const fetchActiveTest = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("tests")
        .select("*")
        .eq("is_open", true)
        .order("created_at", { ascending: false })
        .order("id", { ascending: true });
      if (error) throw error;

      const rows = Array.isArray(data) ? data : [];
      setOpenTests(rows);
      setActiveTest((current) => {
        if (
          current &&
          rows.some((test) => String(test.id) === String(current.id))
        ) {
          return (
            rows.find((test) => String(test.id) === String(current.id)) ||
            current
          );
        }
        return rows[0] || null;
      });
    } catch (err) {
      console.error("fetchActiveTest error:", err);
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("تعذر تحميل الاختبارات المفتوحة"));
    }
  }, []);

  // Shape: { [testId]: { [studentId]: { status, activationId, score } } }
  const fetchActiveTestMap = useCallback(async () => {
    const testIds = openTests.map((test) => test.id).filter(Boolean);
    if (testIds.length === 0) {
      setActiveTestMap({});
      return;
    }

    try {
      const rows = await fetchAllRows(() =>
        supabase
          .from("test_activations")
          .select("id, test_id, student_id, status, score, started_at")
          .in("test_id", testIds)
          .order("id", { ascending: true }),
      );

      const map = {};
      rows.forEach((activation) => {
        if (!activation.test_id || !activation.student_id) return;
        const testKey = String(activation.test_id);
        const studentKey = String(activation.student_id);
        if (!map[testKey]) map[testKey] = {};
        map[testKey][studentKey] = {
          status: activation.status,
          activationId: activation.id,
          score: Number(activation.score || 0),
          startedAt: activation.started_at || null,
        };
      });
      setActiveTestMap(map);
    } catch (err) {
      console.error("fetchActiveTestMap error:", err);
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("تعذر تحديث حالات تفعيل الطلاب"));
    }
  }, [openTests]);

  const fetchTests = useCallback(async () => {
    setResultsLoading(true);
    try {
      const testRows = await fetchAllRows(() =>
        supabase
          .from("tests")
          .select(
            "id, title, total_marks, questions_count, is_open, created_at",
          )
          .order("created_at", { ascending: false })
          .order("id", { ascending: true }),
      );

      const activationRows = await fetchAllRows(() =>
        supabase
          .from("test_activations")
          .select("test_id, status, started_at")
          .order("id", { ascending: true }),
      );

      const countsByTest = new Map();
      activationRows.forEach((activation) => {
        if (!activation.test_id) return;
        const counts = countsByTest.get(activation.test_id) || {
          studentCount: 0,
          completedCount: 0,
          activeCount: 0,
          pendingCount: 0,
        };
        counts.studentCount += 1;
        if (activation.status === "completed") {
          counts.completedCount += 1;
        } else if (activation.status === "active" && activation.started_at) {
          counts.activeCount += 1; // دخل الاختبار فعلياً ولم يسلّم بعد
        } else if (activation.status === "active") {
          counts.pendingCount += 1; // مفعّل لكنه لم يفتح الاختبار بعد
        }
        countsByTest.set(activation.test_id, counts);
      });

      const processed = testRows.map((test) => ({
        ...test,
        ...(countsByTest.get(test.id) || {
          studentCount: 0,
          completedCount: 0,
          activeCount: 0,
          pendingCount: 0,
        }),
      }));

      setTests(processed);
      setTestsLoaded(true);
    } catch (err) {
      console.error("fetchTests error:", err);
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("تعذر تحميل كشوف الاختبارات"));
    } finally {
      setTestsLoaded(true);
      setResultsLoading(false);
    }
  }, []);

  const markTestAsSeen = useCallback(
    (testId) => {
      const adminId = adminProfile?.id;
      const storageKey = adminId
        ? `${ADMIN_SEEN_TESTS_KEY_PREFIX}${adminId}`
        : null;
      let baseIds = Array.isArray(seenTestIds) ? seenTestIds.map(String) : [];

      if (!Array.isArray(seenTestIds) && storageKey) {
        try {
          const stored = JSON.parse(
            window.localStorage.getItem(storageKey) || "null",
          );
          baseIds = Array.isArray(stored)
            ? stored.map(String)
            : tests.map((test) => String(test.id));
        } catch {
          baseIds = tests.map((test) => String(test.id));
        }
      }

      const nextIds = [...new Set([...baseIds, String(testId)])];
      if (storageKey) {
        try {
          window.localStorage.setItem(storageKey, JSON.stringify(nextIds));
        } catch (err) {
          console.warn("Could not save read grade sheets:", err);
        }
      }
      setSeenTestIds(nextIds);
    },
    [adminProfile?.id, seenTestIds, tests],
  );

  // ⭐ fetchTestResults — يعرض فقط completed
  const fetchTestResults = useCallback(
    async (testId) => {
      setResultsLoading(true);
      setBranchView(null);
      try {
        const testInfo = tests.find((t) => t.id === testId);
        if (!testInfo) throw new Error("الكشف غير موجود");
        const data = await fetchAllRows(() =>
          supabase
            .from("test_activations")
            .select(
              `id, student_id, status, score, started_at, profiles!inner (name, branch, school, phone)`,
            )
            .eq("test_id", testId)
            .eq("status", "completed")
            .order("student_id", { ascending: true }),
        );

        const students = data.map((a) => ({
          studentId: a.student_id,
          studentName: a.profiles?.name || "غير معروف",
          branch: a.profiles?.branch || "",
          school: a.profiles?.school || "",
          phone: a.profiles?.phone || "",
          started_at: a.started_at || null,
          score: a.score || 0,
          status: a.status,
        }));
        setTestResults({
          students,
          totalMarks: testInfo.total_marks,
          testTitle: testInfo.title,
        });
        setSelectedTest(testId);
        markTestAsSeen(testId);
        setStudentFilter("");
      } catch (err) {
        console.error("fetchTestResults error:", err);
        // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
        toast.error(tr("فشل جلب الكشف: ") + err.message);
      } finally {
        setResultsLoading(false);
      }
    },
    [tests, markTestAsSeen],
  );

  // ============================================================
  // Actions
  // ============================================================
  const performActivation = async (studentIds, testId) => {
    if (!studentIds.length) return 0;
    const records = studentIds.map((id) => ({
      test_id: testId,
      student_id: id,
      status: "active",
      // The quiz page stamps started_at only when the student actually enters.
      started_at: null,
    }));
    const { error } = await supabase.from("test_activations").upsert(records, {
      onConflict: "test_id,student_id",
      ignoreDuplicates: true,
    });
    if (error) throw error;
    return studentIds.length;
  };

  // ⭐ إعادة تفعيل المكتملين — يُبقي الدرجة السابقة
  const performReactivate = async (activationIds) => {
    if (!activationIds.length) return 0;
    const { error } = await supabase
      .from("test_activations")
      .update({
        status: "active",
        completed_at: null,
        // Re-activation grants access again; the quiz page records a fresh entry.
        started_at: null,
      })
      .in("id", activationIds);
    if (error) throw error;
    return activationIds.length;
  };

  const runActivationBatch = async (
    studentIds,
    completedActivationIds,
    testId,
    contextLabel = "",
  ) => {
    if (!testId || (!studentIds.length && !completedActivationIds.length))
      return;

    const testMap = activeTestMap[String(testId)] || {};
    const reactivatedStudentIds = Object.entries(testMap)
      .filter(([, activation]) =>
        completedActivationIds.some(
          (id) => String(id) === String(activation.activationId),
        ),
      )
      .map(([studentId]) => studentId);
    const affectedStudentIds = [
      ...new Set([...studentIds.map(String), ...reactivatedStudentIds]),
    ];
    const busyKeys = affectedStudentIds.map(
      (studentId) => `${String(testId)}:${studentId}`,
    );

    setActivatingAll(true);
    setBusyStudentIds((current) => ({
      ...current,
      ...Object.fromEntries(busyKeys.map((key) => [key, true])),
    }));
    buzz("medium");
    try {
      let count = 0;
      if (studentIds.length > 0)
        count += await performActivation(studentIds, testId);
      if (completedActivationIds.length > 0)
        count += await performReactivate(completedActivationIds);
      buzz("success");
      // إشعار success: يؤكد للمستخدم اكتمال الإجراء بنجاح وحفظ النتيجة.
      toast.success(
        tr`${tr("تم تفعيل")} ${count} ${tr(count === 1 ? "طالب" : "طلاب")}${
          contextLabel ? ` ${contextLabel}` : ""
        } ${tr("بنجاح")}`,
      );
      await Promise.all([fetchStats(), fetchActiveTestMap(), fetchTests()]);
    } catch (err) {
      buzz("error");
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("فشل التفعيل: ") + (err?.message || tr("خطأ غير معروف")));
    } finally {
      setBusyStudentIds((current) => {
        const next = { ...current };
        busyKeys.forEach((key) => delete next[key]);
        return next;
      });
      setActivatingAll(false);
    }
  };

  // Activating a single student is now immediate; the visible deactivate
  // action gives the administrator a clear way to reverse this operation.
  const handleActivateSingle = async (studentId) => {
    if (!activeTest) {
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("اختر اختباراً مفتوحاً أولاً"));
      return;
    }
    const testKey = String(activeTest.id);
    const studentKey = String(studentId);
    const busyKey = `${testKey}:${studentKey}`;
    if (busyStudentIds[busyKey]) return;
    const activation = activeTestMap[testKey]?.[studentKey];
    if (activation?.status === "active") {
      // إشعار info: يعرض معلومة أو حالة لا تمثل نجاحًا أو خطأً في النظام.
      toast(tr("الطالب مفعّل بالفعل لهذا الاختبار"), { icon: "ℹ️" });
      return;
    }
    if (activation?.status === "completed") {
      handleReactivateSingle(studentId);
      return;
    }

    setBusyStudentIds((current) => ({ ...current, [busyKey]: true }));
    buzz("light");
    try {
      await performActivation([studentId], activeTest.id);
      buzz("success");
      // إشعار success: يؤكد للمستخدم اكتمال الإجراء بنجاح وحفظ النتيجة.
      toast.success(tr`تم تفعيل الطالب للاختبار: ${activeTest.title}`);
      await Promise.all([fetchStats(), fetchActiveTestMap(), fetchTests()]);
    } catch (err) {
      buzz("error");
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("فشل التفعيل: ") + (err?.message || tr("خطأ غير معروف")));
    } finally {
      setBusyStudentIds((current) => {
        const next = { ...current };
        delete next[busyKey];
        return next;
      });
    }
  };

  const handleActivateAll = () => {
    if (!activeTest) {
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("اختر اختباراً مفتوحاً أولاً"));
      return;
    }
    const selectedMap = activeTestMap[String(activeTest.id)] || {};
    const newIds = [];
    const completedIds = [];
    filteredUsers.forEach((user) => {
      const activation = selectedMap[String(user.id)];
      if (!activation) newIds.push(user.id);
      else if (activation.status === "completed")
        completedIds.push(activation.activationId);
    });
    if (newIds.length === 0 && completedIds.length === 0) {
      // إشعار info: يعرض معلومة أو حالة لا تمثل نجاحًا أو خطأً في النظام.
      toast(tr("لا يوجد طلاب بحاجة إلى التفعيل لهذا الاختبار"), { icon: "ℹ️" });
      return;
    }
    setActivationConfirmSheet({
      isOpen: true,
      testId: activeTest.id,
      testTitle: activeTest.title || "اختبار بدون عنوان",
      studentIds: newIds,
      completedActivationIds: completedIds,
      mode: "all",
      school: null,
    });
  };

  const handleActivateBySchool = () => {
    if (!schoolActivateSheet.school || !activeTest) return;
    const school = schoolActivateSheet.school;
    const schoolStudents = users.filter((user) => user.school === school);
    const selectedMap = activeTestMap[String(activeTest.id)] || {};
    const newIds = [];
    const completedIds = [];
    schoolStudents.forEach((user) => {
      const activation = selectedMap[String(user.id)];
      if (!activation) newIds.push(user.id);
      else if (activation.status === "completed")
        completedIds.push(activation.activationId);
    });
    setSchoolActivateSheet({ isOpen: false, school: "" });
    if (newIds.length === 0 && completedIds.length === 0) {
      // إشعار info: يعرض معلومة أو حالة لا تمثل نجاحًا أو خطأً في النظام.
      toast(tr`لا يوجد طلاب في "${school}" بحاجة للتفعيل لهذا الاختبار`, {
        icon: "ℹ️",
      });
      return;
    }
    setActivationConfirmSheet({
      isOpen: true,
      testId: activeTest.id,
      testTitle: activeTest.title || "اختبار بدون عنوان",
      studentIds: newIds,
      completedActivationIds: completedIds,
      mode: "school",
      school,
    });
  };

  const confirmActivationBatch = async () => {
    if (!activationConfirmSheet.isOpen) return;
    const pending = activationConfirmSheet;
    setActivationConfirmSheet({
      isOpen: false,
      testId: null,
      testTitle: "",
      studentIds: [],
      completedActivationIds: [],
      mode: null,
      school: null,
    });
    const label =
      pending.mode === "school"
        ? `${tr("في")} ${tr(pending.school)}`
        : tr("للاختبار المحدد");
    await runActivationBatch(
      pending.studentIds,
      pending.completedActivationIds,
      pending.testId,
      label,
    );
  };

  // ⭐ إلغاء تفعيل
  const handleDeactivateSingle = (studentId) => {
    if (!activeTest) {
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("لا يوجد اختبار مفتوح حالياً"));
      return;
    }
    const a = activeTestMap[String(activeTest.id)]?.[String(studentId)];
    if (!a || a.status !== "active") {
      // إشعار info: يعرض معلومة أو حالة لا تمثل نجاحًا أو خطأً في النظام.
      toast(tr("الطالب غير مفعّل حالياً"), { icon: "ℹ️" });
      return;
    }
    const student = users.find((u) => u.id === studentId);
    buzz("light");
    setDeactivateSheet({
      isOpen: true,
      studentId,
      activationId: a.activationId,
      studentName: student?.name || "",
      deleting: false,
    });
  };

  const confirmDeactivate = async () => {
    const { activationId } = deactivateSheet;
    if (!activationId) return;
    setDeactivateSheet((p) => ({ ...p, deleting: true }));
    try {
      const { error } = await supabase
        .from("test_activations")
        .delete()
        .eq("id", activationId);
      if (error) throw error;
      buzz("success");
      // إشعار success: يؤكد للمستخدم اكتمال الإجراء بنجاح وحفظ النتيجة.
      toast.success(tr("تم إلغاء التفعيل"));
      setDeactivateSheet({
        isOpen: false,
        studentId: null,
        activationId: null,
        studentName: "",
        deleting: false,
      });
      await Promise.all([fetchStats(), fetchActiveTestMap(), fetchTests()]);
    } catch (err) {
      buzz("error");
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("فشل الإلغاء: ") + err.message);
      setDeactivateSheet((p) => ({ ...p, deleting: false }));
    }
  };

  // ⭐ إعادة تفعيل
  const handleReactivateSingle = (studentId) => {
    if (!activeTest) {
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("لا يوجد اختبار مفتوح حالياً"));
      return;
    }
    const a = activeTestMap[String(activeTest.id)]?.[String(studentId)];
    if (!a || a.status !== "completed") {
      // إشعار info: يعرض معلومة أو حالة لا تمثل نجاحًا أو خطأً في النظام.
      toast(tr("الطالب لم يكمل الاختبار بعد"), { icon: "ℹ️" });
      return;
    }
    const student = users.find((u) => u.id === studentId);
    buzz("light");
    setReactivateSheet({
      isOpen: true,
      studentId,
      activationId: a.activationId,
      studentName: student?.name || "",
      score: a.score || 0,
      reactivating: false,
    });
  };

  const confirmReactivate = async () => {
    const { activationId } = reactivateSheet;
    if (!activationId) return;
    setReactivateSheet((p) => ({ ...p, reactivating: true }));
    try {
      await performReactivate([activationId]);
      buzz("success");
      // إشعار success: يؤكد للمستخدم اكتمال الإجراء بنجاح وحفظ النتيجة.
      toast.success(tr("تم إعادة التفعيل!"));
      setReactivateSheet({
        isOpen: false,
        studentId: null,
        activationId: null,
        studentName: "",
        score: 0,
        reactivating: false,
      });
      await Promise.all([fetchStats(), fetchActiveTestMap(), fetchTests()]);
    } catch (err) {
      buzz("error");
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("فشل إعادة التفعيل: ") + err.message);
      setReactivateSheet((p) => ({ ...p, reactivating: false }));
    }
  };

  const handleDeleteTest = (testId) => {
    buzz("warning");
    setDeleteSheet({
      isOpen: true,
      type: "test",
      id: testId,
      name: "",
      deleting: false,
    });
  };

  const confirmDeleteTest = async () => {
    const testId = deleteSheet.id;
    setDeleteSheet((p) => ({ ...p, deleting: true }));
    setDeletingTest(testId);
    try {
      const { error: activationsError } = await supabase
        .from("test_activations")
        .delete()
        .eq("test_id", testId);
      if (activationsError) throw activationsError;

      const { error } = await supabase.from("tests").delete().eq("id", testId);
      if (error) throw error;
      buzz("success");
      // إشعار success: يؤكد للمستخدم اكتمال الإجراء بنجاح وحفظ النتيجة.
      toast.success(tr("تم حذف الكشف"));
      setTests((prev) => prev.filter((t) => t.id !== testId));
      if (String(selectedTest) === String(testId)) {
        setSelectedTest(null);
        setTestResults({ students: [] });
      }
      if (String(activeTest?.id) === String(testId)) setActiveTest(null);
      await Promise.all([fetchStats(), fetchActiveTest(), fetchTests()]);
      setDeleteSheet({
        isOpen: false,
        type: null,
        id: null,
        name: "",
        deleting: false,
      });
    } catch (err) {
      buzz("error");
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("فشل الحذف: ") + err.message);
      setDeleteSheet((p) => ({ ...p, deleting: false }));
    } finally {
      setDeletingTest(null);
    }
  };

  const handleDeleteStudent = (student) => {
    buzz("warning");
    setDeleteSheet({
      isOpen: true,
      type: "student",
      id: student.id,
      name: student.name,
      deleting: false,
    });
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

      const { error } = await supabase
        .from("profiles")
        .delete()
        .eq("id", studentId);
      if (error) throw error;
      buzz("success");
      // إشعار success: يؤكد للمستخدم اكتمال الإجراء بنجاح وحفظ النتيجة.
      toast.success(tr("تم حذف الطالب"));
      setUsers((prev) => prev.filter((u) => u.id !== studentId));
      setActiveTestMap((prev) =>
        Object.fromEntries(
          Object.entries(prev).map(([testId, studentMap]) => [
            testId,
            Object.fromEntries(
              Object.entries(studentMap || {}).filter(
                ([id]) => String(id) !== String(studentId),
              ),
            ),
          ]),
        ),
      );
      setDeleteSheet({
        isOpen: false,
        type: null,
        id: null,
        name: "",
        deleting: false,
      });
      await Promise.all([fetchStats(), fetchTests(), fetchActiveTestMap()]);
    } catch (err) {
      buzz("error");
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("فشل الحذف: ") + err.message);
      setDeleteSheet((p) => ({ ...p, deleting: false }));
    }
  };

  const handleEditField = (student, field) => {
    buzz("light");
    setActionsSheet({ isOpen: false, student: null });
    setEditFieldSheet({
      isOpen: true,
      student,
      field,
      value: student[field] || "",
      saving: false,
    });
  };

  const saveEditField = async () => {
    const { student, field, value } = editFieldSheet;
    const trimmed = String(value ?? "").trim();
    if (!trimmed) {
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("القيمة مطلوبة"));
      return;
    }
    if (field === "name" && trimmed === student.name) {
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("لم تغيّر الاسم"));
      return;
    }
    if (field === "school" && trimmed === student.school) {
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("لم تغيّر المدرسة"));
      return;
    }
    setEditFieldSheet((p) => ({ ...p, saving: true }));
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ [field]: trimmed })
        .eq("id", student.id);
      if (error) throw error;

      buzz("success");
      // إشعار success: يؤكد للمستخدم اكتمال الإجراء بنجاح وحفظ النتيجة.
      toast.success(tr("تم التحديث ✅"));
      setUsers((prev) =>
        prev.map((u) => (u.id === student.id ? { ...u, [field]: trimmed } : u)),
      );
      setEditFieldSheet({
        isOpen: false,
        student: null,
        field: null,
        value: "",
        saving: false,
      });
    } catch (err) {
      console.error("saveEditField error:", err);
      buzz("error");
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("فشل الحفظ: ") + (err?.message || tr("خطأ غير معروف")));
      setEditFieldSheet((p) => ({ ...p, saving: false }));
    }
  };

  const exportGradesToExcel = async () => {
    if (!selectedTest || filteredResultStudents.length === 0) {
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("لا توجد بيانات للتصدير"));
      return;
    }
    const testInfo = tests.find((t) => t.id === selectedTest);
    if (!testInfo) {
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("الكشف غير موجود"));
      return;
    }

    const header = [
      "#",
      "اسم الطالب",
      "المدرسة",
      "الفرع",
      "الدرجة",
      "النسبة",
      "الحالة",
    ];
    const rows = filteredResultStudents.map((s, i) => [
      i + 1,
      s.studentName,
      s.school || "—",
      s.branch || "—",
      s.score,
      `${
        testInfo.total_marks > 0
          ? Math.round((s.score / testInfo.total_marks) * 100)
          : 0
      }%`,
      s.status === "completed" ? "مكتمل" : "قيد الانتظار",
    ]);
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);
    XLSX.utils.book_append_sheet(wb, ws, "كشف الدرجات");

    const safeTestTitle =
      String(testInfo.title || "اختبار")
        .replace(/[\\/:*?"<>|]+/g, "_")
        .trim() || "اختبار";
    const fileName = `كشف_${safeTestTitle}_${new Date()
      .toISOString()
      .slice(0, 10)}.xlsx`;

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
        // إشعار success: يؤكد للمستخدم اكتمال الإجراء بنجاح وحفظ النتيجة.
        toast.success(tr("تم التصدير ✅"));
      } catch (err) {
        console.error("Export error:", err);
        if (
          err.message?.includes("not implemented") ||
          err.message?.includes("not found")
        ) {
          // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
          toast.error(tr("مكتبة التصدير غير مثبتة — يرجى تحديث التطبيق"), {
            duration: 5000,
          });
        } else {
          // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
          toast.error(tr("فشل التصدير: ") + err.message);
        }
      }
    } else {
      XLSX.writeFile(wb, fileName);
      // إشعار success: يؤكد للمستخدم اكتمال الإجراء بنجاح وحفظ النتيجة.
      toast.success(tr("تم التصدير ✅"));
    }
  };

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

  const saveProfileEdit = async () => {
    const { name, username, newPassword, confirmPassword } = profileEditSheet;
    const trimmedName = name.trim();
    const trimmedUsername = username.trim().toLowerCase();

    if (!trimmedName) {
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("الاسم مطلوب"));
      return;
    }
    if (!trimmedUsername) {
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("اسم المستخدم مطلوب"));
      return;
    }
    if (!/^[a-zA-Z0-9._-]{3,20}$/.test(trimmedUsername)) {
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("اسم المستخدم: من 3 إلى 20 حرفاً"));
      return;
    }
    if (newPassword && newPassword.length < 6) {
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("كلمة المرور: 6 أحرف على الأقل"));
      return;
    }
    if (newPassword && newPassword !== confirmPassword) {
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("كلمتا المرور غير متطابقتين"));
      return;
    }

    setProfileEditSheet((p) => ({ ...p, saving: true }));

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const currentUser = session?.user;
      if (!currentUser) throw new Error("لم يتم العثور على المستخدم");

      const currentEmail = currentUser.email || "";
      const emailSeparator = currentEmail.lastIndexOf("@");
      if (emailSeparator <= 0 || emailSeparator === currentEmail.length - 1) {
        throw new Error("تعذر تحديد نطاق بريد حساب الأدمن");
      }
      const emailDomain = currentEmail.slice(emailSeparator + 1);
      const authUsername = currentEmail.slice(0, emailSeparator);
      const profileUsername = adminProfile?.username || authUsername;

      let changed = false;

      if (trimmedName !== adminProfile?.name) {
        const { error } = await supabase
          .from("profiles")
          .update({ name: trimmedName })
          .eq("id", currentUser.id);
        if (error) throw new Error("فشل تحديث الاسم: " + error.message);
        setAdminProfile((p) => ({ ...p, name: trimmedName }));
        changed = true;
      }

      const newEmail = `${trimmedUsername}@${emailDomain}`;
      let emailConfirmationPending = false;

      if (trimmedUsername !== authUsername) {
        const { data: emailUpdateData, error: emailError } =
          await supabase.auth.updateUser({ email: newEmail });
        if (emailError)
          throw new Error("فشل تحديث اسم المستخدم: " + emailError.message);

        const confirmedEmail = emailUpdateData?.user?.email || "";
        emailConfirmationPending =
          confirmedEmail.toLowerCase() !== newEmail.toLowerCase();
        changed = true;
      }

      if (trimmedUsername !== profileUsername) {
        const { error: usernameError } = await supabase
          .from("profiles")
          .update({ username: trimmedUsername })
          .eq("id", currentUser.id);
        if (usernameError) {
          throw new Error(
            "تم تحديث البريد، لكن تعذر تحديث اسم المستخدم: " +
              usernameError.message,
          );
        }
        setAdminProfile((p) => ({
          ...p,
          username: trimmedUsername,
          email: newEmail,
        }));
        changed = true;
      }

      if (newPassword) {
        const { error: passError } = await supabase.auth.updateUser({
          password: newPassword,
        });
        if (passError)
          throw new Error("فشل تحديث كلمة المرور: " + passError.message);
        changed = true;
      }

      if (!changed) {
        // إشعار info: يعرض معلومة أو حالة لا تمثل نجاحًا أو خطأً في النظام.
        toast(tr("لم تغيّر أي بيانات"), { icon: "ℹ️" });
        setProfileEditSheet((p) => ({ ...p, saving: false }));
        return;
      }

      buzz("success");
      if (emailConfirmationPending) {
        // إشعار success: يؤكد للمستخدم اكتمال الإجراء بنجاح وحفظ النتيجة.
        toast.success(
          tr(
            "تم حفظ البيانات. افتح رابط التأكيد المرسل إلى البريد الجديد لإتمام تغيير اسم المستخدم.",
          ),
          { duration: 6000 },
        );
      } else {
        // إشعار success: يؤكد للمستخدم اكتمال الإجراء بنجاح وحفظ النتيجة.
        toast.success(tr("تم تحديث الملف الشخصي ✅"));
      }
      await fetchAdminProfile();
      setProfileEditSheet({
        isOpen: false,
        name: "",
        username: "",
        newPassword: "",
        confirmPassword: "",
        saving: false,
      });
    } catch (err) {
      console.error("Profile update error:", err);
      buzz("error");
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(err.message || tr("فشل التحديث"));
      setProfileEditSheet((p) => ({ ...p, saving: false }));
    }
  };

  const handleLogout = async () => {
    if (isLoggingOut) return;
    buzz("medium");
    const startedAt = Date.now();
    setIsLoggingOut(true);

    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      // Keep the transition visible long enough to communicate that sign-out is underway.
      const remaining = Math.max(0, 600 - (Date.now() - startedAt));
      if (remaining) await new Promise((resolve) => window.setTimeout(resolve, remaining));
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);
      const remaining = Math.max(0, 600 - (Date.now() - startedAt));
      if (remaining) await new Promise((resolve) => window.setTimeout(resolve, remaining));
      // Logout error notification: explain that the session could not be closed.
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("تعذر تسجيل الخروج. حاول مرة أخرى."));
      setIsLoggingOut(false);
    }
  };

  const refreshAllData = async () => {
    if (isRefreshing) return;
    buzz("light");
    setIsRefreshing(true);
    try {
      await Promise.all([
        fetchUsers(),
        fetchStats(),
        fetchActiveTest(),
        fetchTests(),
      ]);
      buzz("success");
    } catch (error) {
      console.error("Dashboard refresh error:", error);
      buzz("error");
      // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
      toast.error(tr("تعذر تحديث بعض بيانات اللوحة"));
    } finally {
      setIsRefreshing(false);
    }
  };

  // ============================================================
  // Derived Data
  // ============================================================
  const filteredUsers = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLocaleLowerCase("ar");
    const selectedTestMap =
      studentListScope === "assigned" && activeTest
        ? activeTestMap[String(activeTest.id)] || {}
        : null;
    let list = users.filter((u) => {
      const matchesSearch =
        !normalizedSearch ||
        String(u.name || "")
          .toLocaleLowerCase("ar")
          .includes(normalizedSearch) ||
        String(u.username || "")
          .toLocaleLowerCase("ar")
          .includes(normalizedSearch) ||
        String(u.phone || "")
          .toLocaleLowerCase("ar")
          .includes(normalizedSearch);
      const matchesBranch = !filterBranch || u.branch === filterBranch;
      const matchesSchool = !filterSchool || u.school === filterSchool;
      const matchesTestScope =
        !selectedTestMap || Boolean(selectedTestMap[String(u.id)]);
      return (
        matchesSearch && matchesBranch && matchesSchool && matchesTestScope
      );
    });

    list.sort((a, b) => {
      let comparison = 0;
      if (sortBy === "name") {
        comparison = (a.name || "")
          .trim()
          .localeCompare((b.name || "").trim(), "ar", { sensitivity: "base" });
      } else if (sortBy === "branch") {
        comparison = (a.branch || "").localeCompare(b.branch || "", "ar");
      } else if (sortBy === "school") {
        comparison = (a.school || "").localeCompare(b.school || "", "ar");
      } else if (sortBy === "created_at") {
        const dateA = a.created_at ? new Date(a.created_at).getTime() : 0;
        const dateB = b.created_at ? new Date(b.created_at).getTime() : 0;
        comparison = dateA - dateB; // asc = الأقدم أولاً، desc = الأحدث أولاً
      }
      return sortOrder === "asc" ? comparison : -comparison;
    });

    return list;
  }, [
    users,
    searchTerm,
    filterBranch,
    filterSchool,
    sortBy,
    sortOrder,
    studentListScope,
    activeTest,
    activeTestMap,
  ]);

  const filteredResultStudents = useMemo(() => {
    return testResults.students
      .filter((s) => {
        const nameOk = !studentFilter || s.studentName.includes(studentFilter);
        const branchOk =
          !branchView ||
          (branchView === "scientific" && s.branch === "العلمي") ||
          (branchView === "literary" && s.branch === "الأدبي");
        return nameOk && branchOk;
      })
      .sort((a, b) =>
        (a.studentName || "").localeCompare(b.studentName || "", "ar"),
      );
  }, [testResults.students, studentFilter, branchView]);

  const visibleUsers = useMemo(
    () => filteredUsers.slice(0, visibleStudentCount),
    [filteredUsers, visibleStudentCount],
  );
  const latestStudent = useMemo(() => {
    if (!users.length) return null;
    return users.reduce((latest, current) => {
      const latestTime = latest?.created_at
        ? new Date(latest.created_at).getTime()
        : 0;
      const currentTime = current?.created_at
        ? new Date(current.created_at).getTime()
        : 0;
      return currentTime >= latestTime ? current : latest;
    }, users[0]);
  }, [users]);
  const hasMoreStudents = visibleUsers.length < filteredUsers.length;
  const actionsStudentActivation =
    actionsSheet.student && activeTest
      ? activeTestMap[String(activeTest.id)]?.[
          String(actionsSheet.student.id)
        ] || null
      : null;
  const activeFiltersCount = (filterBranch ? 1 : 0) + (filterSchool ? 1 : 0);
  const pendingActivationCount = filteredUsers.filter((user) => {
    const activation = activeTest
      ? activeTestMap[String(activeTest.id)]?.[String(user.id)]
      : null;
    return !activation || activation.status === "completed";
  }).length;

  const activeTests = useMemo(
    () => tests.filter((test) => test.is_open),
    [tests],
  );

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
    setVisibleStudentCount((count) =>
      Math.min(count + preferences.pageSize, filteredUsers.length),
    );
  };

  // ============================================================
  // Effects
  // ============================================================
  useEffect(() => {
    let isMounted = true;
    let authTimer = null;
    const startTime = Date.now();
    const MIN_LOADING_MS = 600;

    const schedule = (callback) => {
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, MIN_LOADING_MS - elapsed);
      authTimer = window.setTimeout(() => {
        if (isMounted) callback();
      }, remaining);
    };

    const checkAdmin = async () => {
      let profile = null;
      let lastError = null;

      // Retry brief session/profile propagation or network hiccups before redirecting.
      for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
          profile = await fetchAdminProfile();
          lastError = null;
          if (profile) break;
        } catch (error) {
          lastError = error;
          console.warn(
            `Admin authorization attempt ${attempt + 1} failed:`,
            error,
          );
        }

        if (attempt < 2) {
          await new Promise((resolve) =>
            window.setTimeout(resolve, 250 * (attempt + 1)),
          );
        }
        if (!isMounted) return;
      }

      if (!isMounted) return;

      if (profile?.role === "admin") {
        schedule(() => setAuthChecked(true));
        return;
      }

      schedule(() => {
        // إشعار error: يوضح سبب تعذّر العملية أو فشلها، ويوجه المستخدم لمعرفة أن الإجراء لم يكتمل.
        toast.error(
          lastError
            ? tr("تعذر التحقق من جلسة الدخول. يرجى المحاولة مرة أخرى.")
            : tr("غير مصرح لك بالدخول"),
        );
        navigate("/login", { replace: true });
      });
    };

    checkAdmin();
    return () => {
      isMounted = false;
      if (authTimer !== null) window.clearTimeout(authTimer);
    };
  }, [fetchAdminProfile, navigate]);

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
  }, [authChecked, adminProfile?.id, testsLoaded, tests]);

  useEffect(() => {
    if (authChecked) fetchActiveTestMap();
  }, [authChecked, openTests, fetchActiveTestMap]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        ADMIN_PREFERENCES_KEY,
        JSON.stringify(preferences),
      );
    } catch (err) {
      console.warn("Could not save admin preferences:", err);
    }
  }, [preferences]);

  useEffect(() => {
    setVisibleStudentCount(preferences.pageSize);
  }, [
    searchTerm,
    filterBranch,
    filterSchool,
    sortBy,
    sortOrder,
    preferences.pageSize,
    studentListScope,
    activeTest?.id,
  ]);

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

  // After the first Back causes a full reload, remind the admin that another
  // Back press within the short window will close the app.
  useEffect(() => {
    if (!authChecked || activeTab !== "home") return;
    const timestamp = lastHomeBackAtRef.current;
    const remaining = ADMIN_BACK_EXIT_WINDOW_MS - (Date.now() - timestamp);
    if (!timestamp || remaining <= 0) return;

    // Info notification: confirms the dashboard reload and explains the second-Back exit.
    toast.info(tr("تم تحديث الصفحة. اضغط رجوع مرة أخرى للخروج."), {
      id: "admin-back-exit",
      duration: remaining,
    });
  }, [authChecked, activeTab, preferences.language]);

  // ============================================================
  // Hardware back button
  // ============================================================
  useBackButton(() => {
    // 1) لا تُقفل الصفحة أثناء عملية حفظ/حذف/تفعيل جارية
    if (deactivateSheet.deleting) { lastHomeBackAtRef.current = 0; return; }
    if (reactivateSheet.reactivating) { lastHomeBackAtRef.current = 0; return; }
    if (deleteSheet.deleting) { lastHomeBackAtRef.current = 0; return; }
    if (editFieldSheet.saving) { lastHomeBackAtRef.current = 0; return; }
    if (profileEditSheet.saving) { lastHomeBackAtRef.current = 0; return; }
    if (activatingAll) { lastHomeBackAtRef.current = 0; return; }

    // 2) أغلق الـ Sheets المفتوحة (الأحدث فتحًا أولاً)
    const hasOpenOverlay = Boolean(
      profileEditSheet.isOpen || editFieldSheet.isOpen || actionsSheet.isOpen ||
      deleteSheet.isOpen || deactivateSheet.isOpen || reactivateSheet.isOpen ||
      schoolActivateSheet.isOpen || activationConfirmSheet.isOpen || sortSheet || filterSheet
    );
    if (hasOpenOverlay) lastHomeBackAtRef.current = 0;

    if (profileEditSheet.isOpen) {
      setProfileEditSheet({
        isOpen: false,
        name: "",
        username: "",
        newPassword: "",
        confirmPassword: "",
        saving: false,
      });
      return;
    }
    if (editFieldSheet.isOpen) {
      setEditFieldSheet({
        isOpen: false,
        student: null,
        field: null,
        value: "",
        saving: false,
      });
      return;
    }
    if (actionsSheet.isOpen) {
      setActionsSheet({ isOpen: false, student: null });
      return;
    }
    if (deleteSheet.isOpen) {
      setDeleteSheet({
        isOpen: false,
        type: null,
        id: null,
        name: "",
        deleting: false,
      });
      return;
    }
    if (deactivateSheet.isOpen) {
      setDeactivateSheet({
        isOpen: false,
        studentId: null,
        activationId: null,
        studentName: "",
        deleting: false,
      });
      return;
    }
    if (reactivateSheet.isOpen) {
      setReactivateSheet({
        isOpen: false,
        studentId: null,
        activationId: null,
        studentName: "",
        score: 0,
        reactivating: false,
      });
      return;
    }
    if (schoolActivateSheet.isOpen) {
      setSchoolActivateSheet({ isOpen: false, school: "" });
      return;
    }
    if (activationConfirmSheet.isOpen) {
      setActivationConfirmSheet({
        isOpen: false,
        testId: null,
        testTitle: "",
        studentIds: [],
        completedActivationIds: [],
        mode: null,
        school: null,
      });
      return;
    }
    if (sortSheet) {
      setSortSheet(false);
      return;
    }
    if (filterSheet) {
      setFilterSheet(false);
      return;
    }

    // 3) في تبويب الكشوف مع اختبار محدد → ارجع لقائمة الكشوف
    if (activeTab === "tests" && selectedTest) {
      if (branchView) {
        // إذا كان المستخدم داخل تصفية فرع، ألغها أولًا
        setBranchView(null);
        return;
      }
      setSelectedTest(null);
      setTestResults({ students: [] });
      setBranchView(null);
      return;
    }

    // 4) في أي تبويب غير الرئيسية → ارجع للرئيسية.
    if (activeTab !== "home") {
      lastHomeBackAtRef.current = 0;
      setActiveTab("home");
      return;
    }

    // 5) On Home, the first Back fully reloads the dashboard. A second Back
    // within 5s exits Android without signing out, preserving the Supabase session.
    const now = Date.now();
    const previousBackAt = lastHomeBackAtRef.current;
    if (previousBackAt && now - previousBackAt <= ADMIN_BACK_EXIT_WINDOW_MS) {
      lastHomeBackAtRef.current = 0;
      try {
        window.sessionStorage.removeItem(ADMIN_BACK_EXIT_STORAGE_KEY);
      } catch {
        // Session storage is optional; exiting must still work when unavailable.
      }
      toast.dismiss("admin-back-exit");
      return CapacitorApp.exitApp();
    }

    lastHomeBackAtRef.current = now;
    try {
      window.sessionStorage.setItem(ADMIN_BACK_EXIT_STORAGE_KEY, String(now));
    } catch {
      // A reload still refreshes the dashboard if session storage is unavailable.
    }
    window.location.reload();
    return;
  });

  if (isLoggingOut) {
    return (
      <LoadingScreen
        title={tr("جارٍ تسجيل الخروج...")}
        subtitle={tr("يتم إنهاء جلستك بأمان...")}
      />
    );
  }

  if (!authChecked) {
    return (
      <LoadingScreen
        title={tr("جارٍ التحقق من الصلاحيات...")}
        subtitle={tr("نجهّز لوحة الإدارة...")}
      />
    );
  }

  // ============================================================
  // Render
  // ============================================================
  return (
    <AdminLanguageContext.Provider value={preferences.language}>
      <>
        <style>{styles}</style>
        <div
          className={`ma-app ${
            preferences.darkMode ? "ma-theme-dark" : "ma-theme-light"
          }`}
          dir={preferences.language === "en" ? "ltr" : "rtl"}
          lang={preferences.language}
        >
          {/* ============ TOP BAR ============ */}
          <header className="ma-topbar ma-topbar-modern">
            <div className="ma-topbar-user">
              <div className="ma-topbar-avatar" aria-hidden="true">
                {(adminProfile?.name || "؟").trim().charAt(0)}
              </div>
              <div className="ma-topbar-user-text">
                <div className="ma-topbar-user-role">
                  {tr(
                    new Date().getHours() < 12
                      ? "صباح الخير"
                      : new Date().getHours() < 18
                      ? "مساء الخير"
                      : "أهلاً بعودتك",
                  )}
                </div>
                <div className="ma-topbar-user-name">
                  {(adminProfile?.name || "").trim().split(/\s+/)[0] ||
                    tr("مدير النظام")}
                </div>
              </div>
            </div>
            <div
              className="ma-topbar-logo-slot"
              aria-label={tr("شعار منصة النخبة")}
            >
              <img
                src="https://i.imgur.com/U5iofms.png"
                alt={tr("شعار منصة النخبة")}
                className="ma-topbar-logo-img"
                draggable={false}
              />
            </div>
            <button
              className="ma-topbar-refresh"
              onClick={refreshAllData}
              aria-label={tr("تحديث البيانات")}
              title={tr("تحديث البيانات")}
              disabled={isRefreshing}
              type="button"
            >
              <RefreshCw className={isRefreshing ? "ma-spin" : ""} size={19} />
            </button>
          </header>

          {/* ============ MAIN ============ */}
          <main className="ma-main">
            {activeTab === "home" && (
              <HomeDashboardTab
                stats={stats}
                activeTests={activeTests}
                latestStudent={latestStudent}
                latestActivation={
                  latestStudent && activeTest
                    ? activeTestMap[String(activeTest.id)]?.[
                        String(latestStudent.id)
                      ] || null
                    : null
                }
                latestBusy={Boolean(
                  latestStudent &&
                    activeTest &&
                    busyStudentIds?.[
                      `${String(activeTest.id)}:${String(latestStudent.id)}`
                    ],
                )}
                activeTest={activeTest}
                showPhone={preferences.showPhone}
                onActivateLatest={handleActivateSingle}
                onDeactivateLatest={handleDeactivateSingle}
                onReactivateLatest={handleReactivateSingle}
                todayRegisteredCount={todayRegisteredCount}
                loading={loading}
                onViewStudents={() => {
                  buzz("light");
                  setActiveTab("students");
                }}
                onViewTests={() => {
                  buzz("light");
                  setActiveTab("tests");
                }}
                onViewStats={() => {
                  buzz("light");
                  setActiveTab("stats");
                }}
                onManageTest={(testId) => {
                  const test = activeTests.find(
                    (item) => String(item.id) === String(testId),
                  );
                  if (test) setActiveTest(test);
                  setStudentListScope("assigned");
                  setSearchTerm("");
                  setFilterBranch("");
                  setFilterSchool("");
                  buzz("light");
                  setActiveTab("students");
                }}
                onOpenLatestStudent={(student) => {
                  buzz("light");
                  setActionsSheet({ isOpen: true, student });
                }}
              />
            )}

            {activeTab === "students" && (
              <StudentsTab
                activeTest={activeTest}
                activeTests={activeTests}
                onSelectActiveTest={(testId) => {
                  const test = activeTests.find(
                    (item) => String(item.id) === String(testId),
                  );
                  if (test) setActiveTest(test);
                  setStudentListScope("all");
                  buzz("light");
                }}
                onOpenTests={() => {
                  buzz("light");
                  setActiveTab("tests");
                }}
                users={visibleUsers}
                totalUsers={filteredUsers.length}
                hasMoreStudents={hasMoreStudents}
                onLoadMore={handleLoadMoreStudents}
                showPhone={preferences.showPhone}
                todayRegisteredCount={todayRegisteredCount}
                activeTestCompletedCount={activeTestCompletedCount}
                loading={loading}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                sortBy={sortBy}
                sortOrder={sortOrder}
                onOpenSort={() => {
                  buzz("light");
                  setSortSheet(true);
                }}
                activeFiltersCount={activeFiltersCount}
                onOpenFilter={() => {
                  buzz("light");
                  setFilterSheet(true);
                }}
                activeTestMap={activeTestMap}
                busyStudentIds={busyStudentIds}
                onActivateSingle={handleActivateSingle}
                onDeactivateSingle={handleDeactivateSingle}
                onReactivateSingle={handleReactivateSingle}
                onOpenActions={(student) => {
                  buzz("light");
                  setActionsSheet({ isOpen: true, student });
                }}
                onOpenSchoolActivate={() => {
                  buzz("light");
                  setSchoolActivateSheet({ isOpen: true, school: "" });
                }}
                pendingActivationCount={pendingActivationCount}
                onActivateAll={handleActivateAll}
                activatingAll={activatingAll}
                studentListScope={studentListScope}
                onChangeStudentScope={setStudentListScope}
                activeTestAssignedCount={
                  activeTest
                    ? Object.keys(activeTestMap[String(activeTest.id)] || {})
                        .length
                    : 0
                }
                loadMoreAmount={Math.min(
                  preferences.pageSize,
                  Math.max(0, filteredUsers.length - visibleUsers.length),
                )}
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
                onSelectTest={(id) => {
                  buzz("light");
                  fetchTestResults(id);
                }}
                onBack={() => {
                  buzz("light");
                  setSelectedTest(null);
                  setTestResults({ students: [] });
                  setBranchView(null);
                }}
                onDeleteTest={handleDeleteTest}
                deletingTest={deletingTest}
                onExport={exportGradesToExcel}
                onHaptic={buzz}
                showPhone={preferences.showPhone}
              />
            )}

            {activeTab === "stats" && (
              <StatsTab
                stats={stats}
                tests={tests}
                users={users}
                onBack={() => setActiveTab("home")}
              />
            )}

            {activeTab === "settings" && (
              <SettingsTab
                adminProfile={adminProfile}
                onLogout={handleLogout}
                preferences={preferences}
                onPreferenceChange={updatePreference}
                onRefresh={refreshAllData}
                isRefreshing={isRefreshing}
                onEditProfile={handleEditProfile}
                onOpenStats={() => {
                  buzz("light");
                  setActiveTab("stats");
                }}
              />
            )}
          </main>

          {/* ============ BOTTOM NAV ============ */}
          <nav className="ma-bottom-nav" aria-label={tr("التنقل الرئيسي")}>
            <div className="ma-nav-pill">
              <NavButton
                icon={Home}
                label={tr("الرئيسية")}
                active={activeTab === "home" || activeTab === "stats"}
                onClick={() => {
                  buzz("light");
                  setActiveTab("home");
                }}
              />
              <NavButton
                icon={Users}
                label={tr("الطلاب")}
                active={activeTab === "students"}
                onClick={() => {
                  buzz("light");
                  setStudentListScope("all");
                  setActiveTab("students");
                }}
              />
              <NavButton
                icon={ClipboardList}
                label={tr("كشف الدرجات")}
                active={activeTab === "tests"}
                onClick={() => {
                  buzz("light");
                  setActiveTab("tests");
                }}
                badge={unseenTestsCount || null}
              />
              <NavButton
                icon={Settings}
                label={tr("الإعدادات")}
                active={activeTab === "settings"}
                onClick={() => {
                  buzz("light");
                  setActiveTab("settings");
                }}
              />
            </div>
            <button
              className={`ma-nav-search-button ${
                activeTab === "students" ? "is-active" : ""
              }`}
              type="button"
              aria-label={tr("بحث عن طالب")}
              title={tr("بحث عن طالب")}
              onClick={() => {
                buzz("light");
                setStudentListScope("all");
                setActiveTab("students");
              }}
            >
              <Search size={24} strokeWidth={2} />
            </button>
          </nav>

          {/* ============ SORT SHEET ============ */}
          {sortSheet && (
            <Sheet
              onClose={() => setSortSheet(false)}
              title={tr("ترتيب الطلاب")}
            >
              <div className="ma-sheet-list">
                {SORT_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const isActive = sortBy === opt.key;
                  return (
                    <button
                      key={opt.key}
                      className={`ma-sheet-list-item ${
                        isActive ? "active" : ""
                      }`}
                      onClick={() => handleSortSelect(opt.key)}
                    >
                      <div className="ma-sheet-item-left">
                        <div className="ma-sheet-item-icon">
                          <Icon size={18} />
                        </div>
                        <span>{tr(opt.label)}</span>
                      </div>
                      {isActive && (
                        <div className="ma-sheet-item-right">
                          <span className="ma-sort-dir-label">
                            {sortOrder === "asc"
                              ? sortBy === "created_at"
                                ? tr("الأقدم")
                                : tr("تصاعدي")
                              : sortBy === "created_at"
                              ? tr("الأحدث")
                              : tr("تنازلي")}
                          </span>
                          {sortOrder === "asc" ? (
                            <ArrowUp size={18} />
                          ) : (
                            <ArrowDown size={18} />
                          )}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="ma-sheet-hint">
                {tr("اضغط على الخيار نفسه مرتين لتبديل الاتجاه")}
              </div>
            </Sheet>
          )}

          {/* ============ FILTER SHEET ============ */}
          {filterSheet && (
            <Sheet
              onClose={() => setFilterSheet(false)}
              title={tr("فلترة الطلاب")}
            >
              <div className="ma-filter-section">
                <div className="ma-filter-section-heading">
                  <label className="ma-filter-label">
                    {tr("الفرع الدراسي")}
                  </label>
                  <span className="ma-filter-section-hint">
                    {tr("يمكن اختيار فرع واحد")}
                  </span>
                </div>
                <div className="ma-filter-switch-list">
                  {BRANCHES.map((branch) => (
                    <ToggleRow
                      key={branch}
                      title={tr(branch)}
                      description={tr(
                        filterBranch === branch
                          ? "الفلتر مفعّل"
                          : "اضغط لتفعيل هذا الفرع",
                      )}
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
                  <label className="ma-filter-label">
                    {tr("المدرسة / المركز")}
                  </label>
                  <span className="ma-filter-section-hint">
                    {tr("يمكن اختيار جهة واحدة")}
                  </span>
                </div>
                <div className="ma-filter-switch-list">
                  {SCHOOLS.map((school) => (
                    <ToggleRow
                      key={school}
                      title={tr(school)}
                      description={tr(
                        filterSchool === school
                          ? "الفلتر مفعّل"
                          : "اضغط لتفعيل هذه الجهة",
                      )}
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
                  {tr("مسح الفلاتر")}
                </button>
                <button
                  className="ma-btn-primary"
                  onClick={() => setFilterSheet(false)}
                >
                  {tr("عرض")} {filteredUsers.length} {tr("طالب")}
                </button>
              </div>
            </Sheet>
          )}

          {/* ============ DEACTIVATE SHEET ============ */}
          {deactivateSheet.isOpen && (
            <Sheet
              onClose={() =>
                !deactivateSheet.deleting &&
                setDeactivateSheet({
                  isOpen: false,
                  studentId: null,
                  activationId: null,
                  studentName: "",
                  deleting: false,
                })
              }
              title={tr("تأكيد إلغاء التفعيل")}
            >
              <div className="ma-delete-body">
                <div className="ma-delete-icon">
                  <AlertTriangle size={32} />
                </div>
                <h3 className="ma-delete-title">{tr("إلغاء التفعيل؟")}</h3>
                <p className="ma-delete-msg">
                  {tr("سيتم إلغاء تفعيل الطالب")}{" "}
                  <strong>"{deactivateSheet.studentName}"</strong>{" "}
                  {tr("من اختبار")}{" "}
                  <strong>
                    "{activeTest?.title || tr("الاختبار المحدد")}"
                  </strong>{" "}
                  {tr("فقط.")}
                  <br />
                  <span style={{ color: "#dc2626", fontWeight: 700 }}>
                    {tr("⚠️ سيتم حذف إجاباته إن وُجدت.")}
                  </span>
                </p>
              </div>
              <div className="ma-sheet-actions">
                <button
                  className="ma-btn-secondary"
                  onClick={() =>
                    setDeactivateSheet({
                      isOpen: false,
                      studentId: null,
                      activationId: null,
                      studentName: "",
                      deleting: false,
                    })
                  }
                  disabled={deactivateSheet.deleting}
                >
                  {tr("إلغاء")}
                </button>
                <button
                  className="ma-btn-danger"
                  onClick={confirmDeactivate}
                  disabled={deactivateSheet.deleting}
                >
                  {deactivateSheet.deleting
                    ? tr("جاري الإلغاء...")
                    : tr("نعم، ألغِ التفعيل")}
                </button>
              </div>
            </Sheet>
          )}

          {/* ============ REACTIVATE SHEET ============ */}
          {reactivateSheet.isOpen && (
            <Sheet
              onClose={() =>
                !reactivateSheet.reactivating &&
                setReactivateSheet({
                  isOpen: false,
                  studentId: null,
                  activationId: null,
                  studentName: "",
                  score: 0,
                  reactivating: false,
                })
              }
              title={tr("إعادة تفعيل الطالب")}
            >
              <div className="ma-activate-info">
                <div className="ma-activate-icon">
                  <RefreshCw size={32} />
                </div>
                <div className="ma-activate-count">
                  <strong>{reactivateSheet.studentName}</strong>
                </div>
                <div className="ma-activate-sub">
                  {tr("سيتمكن الطالب من الاختبار مرة أخرى")}
                </div>
                <div className="ma-activate-test-name">
                  {tr("الدرجة الحالية:")} {reactivateSheet.score}
                </div>
                <div className="ma-activate-meta">
                  <span>
                    {tr("عند التسليم سيتم احتساب الدرجة الأعلى بين الدرجتين")}
                  </span>
                </div>
              </div>
              <div className="ma-sheet-actions">
                <button
                  className="ma-btn-secondary"
                  onClick={() =>
                    setReactivateSheet({
                      isOpen: false,
                      studentId: null,
                      activationId: null,
                      studentName: "",
                      score: 0,
                      reactivating: false,
                    })
                  }
                  disabled={reactivateSheet.reactivating}
                >
                  {tr("إلغاء")}
                </button>
                <button
                  className="ma-btn-primary"
                  onClick={confirmReactivate}
                  disabled={reactivateSheet.reactivating}
                >
                  {reactivateSheet.reactivating
                    ? tr("جاري...")
                    : tr("إعادة التفعيل")}
                </button>
              </div>
            </Sheet>
          )}

          {/* ============ SCHOOL ACTIVATE SHEET ============ */}
          {schoolActivateSheet.isOpen && (
            <Sheet
              onClose={() =>
                setSchoolActivateSheet({ isOpen: false, school: "" })
              }
              title={tr("تفعيل حسب المدرسة")}
            >
              <div className="ma-filter-section">
                <label className="ma-filter-label">
                  {tr("اختر المدرسة / المركز")}
                </label>
                <div className="ma-sheet-list">
                  {SCHOOLS.map((s) => (
                    <button
                      key={s}
                      className={`ma-sheet-list-item ${
                        schoolActivateSheet.school === s ? "active" : ""
                      }`}
                      onClick={() => {
                        buzz("light");
                        setSchoolActivateSheet((p) => ({ ...p, school: s }));
                      }}
                    >
                      <div className="ma-sheet-item-left">
                        <div className="ma-sheet-item-icon">
                          <SchoolIcon size={18} />
                        </div>
                        <span>{tr(s)}</span>
                      </div>
                      {schoolActivateSheet.school === s && (
                        <div className="ma-sheet-item-right">
                          <Check size={18} />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
              <div className="ma-sheet-actions">
                <button
                  className="ma-btn-secondary"
                  onClick={() =>
                    setSchoolActivateSheet({ isOpen: false, school: "" })
                  }
                >
                  {tr("إلغاء")}
                </button>
                <button
                  className="ma-btn-primary"
                  onClick={handleActivateBySchool}
                  disabled={!schoolActivateSheet.school}
                >
                  {tr("تفعيل الاختبار")}
                </button>
              </div>
            </Sheet>
          )}

          {/* ============ PREMIUM BULK ACTIVATION CONFIRMATION ============ */}
          {activationConfirmSheet.isOpen && (
            <Sheet
              variant="ma-sheet--activation-confirm"
              onClose={() =>
                setActivationConfirmSheet({
                  isOpen: false,
                  testId: null,
                  testTitle: "",
                  studentIds: [],
                  completedActivationIds: [],
                  mode: null,
                  school: null,
                })
              }
              title={tr("تأكيد تفعيل الطلاب")}
            >
              <div
                className="ma-activation-confirm-layout"
                dir={preferences.language === "en" ? "ltr" : "rtl"}
              >
                <div className="ma-activation-confirm-hero">
                  <span className="ma-activation-confirm-icon">
                    <UserCheck size={27} strokeWidth={2.1} />
                  </span>
                  <div className="ma-activation-confirm-copy">
                    <span className="ma-activation-confirm-eyebrow">
                      {tr("مراجعة قبل التنفيذ")}
                    </span>
                    <strong>
                      {activationConfirmSheet.mode === "school"
                        ? tr("تفعيل طلاب المدرسة")
                        : tr("تفعيل جميع الطلاب")}
                    </strong>
                    <small>
                      {activationConfirmSheet.mode === "school"
                        ? tr(activationConfirmSheet.school)
                        : tr(
                            "سيتم تطبيق الإجراء على الطلاب الظاهرين ضمن القائمة الحالية.",
                          )}
                    </small>
                  </div>
                </div>

                <div className="ma-activation-confirm-test">
                  <span className="ma-activation-confirm-test-icon">
                    <FileText size={18} />
                  </span>
                  <span>
                    <small>{tr("الاختبار المستهدف")}</small>
                    <strong>{activationConfirmSheet.testTitle}</strong>
                  </span>
                </div>

                <div className="ma-activation-confirm-total">
                  <strong>
                    {activationConfirmSheet.studentIds.length +
                      activationConfirmSheet.completedActivationIds.length}
                  </strong>
                  <span>{tr("طالب سيتم تحديث حالة وصولهم")}</span>
                </div>

                <div className="ma-activation-confirm-breakdown">
                  <div className="is-new">
                    <span className="ma-activation-confirm-breakdown-icon">
                      <UserPlus size={16} />
                    </span>
                    <span>
                      <small>{tr("تفعيل لأول مرة")}</small>
                      <strong>
                        {activationConfirmSheet.studentIds.length} {tr("طالب")}
                      </strong>
                    </span>
                  </div>
                  <div className="is-returning">
                    <span className="ma-activation-confirm-breakdown-icon">
                      <RefreshCw size={16} />
                    </span>
                    <span>
                      <small>{tr("إعادة تفعيل مكتملين")}</small>
                      <strong>
                        {activationConfirmSheet.completedActivationIds.length}{" "}
                        {tr("طالب")}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="ma-activation-confirm-note">
                  <Info size={16} />
                  <span>
                    {tr(
                      "سيتمكن الطلاب من الدخول إلى الاختبار بعد التفعيل. إعادة تفعيل من أكملوا الاختبار ستسمح لهم بالمحاولة مجدداً مع الاحتفاظ بأفضل درجة.",
                    )}
                  </span>
                </div>

                <div className="ma-activation-confirm-actions">
                  <button
                    type="button"
                    className="ma-activation-confirm-cancel"
                    onClick={() =>
                      setActivationConfirmSheet({
                        isOpen: false,
                        testId: null,
                        testTitle: "",
                        studentIds: [],
                        completedActivationIds: [],
                        mode: null,
                        school: null,
                      })
                    }
                  >
                    {tr("إلغاء")}
                  </button>
                  <button
                    type="button"
                    className="ma-activation-confirm-submit"
                    onClick={confirmActivationBatch}
                    disabled={activatingAll}
                  >
                    <UserCheck size={18} /> {tr("تأكيد التفعيل")}
                  </button>
                </div>
              </div>
            </Sheet>
          )}

          {/* ============ PREMIUM STUDENT ACTIONS SHEET ============ */}
          {actionsSheet.isOpen && actionsSheet.student && (
            <Sheet
              variant="ma-sheet--student-actions ma-sheet--premium-student"
              onClose={() => setActionsSheet({ isOpen: false, student: null })}
              title={tr("إجراءات الطالب")}
            >
              <div
                className="ma-student-action-premium"
                dir={preferences.language === "en" ? "ltr" : "rtl"}
              >
                <section className="ma-student-profile-hero">
                  <div className="ma-student-profile-avatar">
                    {(actionsSheet.student.name || "؟").trim().charAt(0)}
                  </div>
                  <div className="ma-student-profile-copy">
                    <span className="ma-student-profile-eyebrow">
                      {tr("ملف الطالب")}
                    </span>
                    <strong>
                      {actionsSheet.student.name || tr("طالب غير محدد")}
                    </strong>
                    <small dir="ltr">
                      {actionsSheet.student.username
                        ? `@${actionsSheet.student.username}`
                        : tr("حساب طالب على منصة النخبة")}
                    </small>
                  </div>
                  <span
                    className={`ma-student-profile-status ${
                      actionsStudentActivation?.status === "active"
                        ? actionsStudentActivation.startedAt
                          ? "is-progress"
                          : "is-active"
                        : actionsStudentActivation?.status === "completed"
                        ? "is-completed"
                        : "is-neutral"
                    }`}
                  >
                    <i />
                    {actionsStudentActivation?.status === "active"
                      ? actionsStudentActivation.startedAt
                        ? tr("قيد الحل")
                        : tr("مفعّل ولم يبدأ")
                      : actionsStudentActivation?.status === "completed"
                      ? tr("أكمل الاختبار")
                      : activeTest
                      ? tr("غير مفعّل")
                      : tr("لا يوجد اختبار مفتوح")}
                  </span>
                </section>

                <section className="ma-student-profile-details">
                  <div className="ma-student-detail-item">
                    <span className="ma-student-detail-icon">
                      <BookOpen size={17} />
                    </span>
                    <span className="ma-student-detail-copy">
                      <small>{tr("الفرع الدراسي")}</small>
                      <strong>
                        {tr(actionsSheet.student.branch || "غير محدد")}
                      </strong>
                    </span>
                  </div>
                  <div className="ma-student-detail-item">
                    <span className="ma-student-detail-icon">
                      <SchoolIcon size={17} />
                    </span>
                    <span className="ma-student-detail-copy">
                      <small>{tr("المدرسة / المركز")}</small>
                      <strong>
                        {tr(actionsSheet.student.school || "غير محدد")}
                      </strong>
                    </span>
                  </div>
                  <div className="ma-student-detail-item is-wide">
                    <span className="ma-student-detail-icon">
                      <Phone size={17} />
                    </span>
                    <span className="ma-student-detail-copy">
                      <small>{tr("رقم التواصل")}</small>
                      <strong dir="ltr">
                        {actionsSheet.student.phone || tr("غير مضاف")}
                      </strong>
                    </span>
                  </div>
                </section>

                {activeTest && (
                  <div className="ma-student-selected-test">
                    <span className="ma-student-selected-test-icon">
                      <FileText size={17} />
                    </span>
                    <span>
                      <small>{tr("حالة الطالب في الاختبار المحدد")}</small>
                      <strong>{activeTest.title}</strong>
                    </span>
                    <span className="ma-student-selected-test-arrow">
                      <ChevronLeft size={16} />
                    </span>
                  </div>
                )}

                <section className="ma-student-actions-section">
                  <div className="ma-student-actions-section-heading">
                    <div>
                      <small>{tr("إدارة الحساب")}</small>
                      <strong>{tr("ماذا تريد أن تعدّل؟")}</strong>
                    </div>
                    <span>{tr("3 خيارات")}</span>
                  </div>
                  <div className="ma-student-action-premium-list">
                    <button
                      className="ma-student-action-premium-item"
                      onClick={() =>
                        handleEditField(actionsSheet.student, "name")
                      }
                      type="button"
                    >
                      <span className="ma-student-action-premium-icon is-blue">
                        <Pencil size={20} />
                      </span>
                      <span className="ma-student-action-premium-copy">
                        <strong>{tr("تعديل اسم الطالب")}</strong>
                        <small>{tr("تغيير الاسم الظاهر في المنصة")}</small>
                      </span>
                      <span className="ma-student-action-premium-arrow">
                        <ChevronLeft size={18} />
                      </span>
                    </button>
                    <button
                      className="ma-student-action-premium-item"
                      onClick={() =>
                        handleEditField(actionsSheet.student, "school")
                      }
                      type="button"
                    >
                      <span className="ma-student-action-premium-icon is-violet">
                        <SchoolIcon size={20} />
                      </span>
                      <span className="ma-student-action-premium-copy">
                        <strong>{tr("تعديل المدرسة أو المركز")}</strong>
                        <small>{tr("تحديث جهة الطالب التعليمية")}</small>
                      </span>
                      <span className="ma-student-action-premium-arrow">
                        <ChevronLeft size={18} />
                      </span>
                    </button>
                    <button
                      className="ma-student-action-premium-item"
                      onClick={() =>
                        handleEditField(actionsSheet.student, "phone")
                      }
                      type="button"
                    >
                      <span className="ma-student-action-premium-icon is-mint">
                        <Phone size={20} />
                      </span>
                      <span className="ma-student-action-premium-copy">
                        <strong>{tr("تعديل رقم الجوال")}</strong>
                        <small>{tr("تحديث رقم التواصل مع الطالب")}</small>
                      </span>
                      <span className="ma-student-action-premium-arrow">
                        <ChevronLeft size={18} />
                      </span>
                    </button>
                  </div>
                </section>

                <button
                  className="ma-student-delete-premium"
                  onClick={() => {
                    setActionsSheet({ isOpen: false, student: null });
                    handleDeleteStudent(actionsSheet.student);
                  }}
                  type="button"
                >
                  <span className="ma-student-delete-premium-icon">
                    <Trash2 size={19} />
                  </span>
                  <span>
                    <strong>{tr("حذف حساب الطالب")}</strong>
                    <small>
                      {tr("حذف الحساب وجميع سجلاته المرتبطة نهائياً")}
                    </small>
                  </span>
                  <ChevronLeft size={18} />
                </button>
              </div>
            </Sheet>
          )}

          {/* ============ REDESIGNED STUDENT EDIT SHEET ============ */}
          {editFieldSheet.isOpen && editFieldSheet.student && (
            <Sheet
              variant="ma-sheet--edit-student ma-sheet--premium-edit-student"
              onClose={() =>
                !editFieldSheet.saving &&
                setEditFieldSheet({
                  isOpen: false,
                  student: null,
                  field: null,
                  value: "",
                  saving: false,
                })
              }
              title={tr`${tr("تعديل")} ${tr(
                editFieldSheet.field === "name"
                  ? "الاسم"
                  : editFieldSheet.field === "school"
                  ? "المدرسة"
                  : "رقم الجوال",
              )}`}
            >
              <div
                className="ma-student-edit-premium"
                dir={preferences.language === "en" ? "ltr" : "rtl"}
              >
                <section className="ma-student-edit-summary">
                  <span className="ma-student-edit-avatar">
                    {(editFieldSheet.student.name || "؟").trim().charAt(0)}
                  </span>
                  <span className="ma-student-edit-summary-copy">
                    <small>{tr("تعديل بيانات الطالب")}</small>
                    <strong>
                      {editFieldSheet.student.name || tr("طالب غير محدد")}
                    </strong>
                    <span>{tr("سيتم حفظ التغيير مباشرة في ملف الطالب.")}</span>
                  </span>
                </section>

                <section className="ma-student-edit-field-card">
                  <div className="ma-student-edit-field-heading">
                    <span className="ma-student-edit-field-icon">
                      {editFieldSheet.field === "name" ? (
                        <Users size={18} />
                      ) : editFieldSheet.field === "school" ? (
                        <SchoolIcon size={18} />
                      ) : (
                        <Phone size={18} />
                      )}
                    </span>
                    <span>
                      <small>{tr("الحقل المطلوب تحديثه")}</small>
                      <strong>
                        {editFieldSheet.field === "name"
                          ? tr("اسم الطالب")
                          : editFieldSheet.field === "school"
                          ? tr("المدرسة أو المركز")
                          : tr("رقم الجوال")}
                      </strong>
                    </span>
                  </div>

                  <div className="ma-student-edit-current">
                    <small>{tr("القيمة الحالية")}</small>
                    <strong
                      dir={
                        editFieldSheet.field === "phone" ||
                        preferences.language === "en"
                          ? "ltr"
                          : "rtl"
                      }
                    >
                      {editFieldSheet.student[editFieldSheet.field] ||
                        tr("غير محددة")}
                    </strong>
                  </div>

                  <div className="ma-student-edit-input-group">
                    <label htmlFor="ma-student-edit-value">
                      {tr("القيمة الجديدة")}
                    </label>
                    {editFieldSheet.field === "school" ? (
                      <div className="ma-student-edit-control">
                        <SchoolIcon size={19} />
                        <select
                          id="ma-student-edit-value"
                          value={editFieldSheet.value}
                          onChange={(e) =>
                            setEditFieldSheet((p) => ({
                              ...p,
                              value: e.target.value,
                            }))
                          }
                        >
                          <option value="">
                            {tr("اختر المدرسة أو المركز")}
                          </option>
                          {SCHOOLS.map((school) => (
                            <option key={school} value={school}>
                              {tr(school)}
                            </option>
                          ))}
                        </select>
                        <ChevronDown size={17} />
                      </div>
                    ) : (
                      <div className="ma-student-edit-control">
                        {editFieldSheet.field === "phone" ? (
                          <Phone size={19} />
                        ) : (
                          <Pencil size={19} />
                        )}
                        <input
                          id="ma-student-edit-value"
                          type={
                            editFieldSheet.field === "phone" ? "tel" : "text"
                          }
                          value={editFieldSheet.value}
                          onChange={(e) =>
                            setEditFieldSheet((p) => ({
                              ...p,
                              value: e.target.value,
                            }))
                          }
                          placeholder={
                            editFieldSheet.field === "name"
                              ? tr("اكتب اسم الطالب بالكامل")
                              : tr("أدخل رقم الجوال")
                          }
                          dir={preferences.language === "en" ? "ltr" : "rtl"}
                          inputMode={
                            editFieldSheet.field === "phone" ? "tel" : "text"
                          }
                          autoFocus
                        />
                      </div>
                    )}
                  </div>
                  <p className="ma-student-edit-hint">
                    <Info size={15} />{" "}
                    {tr(
                      "راجع القيمة الجديدة قبل الحفظ للتأكد من صحة بيانات الطالب.",
                    )}
                  </p>
                </section>

                <div className="ma-student-edit-actions">
                  <button
                    type="button"
                    className="ma-student-edit-cancel"
                    onClick={() =>
                      setEditFieldSheet({
                        isOpen: false,
                        student: null,
                        field: null,
                        value: "",
                        saving: false,
                      })
                    }
                    disabled={editFieldSheet.saving}
                  >
                    {tr("إلغاء")}
                  </button>
                  <button
                    type="button"
                    className="ma-student-edit-save"
                    onClick={saveEditField}
                    disabled={editFieldSheet.saving}
                  >
                    {editFieldSheet.saving ? (
                      <RefreshCw size={17} className="ma-spin" />
                    ) : (
                      <Check size={18} />
                    )}
                    {editFieldSheet.saving
                      ? tr("جارٍ حفظ التغييرات")
                      : tr("حفظ التغييرات")}
                  </button>
                </div>
              </div>
            </Sheet>
          )}

          {/* ============ DELETE SHEET ============ */}
          {deleteSheet.isOpen && (
            <Sheet
              title={tr("تأكيد الحذف")}
              onClose={() =>
                !deleteSheet.deleting &&
                setDeleteSheet({
                  isOpen: false,
                  type: null,
                  id: null,
                  name: "",
                  deleting: false,
                })
              }
            >
              <div className="ma-delete-body">
                <div className="ma-delete-icon">
                  <AlertTriangle size={32} />
                </div>
                <h3 className="ma-delete-title">
                  {deleteSheet.type === "test"
                    ? tr("حذف الكشف؟")
                    : tr("حذف الطالب؟")}
                </h3>
                <p className="ma-delete-msg">
                  {deleteSheet.type === "test"
                    ? tr(
                        "سيتم حذف الكشف وجميع التفعيلات والدرجات نهائياً. لا يمكن التراجع.",
                      )
                    : tr`سيتم حذف الطالب "${deleteSheet.name}" وجميع تفعيلاته ودرجاته نهائياً.`}
                </p>
              </div>
              <div className="ma-sheet-actions">
                <button
                  className="ma-btn-secondary"
                  onClick={() =>
                    setDeleteSheet({
                      isOpen: false,
                      type: null,
                      id: null,
                      name: "",
                      deleting: false,
                    })
                  }
                  disabled={deleteSheet.deleting}
                >
                  {tr("إلغاء")}
                </button>
                <button
                  className="ma-btn-danger"
                  onClick={
                    deleteSheet.type === "test"
                      ? confirmDeleteTest
                      : confirmDeleteStudent
                  }
                  disabled={deleteSheet.deleting}
                >
                  {deleteSheet.deleting ? tr("جاري الحذف...") : tr("نعم، احذف")}
                </button>
              </div>
            </Sheet>
          )}

          {/* ============ PROFILE EDIT SHEET ============ */}
          {profileEditSheet.isOpen && (
            <Sheet
              variant="ma-sheet--profile-edit"
              title={tr("تعديل الملف الشخصي")}
              onClose={() =>
                !profileEditSheet.saving &&
                setProfileEditSheet((p) => ({ ...p, isOpen: false }))
              }
            >
              <div
                className="ma-profile-edit-content"
                dir={preferences.language === "en" ? "ltr" : "rtl"}
              >
                <div className="ma-profile-edit-intro">
                  <div className="ma-profile-edit-intro-icon">
                    <Shield size={23} strokeWidth={1.9} />
                  </div>
                  <div className="ma-profile-edit-intro-copy">
                    <strong>{tr("بيانات حساب المسؤول")}</strong>
                    <span>
                      {tr("حدّث معلومات الدخول والبيانات الشخصية بأمان.")}
                    </span>
                  </div>
                  <span className="ma-profile-edit-tag">ADMIN</span>
                </div>

                <div className="ma-profile-edit-section">
                  <div className="ma-profile-edit-section-heading">
                    <strong>{tr("المعلومات الأساسية")}</strong>
                    <span>{tr("تظهر هذه البيانات داخل لوحة الإدارة")}</span>
                  </div>

                  <div className="ma-profile-edit-field">
                    <label htmlFor="ma-admin-profile-name">
                      {tr("الاسم الكامل")}
                    </label>
                    <div className="ma-profile-edit-control">
                      <span className="ma-profile-edit-control-icon">
                        <UserCheck size={18} />
                      </span>
                      <input
                        id="ma-admin-profile-name"
                        type="text"
                        value={profileEditSheet.name}
                        onChange={(e) =>
                          setProfileEditSheet((p) => ({
                            ...p,
                            name: e.target.value,
                          }))
                        }
                        placeholder={tr("أدخل الاسم الكامل")}
                        dir="auto"
                        autoFocus
                        autoComplete="name"
                      />
                    </div>
                  </div>

                  <div className="ma-profile-edit-field">
                    <label htmlFor="ma-admin-profile-username">
                      {tr("اسم المستخدم")}
                    </label>
                    <div className="ma-profile-edit-control">
                      <span className="ma-profile-edit-control-icon ma-profile-edit-at">
                        @
                      </span>
                      <input
                        id="ma-admin-profile-username"
                        type="text"
                        value={profileEditSheet.username}
                        onChange={(e) =>
                          setProfileEditSheet((p) => ({
                            ...p,
                            username: e.target.value,
                          }))
                        }
                        placeholder="username"
                        dir="ltr"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck="false"
                        autoComplete="username"
                      />
                    </div>
                    <small className="ma-profile-edit-field-hint">
                      <Info size={13} />{" "}
                      {tr(
                        "يُستخدم لتسجيل الدخول، وقد يتطلب تأكيد البريد الإلكتروني.",
                      )}
                    </small>
                  </div>
                </div>

                <div className="ma-profile-edit-password-section">
                  <div className="ma-profile-edit-section-heading">
                    <div className="ma-profile-edit-password-heading-icon">
                      <Shield size={17} />
                    </div>
                    <div>
                      <strong>{tr("تغيير كلمة المرور")}</strong>
                      <span>
                        {tr("اترك الحقول فارغة إذا لم ترغب بتغييرها")}
                      </span>
                    </div>
                  </div>

                  <div className="ma-profile-edit-field">
                    <label htmlFor="ma-admin-profile-password">
                      {tr("كلمة المرور الجديدة")}
                    </label>
                    <div className="ma-profile-edit-control">
                      <span className="ma-profile-edit-control-icon">
                        <Shield size={18} />
                      </span>
                      <input
                        id="ma-admin-profile-password"
                        type="password"
                        value={profileEditSheet.newPassword}
                        onChange={(e) =>
                          setProfileEditSheet((p) => ({
                            ...p,
                            newPassword: e.target.value,
                          }))
                        }
                        placeholder={tr("6 أحرف على الأقل")}
                        dir="ltr"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck="false"
                        autoComplete="new-password"
                      />
                    </div>
                  </div>

                  <div className="ma-profile-edit-field">
                    <label htmlFor="ma-admin-profile-confirm-password">
                      {tr("تأكيد كلمة المرور")}
                    </label>
                    <div className="ma-profile-edit-control">
                      <span className="ma-profile-edit-control-icon">
                        <CheckCircle2 size={18} />
                      </span>
                      <input
                        id="ma-admin-profile-confirm-password"
                        type="password"
                        value={profileEditSheet.confirmPassword}
                        onChange={(e) =>
                          setProfileEditSheet((p) => ({
                            ...p,
                            confirmPassword: e.target.value,
                          }))
                        }
                        placeholder={tr("أعد كتابة كلمة المرور")}
                        dir="ltr"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck="false"
                        autoComplete="new-password"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="ma-profile-edit-footer">
                <button
                  className="ma-profile-edit-cancel"
                  onClick={() =>
                    setProfileEditSheet((p) => ({ ...p, isOpen: false }))
                  }
                  disabled={profileEditSheet.saving}
                  type="button"
                >
                  {tr("إلغاء")}
                </button>
                <button
                  className="ma-profile-edit-save"
                  onClick={saveProfileEdit}
                  disabled={profileEditSheet.saving}
                  type="button"
                >
                  {profileEditSheet.saving ? (
                    <RefreshCw size={17} className="ma-spin" />
                  ) : (
                    <Check size={18} />
                  )}
                  {tr(
                    profileEditSheet.saving
                      ? "جارٍ حفظ التعديلات"
                      : "حفظ التغييرات",
                  )}
                </button>
              </div>
            </Sheet>
          )}
        </div>
      </>
    </AdminLanguageContext.Provider>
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
        <Icon size={25} strokeWidth={2} />
        {badge ? (
          <span className="ma-nav-badge">{badge > 99 ? "99+" : badge}</span>
        ) : null}
      </div>
      <span className="ma-nav-label">{label}</span>
    </button>
  );
}

function Sheet({ children, onClose, title, variant = "" }) {
  const tr = useAdminT();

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
        className={`ma-sheet ${variant}`.trim()}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={tr(title || "تأكيد الإجراء")}
      >
        <div className="ma-sheet-handle-wrap">
          <div className="ma-sheet-handle" />
        </div>

        <div className="ma-sheet-header">
          <div className="ma-sheet-header-left">
            <div className="ma-sheet-title-badge">
              {title?.includes("إجراءات") ||
              title?.includes("Student actions") ? (
                <Users size={20} strokeWidth={2.4} />
              ) : title?.includes("تعديل") || title?.includes("Edit") ? (
                <Pencil size={20} strokeWidth={2.4} />
              ) : title?.includes("حذف") || title?.includes("Delete") ? (
                <Trash2 size={20} strokeWidth={2.4} />
              ) : title?.includes("تفعيل") ||
                title?.includes("activation") ||
                title?.includes("Activate") ? (
                <UserCheck size={20} strokeWidth={2.4} />
              ) : title?.includes("ترتيب") || title?.includes("Sort") ? (
                <ArrowUpDown size={20} strokeWidth={2.4} />
              ) : title?.includes("فلترة") || title?.includes("Filter") ? (
                <Filter size={20} strokeWidth={2.4} />
              ) : (
                <Settings size={20} strokeWidth={2.4} />
              )}
            </div>
            <div className="ma-sheet-header-text">
              <h3 className="ma-sheet-title">{tr(title || "تأكيد الإجراء")}</h3>
              <span className="ma-sheet-subtitle">
                {title?.includes("إجراءات") ||
                title?.includes("Student actions")
                  ? tr("إدارة بيانات الحساب")
                  : ""}
              </span>
            </div>
          </div>
          <button
            className="ma-sheet-close"
            onClick={onClose}
            aria-label={tr("إغلاق النافذة")}
            type="button"
          >
            <ChevronDown size={22} strokeWidth={2.4} />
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
function HomeDashboardTab({
  stats,
  activeTests,
  latestStudent,
  latestActivation,
  latestBusy = false,
  activeTest,
  showPhone = false,
  onActivateLatest,
  onDeactivateLatest,
  onReactivateLatest,
  todayRegisteredCount,
  loading,
  onViewStudents,
  onViewTests,
  onViewStats,
  onManageTest,
  onOpenLatestStudent,
}) {
  const tr = useAdminT();
  const language = useAdminLanguage();

  return (
    <div className="ma-tab ma-dashboard-tab">
      <section
        className={`ma-active-banner ma-dashboard-hero ${
          activeTests.length ? "has-active-test" : ""
        }`}
      >
        <div className="ma-dashboard-hero-art" aria-hidden="true">
          <svg
            className="ma-education-illustration"
            viewBox="0 0 230 205"
            role="presentation"
          >
            <defs>
              <linearGradient id="maStudentCard" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#FFFFFF" />
                <stop offset="1" stopColor="#E8F5FB" />
              </linearGradient>
              <linearGradient id="maStudentBlue" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#75B8DD" />
                <stop offset="1" stopColor="#2F729D" />
              </linearGradient>
              <linearGradient id="maStudentMint" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#B8E5D0" />
                <stop offset="1" stopColor="#63B38E" />
              </linearGradient>
              <filter
                id="maStudentShadow"
                x="-35%"
                y="-30%"
                width="170%"
                height="180%"
              >
                <feDropShadow
                  dx="0"
                  dy="8"
                  stdDeviation="7"
                  floodColor="#245D80"
                  floodOpacity=".19"
                />
              </filter>
              <filter
                id="maStudentFloatShadow"
                x="-50%"
                y="-50%"
                width="200%"
                height="200%"
              >
                <feDropShadow
                  dx="0"
                  dy="4"
                  stdDeviation="4"
                  floodColor="#245D80"
                  floodOpacity=".16"
                />
              </filter>
            </defs>
            <circle cx="119" cy="104" r="82" fill="#FFFFFF" opacity=".20" />
            <circle
              cx="119"
              cy="104"
              r="66"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity=".43"
              strokeWidth="1.5"
            />
            <ellipse
              cx="118"
              cy="184"
              rx="72"
              ry="9"
              fill="#245D80"
              opacity=".13"
            />
            <g filter="url(#maStudentShadow)" transform="rotate(-5 119 104)">
              <rect
                x="70"
                y="30"
                width="104"
                height="145"
                rx="21"
                fill="url(#maStudentCard)"
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              <circle cx="122" cy="83" r="31" fill="#D9EDF7" />
              <circle cx="122" cy="78" r="17" fill="#E8BFA3" />
              <path
                d="M105 76 C105 59 116 54 126 56 C139 58 142 69 139 79 C134 71 126 70 120 69 C115 74 111 77 105 76Z"
                fill="#39556A"
              />
              <path
                d="M89 132 C91 111 104 101 122 101 C140 101 153 112 155 132 L155 143 L89 143Z"
                fill="url(#maStudentBlue)"
              />
              <path
                d="M111 102 L122 114 L133 102"
                fill="none"
                stroke="#FFFFFF"
                strokeOpacity=".8"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <rect
                x="91"
                y="151"
                width="62"
                height="5"
                rx="2.5"
                fill="#B7D5E6"
              />
              <rect
                x="103"
                y="161"
                width="38"
                height="4"
                rx="2"
                fill="#D1E5F0"
              />
            </g>
            <g
              filter="url(#maStudentFloatShadow)"
              transform="rotate(-8 57 127)"
            >
              <circle cx="56" cy="119" r="22" fill="#FFFFFF" />
              <circle cx="56" cy="114" r="8" fill="#E9C3A8" />
              <path
                d="M41 134 C43 123 49 121 56 121 C64 121 70 125 72 134Z"
                fill="#6BA9C9"
              />
              <path
                d="M48 112 C48 103 54 100 60 103 C65 105 66 111 64 115 C59 110 54 109 48 112Z"
                fill="#465D6D"
              />
            </g>
            <g
              filter="url(#maStudentFloatShadow)"
              transform="rotate(8 184 143)"
            >
              <circle cx="184" cy="139" r="25" fill="#FFFFFF" />
              <circle cx="184" cy="133" r="9" fill="#D9A98D" />
              <path
                d="M167 155 C169 143 175 140 184 140 C194 140 200 145 201 155Z"
                fill="#6D9C86"
              />
              <path
                d="M176 131 C176 122 182 119 189 122 C194 124 195 130 192 135 C188 129 182 128 176 131Z"
                fill="#405667"
              />
            </g>
            <g filter="url(#maStudentFloatShadow)">
              <circle cx="177" cy="49" r="17" fill="#FFFFFF" />
              <circle cx="177" cy="49" r="12.5" fill="url(#maStudentMint)" />
              <path
                d="M171 49 L175 53 L183 44"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
            <path
              d="M42 58 L45 64 L51 67 L45 70 L42 76 L39 70 L33 67 L39 64Z"
              fill="#FFFFFF"
              opacity=".82"
            />
            <circle cx="190" cy="91" r="3" fill="#FFFFFF" opacity=".78" />
            <circle cx="68" cy="164" r="3" fill="#FFFFFF" opacity=".8" />
          </svg>
        </div>

        <div className="ma-active-body">
          <div className="ma-active-label">
            <span className="ma-live-dot" /> {tr("لوحة الإدارة")}
          </div>
          <h1 className="ma-active-title">{tr("إدارة الطلاب")}</h1>
          <p className="ma-active-description">
            {tr("تابع التسجيلات والاختبارات من مكان واحد.")}
          </p>
          <div className="ma-active-meta">
            <span>
              <Users size={13} /> {stats.totalStudents} {tr("طالب مسجّل")}
            </span>
          </div>
          <button
            className="ma-hero-cta"
            onClick={onViewStudents}
            type="button"
          >
            {tr("عرض الطلاب")} <ChevronLeft size={16} />
          </button>
          {activeTests.length > 0 && (
            <div className="ma-dashboard-active-test">
              <span className="ma-live-dot" />
              <span className="ma-dashboard-active-test-label">
                {activeTests.length} {tr("اختبار نشط الآن")}
              </span>
            </div>
          )}
        </div>
      </section>

      <section className="ma-dashboard-section ma-latest-section">
        <div className="ma-dashboard-section-heading">
          <h2>{tr("آخر طالب سجّل")}</h2>
          <button
            className="ma-view-all"
            onClick={onViewStudents}
            type="button"
          >
            {tr("عرض الكل")} <ChevronLeft size={14} />
          </button>
        </div>

        {loading ? (
          <StudentCardSkeleton />
        ) : latestStudent ? (
          <StudentIdentityCard
            user={latestStudent}
            activation={latestActivation}
            busy={latestBusy}
            activeTestAvailable={Boolean(activeTest)}
            onOpen={() => onOpenLatestStudent(latestStudent)}
            onActivate={() => onActivateLatest?.(latestStudent.id)}
            onDeactivate={() => onDeactivateLatest?.(latestStudent.id)}
            onReactivate={() => onReactivateLatest?.(latestStudent.id)}
            showPhone={showPhone}
            listMode
          />
        ) : (
          <div className="ma-dashboard-empty">
            <div className="ma-dashboard-empty-icon">
              <Users size={22} />
            </div>
            <div>
              <strong>{tr("لا يوجد طلاب مسجلون بعد")}</strong>
              <span>{tr("سيظهر هنا أحدث طالب فور إتمام التسجيل.")}</span>
            </div>
          </div>
        )}
      </section>

      <section className="ma-dashboard-section ma-active-tests-section">
        <div className="ma-dashboard-section-heading ma-active-tests-heading">
          <div>
            <h2>{tr("متابعة الاختبارات النشطة")}</h2>
            <span className="ma-active-tests-subtitle">
              {tr("حالة الطلاب في كل اختبار مفتوح")}
            </span>
          </div>
          <button className="ma-view-all" onClick={onViewStats} type="button">
            {tr("الإحصائيات")} <BarChart3 size={14} />
          </button>
        </div>

        {activeTests.length === 0 ? (
          <div className="ma-dashboard-empty ma-active-tests-empty">
            <div className="ma-dashboard-empty-icon">
              <BookOpen size={22} />
            </div>
            <div>
              <strong>{tr("لا توجد اختبارات نشطة حالياً")}</strong>
              <span>
                {tr("عند فتح اختبار سيظهر هنا لمتابعة تفعيل الطلاب وتقدمهم.")}
              </span>
            </div>
            <button type="button" onClick={onViewTests}>
              {tr("عرض الكشوف")}
            </button>
          </div>
        ) : (
          <div className="ma-active-tests-list">
            {activeTests.map((test) => {
              const total = Number(test.studentCount || 0);
              const completed = Number(test.completedCount || 0);
              const inProgress = Number(test.activeCount || 0);
              const notStarted = Number(test.pendingCount || 0);
              const progressed = Math.min(total, completed + inProgress);
              const progress = total > 0 ? (progressed / total) * 100 : 0;
              return (
                <article className="ma-active-test-card" key={test.id}>
                  <div className="ma-active-test-card-top">
                    <div className="ma-active-test-title-wrap">
                      <div className="ma-active-test-grade-art">
                        <GradeCardArtwork kind="test" />
                      </div>
                      <div className="ma-active-test-title-copy">
                        <strong>{test.title || tr("اختبار بدون عنوان")}</strong>
                        <span>
                          {test.questions_count || 0} {tr("سؤال")} <i />{" "}
                          {test.total_marks || 0} {tr("درجة")}
                        </span>
                      </div>
                    </div>
                    <span className="ma-active-test-live">
                      <span className="ma-live-dot" /> {tr("مفتوح الآن")}
                    </span>
                  </div>

                  <div className="ma-active-test-overview">
                    <span>
                      <Users size={15} /> {total} {tr("طالب ضمن الاختبار")}
                    </span>
                    <span>
                      {test.created_at
                        ? new Date(test.created_at).toLocaleDateString(
                            language === "en" ? "en-US" : "ar-EG",
                            { day: "numeric", month: "short" },
                          )
                        : tr("اختبار مفتوح")}
                    </span>
                  </div>

                  <div
                    className="ma-active-test-progress"
                    role="progressbar"
                    aria-label={tr("الطلاب الذين بدأوا الاختبار أو أكملوه")}
                    aria-valuemin={0}
                    aria-valuemax={total || 1}
                    aria-valuenow={progressed}
                  >
                    <span style={{ width: `${progress}%` }} />
                  </div>

                  <div className="ma-active-test-stats">
                    <div className="is-completed">
                      <span className="ma-active-test-stat-label">
                        <CheckCircle2 size={13} /> {tr("تم التسليم")}
                      </span>
                      <strong>
                        {completed} <small>{tr("طالب")}</small>
                      </strong>
                    </div>
                    <div className="is-progress">
                      <span className="ma-active-test-stat-label">
                        <Clock size={13} /> {tr("قيد الحل")}
                      </span>
                      <strong>
                        {inProgress} <small>{tr("طالب")}</small>
                      </strong>
                    </div>
                    <div className="is-pending">
                      <span className="ma-active-test-stat-label">
                        <Users size={13} /> {tr("لم يبدأ بعد")}
                      </span>
                      <strong>
                        {notStarted} <small>{tr("طالب")}</small>
                      </strong>
                    </div>
                  </div>

                  <button
                    className="ma-active-test-manage"
                    type="button"
                    onClick={() => onManageTest(test.id)}
                  >
                    {tr("عرض الطلاب المفعّل لهم الاختبار")}{" "}
                    <ChevronLeft size={17} />
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
function TestsBannerIllustration() {
  return (
    <div className="ma-tests-banner-art" aria-hidden="true">
      <svg
        className="ma-education-illustration ma-tests-education-illustration"
        viewBox="0 0 230 205"
        role="presentation"
      >
        <defs>
          <linearGradient id="maTestCard" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="1" stopColor="#E8F5FB" />
          </linearGradient>
          <linearGradient id="maTestBlue" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#75B8DD" />
            <stop offset="1" stopColor="#2F729D" />
          </linearGradient>
          <linearGradient id="maTestMint" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#B8E5D0" />
            <stop offset="1" stopColor="#63B38E" />
          </linearGradient>
          <filter
            id="maTestCardShadow"
            x="-35%"
            y="-30%"
            width="170%"
            height="180%"
          >
            <feDropShadow
              dx="0"
              dy="8"
              stdDeviation="7"
              floodColor="#245D80"
              floodOpacity=".19"
            />
          </filter>
          <filter
            id="maTestFloatShadow"
            x="-50%"
            y="-50%"
            width="200%"
            height="200%"
          >
            <feDropShadow
              dx="0"
              dy="4"
              stdDeviation="4"
              floodColor="#245D80"
              floodOpacity=".16"
            />
          </filter>
        </defs>

        <circle cx="119" cy="104" r="82" fill="#FFFFFF" opacity=".20" />
        <circle
          cx="119"
          cy="104"
          r="66"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity=".43"
          strokeWidth="1.5"
        />
        <ellipse
          cx="118"
          cy="184"
          rx="72"
          ry="9"
          fill="#245D80"
          opacity=".13"
        />

        <g filter="url(#maTestCardShadow)" transform="rotate(-5 119 104)">
          <rect
            x="69"
            y="27"
            width="106"
            height="151"
            rx="21"
            fill="url(#maTestCard)"
            stroke="#FFFFFF"
            strokeWidth="2"
          />
          <rect
            x="84"
            y="42"
            width="76"
            height="22"
            rx="7"
            fill="url(#maTestBlue)"
          />
          <rect
            x="94"
            y="50"
            width="36"
            height="5"
            rx="2.5"
            fill="#FFFFFF"
            opacity=".95"
          />
          <rect
            x="136"
            y="49"
            width="14"
            height="7"
            rx="2"
            fill="#FFFFFF"
            opacity=".55"
          />

          <circle cx="91" cy="81" r="7" fill="#D9EDF7" />
          <path
            d="M88 81 L90 83 L94 78"
            fill="none"
            stroke="#397EAD"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="104" y="77" width="48" height="5" rx="2.5" fill="#8EBBD4" />
          <rect
            x="104"
            y="85"
            width="34"
            height="3.5"
            rx="1.75"
            fill="#D1E5F0"
          />

          <circle cx="91" cy="105" r="7" fill="#D9EDF7" />
          <path
            d="M88 105 L90 107 L94 102"
            fill="none"
            stroke="#397EAD"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="104" y="101" width="48" height="5" rx="2.5" fill="#8EBBD4" />
          <rect
            x="104"
            y="109"
            width="38"
            height="3.5"
            rx="1.75"
            fill="#D1E5F0"
          />

          <circle cx="91" cy="129" r="7" fill="#F8E9D8" />
          <path
            d="M88 129 L90 131 L94 126"
            fill="none"
            stroke="#B37A45"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="104" y="125" width="48" height="5" rx="2.5" fill="#8EBBD4" />
          <rect
            x="104"
            y="133"
            width="30"
            height="3.5"
            rx="1.75"
            fill="#D1E5F0"
          />

          <rect x="84" y="151" width="76" height="13" rx="6.5" fill="#E2F0F7" />
          <rect x="89" y="155" width="52" height="5" rx="2.5" fill="#B7D5E6" />
          <rect
            x="144"
            y="155"
            width="10"
            height="5"
            rx="2.5"
            fill="url(#maTestMint)"
          />
        </g>

        <g filter="url(#maTestFloatShadow)" transform="rotate(-8 56 128)">
          <circle cx="56" cy="126" r="22" fill="#FFFFFF" />
          <circle cx="56" cy="126" r="14" fill="#EAF4FB" />
          <path
            d="M49 126 L54 131 L64 119"
            fill="none"
            stroke="#4A9B7B"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        <g filter="url(#maTestFloatShadow)" transform="rotate(8 184 143)">
          <circle cx="184" cy="139" r="25" fill="#FFFFFF" />
          <circle cx="184" cy="139" r="17" fill="#DCEEF7" />
          <path
            d="M184 128 V139 L192 144"
            fill="none"
            stroke="#397EAD"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="184" cy="139" r="2.5" fill="#397EAD" />
        </g>

        <g filter="url(#maTestFloatShadow)">
          <circle cx="177" cy="49" r="17" fill="#FFFFFF" />
          <circle cx="177" cy="49" r="12.5" fill="url(#maTestMint)" />
          <path
            d="M171 49 L175 53 L183 44"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        <path
          d="M42 58 L45 64 L51 67 L45 70 L42 76 L39 70 L33 67 L39 64Z"
          fill="#FFFFFF"
          opacity=".82"
        />
        <circle cx="190" cy="91" r="3" fill="#FFFFFF" opacity=".78" />
        <circle cx="68" cy="164" r="3" fill="#FFFFFF" opacity=".8" />
      </svg>
    </div>
  );
}

function StudentsTab({
  activeTest,
  activeTests,
  onSelectActiveTest,
  onOpenTests,
  users,
  totalUsers,
  hasMoreStudents,
  onLoadMore,
  showPhone,
  todayRegisteredCount,
  activeTestCompletedCount,
  loading,
  searchTerm,
  setSearchTerm,
  sortBy,
  sortOrder,
  onOpenSort,
  activeFiltersCount,
  onOpenFilter,
  activeTestMap,
  busyStudentIds,
  onActivateSingle,
  onDeactivateSingle,
  onReactivateSingle,
  onOpenActions,
  onOpenSchoolActivate,
  pendingActivationCount,
  onActivateAll,
  activatingAll,
  studentListScope,
  onChangeStudentScope,
  activeTestAssignedCount = 0,
  loadMoreAmount = 0,
}) {
  const tr = useAdminT();
  const language = useAdminLanguage();

  return (
    <div className="ma-tab">
      {activeTest ? (
        <section className="ma-active-banner">
          <TestsBannerIllustration />
          <div className="ma-active-body">
            <div className="ma-active-label">
              <span className="ma-live-dot" /> {tr("اختبار نشط الآن")}
            </div>
            <h1 className="ma-active-title">{activeTest.title}</h1>
            <div className="ma-active-description">
              {tr("تابع أداء الطلاب وإدارة الوصول إلى الاختبار.")}
            </div>
            <div className="ma-active-meta">
              <span>
                <FileText size={13} /> {activeTest.questions_count} {tr("سؤال")}
              </span>
              <span>
                <Award size={13} /> {activeTest.total_marks} {tr("درجة")}
              </span>
              <span>
                <Clock size={13} />{" "}
                {new Date(activeTest.created_at).toLocaleDateString(
                  language === "en" ? "en-US" : "ar-EG",
                )}
              </span>
            </div>
            <button className="ma-hero-cta" onClick={onOpenTests} type="button">
              {tr("عرض تفاصيل الاختبار")} <ChevronLeft size={16} />
            </button>
          </div>
        </section>
      ) : (
        <section className="ma-active-banner ma-active-banner-empty">
          <TestsBannerIllustration />
          <div className="ma-active-body">
            <div className="ma-active-label">
              <span className="ma-live-dot is-idle" /> {tr("مساحة الاختبارات")}
            </div>
            <h1 className="ma-active-title">{tr("لا يوجد اختبار مفتوح")}</h1>
            <div className="ma-active-description">
              {tr("يمكنك مراجعة الكشوف السابقة ومتابعة نتائج الطلاب.")}
            </div>
            <button className="ma-hero-cta" onClick={onOpenTests} type="button">
              {tr("استعراض الكشوف")} <ChevronLeft size={16} />
            </button>
          </div>
        </section>
      )}

      {activeTests.length > 1 && (
        <section
          className="ma-test-context-picker"
          aria-label={tr("اختيار الاختبار الذي ستتم إدارة تفعيلاته")}
        >
          <div className="ma-test-context-picker-heading">
            <strong>{tr("اختبار التفعيل")}</strong>
            <span>{tr("اختر الاختبار الذي تريد إدارة طلابه")}</span>
          </div>
          <div className="ma-test-context-options">
            {activeTests.map((test) => (
              <button
                key={test.id}
                type="button"
                className={`ma-test-context-option ${
                  String(activeTest?.id) === String(test.id)
                    ? "is-selected"
                    : ""
                }`}
                aria-pressed={String(activeTest?.id) === String(test.id)}
                onClick={() => onSelectActiveTest(test.id)}
              >
                <span className="ma-test-context-option-icon">
                  <FileText size={17} />
                </span>
                <span className="ma-test-context-option-copy">
                  <strong>{test.title || tr("اختبار بدون عنوان")}</strong>
                  <small>
                    {test.studentCount || 0} {tr("طالب ضمن الاختبار")}
                  </small>
                </span>
                {String(activeTest?.id) === String(test.id) && (
                  <CheckCircle2
                    size={18}
                    className="ma-test-context-selected-icon"
                  />
                )}
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="ma-stats-hero">
        <div className="ma-stats-hero-item">
          <UserPlus
            size={28}
            strokeWidth={2.5}
            className="ma-stats-hero-icon blue"
          />
          <div className="ma-stats-hero-body">
            <div className="ma-stats-hero-value">{todayRegisteredCount}</div>
            <div className="ma-stats-hero-label">{tr("مسجلين اليوم")}</div>
          </div>
        </div>
        <div className="ma-stats-hero-divider" />
        <div className="ma-stats-hero-item">
          <CheckCircle
            size={28}
            strokeWidth={2.5}
            className="ma-stats-hero-icon green"
          />
          <div className="ma-stats-hero-body">
            <div className="ma-stats-hero-value">
              {activeTestCompletedCount}
            </div>
            <div className="ma-stats-hero-label">{tr("أنهوا الاختبار")}</div>
          </div>
        </div>
      </div>

      <div className="ma-section-intro">
        <div>
          <div className="ma-section-kicker">{tr("إدارة المنصة")}</div>
          <h2 className="ma-section-title">{tr("إدارة الطلاب")}</h2>
          <p className="ma-section-subtitle">
            {tr("ابحث عن الطلاب وتابع حالة تفعيلهم بسهولة.")}
          </p>
        </div>
      </div>

      <div className="ma-search-wrapper">
        <Search size={18} className="ma-search-icon" />
        <input
          type="text"
          placeholder={tr("ابحث باسم الطالب")}
          className="ma-search-input"
          aria-label={tr("البحث عن طالب")}
          dir="auto"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        {searchTerm && (
          <button
            className="ma-search-clear"
            onClick={() => setSearchTerm("")}
            aria-label={tr("مسح البحث")}
            type="button"
          >
            <X size={16} strokeWidth={2.2} />
          </button>
        )}
      </div>

      <div className="ma-sort-filter-bar">
        <button className="ma-sf-btn" onClick={onOpenSort}>
          <ArrowUpDown size={16} />
          <span>{tr("ترتيب")}</span>
          <span className="ma-sf-value">
            {tr(SORT_OPTIONS.find((o) => o.key === sortBy)?.label || "")}
            {sortOrder === "asc" ? (
              <ArrowUp size={12} />
            ) : (
              <ArrowDown size={12} />
            )}
          </span>
        </button>
        <button
          className={`ma-sf-btn ${activeFiltersCount > 0 ? "active" : ""}`}
          onClick={onOpenFilter}
        >
          <Filter size={16} />
          <span>{tr("فلاتر")}</span>
          {activeFiltersCount > 0 && (
            <span className="ma-sf-badge">{activeFiltersCount}</span>
          )}
        </button>
      </div>

      <div className="ma-activation-context-label">
        <span className="ma-live-dot" />
        <span>
          {activeTest
            ? tr`${tr("إجراءات التفعيل للاختبار")}: ${activeTest.title}`
            : tr("لا يوجد اختبار محدد للتفعيل")}
        </span>
      </div>
      <div className="ma-actions-row">
        <button
          className="ma-action-btn is-activate-all"
          onClick={onActivateAll}
          disabled={
            activatingAll || !activeTest || pendingActivationCount === 0
          }
        >
          <UserCheck size={17} />
          <span>
            {activatingAll
              ? tr("جارٍ التفعيل...")
              : tr`${tr("تفعيل الكل")} (${pendingActivationCount})`}
          </span>
        </button>
        <button
          className="ma-action-btn"
          onClick={onOpenSchoolActivate}
          disabled={!activeTest || activatingAll}
        >
          <SchoolIcon size={17} />
          <span>{tr("تفعيل حسب المدرسة")}</span>
        </button>
      </div>

      <div className="ma-list-heading">
        <div className="ma-list-heading-copy">
          <div className="ma-list-heading-title">
            {tr(
              studentListScope === "assigned"
                ? "الطلاب المفعّل لهم الاختبار"
                : "قائمة الطلاب",
            )}
          </div>
          <div className="ma-list-heading-sub">
            {totalUsers > 0
              ? tr`${tr("يعرض")} ${users.length} ${tr("من")} ${totalUsers} ${tr(
                  "طالب",
                )}`
              : tr("لا توجد سجلات مطابقة")}
          </div>
        </div>
      </div>

      {loading ? (
        <>
          <StudentCardSkeleton />
          <StudentCardSkeleton />
          <StudentCardSkeleton />
        </>
      ) : users.length === 0 ? (
        <div className="ma-empty">
          <div className="ma-empty-icon">
            <Users size={28} />
          </div>
          <div className="ma-empty-title">{tr("لا يوجد طلاب")}</div>
          <div className="ma-empty-sub">
            {tr(
              searchTerm || activeFiltersCount > 0
                ? "جرب تغيير البحث أو الفلاتر"
                : "لم يتم تسجيل أي طالب بعد",
            )}
          </div>
        </div>
      ) : (
        <>
          {users.map((user) => (
            <StudentCard
              key={user.id}
              user={user}
              activation={
                activeTest
                  ? activeTestMap[String(activeTest.id)]?.[String(user.id)] ||
                    null
                  : null
              }
              busy={Boolean(
                activeTest &&
                  busyStudentIds?.[
                    `${String(activeTest.id)}:${String(user.id)}`
                  ],
              )}
              onActivate={() => onActivateSingle(user.id)}
              onDeactivate={() => onDeactivateSingle(user.id)}
              onReactivate={() => onReactivateSingle(user.id)}
              onOpenActions={() => onOpenActions(user)}
              disabled={!activeTest}
              showPhone={showPhone}
            />
          ))}
          {hasMoreStudents && (
            <button
              className="ma-load-more"
              onClick={onLoadMore}
              type="button"
              aria-label={tr`${tr("عرض")} ${loadMoreAmount} ${tr(
                "طالب إضافي",
              )}`}
            >
              <span className="ma-load-more-icon">
                <ChevronDown size={17} strokeWidth={2.4} />
              </span>
              <span className="ma-load-more-copy">
                <strong>{tr("عرض المزيد من الطلاب")}</strong>
                <small>
                  {loadMoreAmount > 0
                    ? tr`${tr("إضافة")} ${loadMoreAmount} ${tr(
                        "طالب إلى القائمة",
                      )}`
                    : tr("تحميل بقية القائمة")}
                </small>
              </span>
            </button>
          )}
        </>
      )}
    </div>
  );
}

function StudentCard({
  user,
  activation,
  busy = false,
  onActivate,
  onDeactivate,
  onReactivate,
  onOpenActions,
  disabled,
  showPhone = false,
}) {
  return (
    <StudentIdentityCard
      user={user}
      activation={activation}
      busy={busy}
      activeTestAvailable={!disabled}
      onOpen={onOpenActions}
      onActivate={onActivate}
      onDeactivate={onDeactivate}
      onReactivate={onReactivate}
      showPhone={showPhone}
      listMode
    />
  );
}

function StudentIdentityCard({
  user,
  activation,
  busy = false,
  activeTestAvailable,
  onOpen,
  onActivate,
  onDeactivate,
  onReactivate,
  showPhone = false,
  listMode = false,
  result = null,
  interactive = true,
}) {
  const tr = useAdminT();
  const language = useAdminLanguage();
  const nameViewportRef = useRef(null);
  const nameTrackRef = useRef(null);
  const [nameOverflow, setNameOverflow] = useState(0);

  const studentName = user?.name || tr("غير محدد");

  useEffect(() => {
    if (!listMode) {
      setNameOverflow(0);
      return undefined;
    }

    const viewport = nameViewportRef.current;
    const track = nameTrackRef.current;
    if (!viewport || !track) return undefined;

    const measureOverflow = () => {
      const nextOverflow = Math.max(
        0,
        Math.ceil(track.scrollWidth - viewport.clientWidth),
      );
      setNameOverflow((current) =>
        current === nextOverflow ? current : nextOverflow,
      );
    };

    measureOverflow();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(measureOverflow);
      observer.observe(viewport);
      observer.observe(track);
      return () => observer.disconnect();
    }

    window.addEventListener("resize", measureOverflow);
    return () => window.removeEventListener("resize", measureOverflow);
  }, [studentName, listMode, language]);

  // In grade results, show when the student actually entered the exam.
  // In the regular student list, keep showing the account registration time.
  const displayedTimestamp = result ? user?.started_at : user?.created_at;
  const displayedDate = displayedTimestamp ? new Date(displayedTimestamp) : null;
  const hasValidDisplayedDate =
    displayedDate && !Number.isNaN(displayedDate.getTime());
  const activityDate = hasValidDisplayedDate
    ? displayedDate.toLocaleDateString(language === "en" ? "en-US" : "ar-EG", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";
  const activityTime = hasValidDisplayedDate
    ? displayedDate.toLocaleTimeString(language === "en" ? "en-US" : "ar-EG", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

  const status = activation?.status || null;
  const statusLabel = tr(
    status === "active"
      ? activation?.startedAt
        ? "قيد الحل"
        : "مفعّل ولم يبدأ"
      : status === "completed"
      ? "أكمل الاختبار"
      : activeTestAvailable
      ? "بانتظار التفعيل"
      : "غير مفعّل",
  );
  const statusClass =
    status === "active"
      ? activation?.startedAt
        ? "is-active"
        : "is-pending"
      : status === "completed"
      ? "is-completed"
      : activeTestAvailable
      ? "is-pending"
      : "is-neutral";

  const subtitleParts = [tr(user?.branch || ""), tr(user?.school || "")];
  if (showPhone && user?.phone) subtitleParts.push(user.phone);
  const subtitle =
    subtitleParts.filter(Boolean).join(" · ") || tr("طالب مسجل في المنصة");

  const primaryAction =
    status === "active"
      ? {
          label: "إلغاء التفعيل",
          icon: X,
          onClick: onDeactivate,
          className: "is-danger",
        }
      : status === "completed"
      ? {
          label: "إعادة التفعيل",
          icon: RefreshCw,
          onClick: onReactivate,
          className: "is-secondary",
        }
      : activeTestAvailable
      ? {
          label: "تفعيل",
          icon: Play,
          onClick: onActivate,
          className: "is-primary",
        }
      : null;
  const ActionIcon = primaryAction?.icon;
  const statusBadge = result ? (
    <span
      className={`ma-latest-status ma-grade-result-badge ${
        result.isGraded === false
          ? "is-result-neutral"
          : result.isPass
          ? "is-result-pass"
          : "is-result-fail"
      }`}
    >
      {result.isPass || result.isGraded === false ? (
        <CheckCircle2 size={13} />
      ) : (
        <AlertTriangle size={13} />
      )}
      {result.gradeLabel}
    </span>
  ) : (
    <span className={`ma-latest-status ${statusClass}`}>
      {status === "active" || status === "completed" ? (
        <CheckCircle2 size={13} />
      ) : (
        <Clock size={13} />
      )}
      {statusLabel}
    </span>
  );

  const IdentityElement = interactive ? "button" : "div";
  const identityElementProps = interactive
    ? {
        type: "button",
        onClick: onOpen,
        "aria-label": tr`${tr("عرض خيارات الطالب")} ${
          user?.name || tr("غير محدد")
        }`,
      }
    : {};

  return (
    <article
      className={`ma-latest-student-card ${
        listMode || result ? "ma-student-list-card" : ""
      } ${result ? "ma-result-student-card ma-grade-result-student-card" : ""}`}
    >
      <div className="ma-latest-student-top">
        <IdentityElement
          className="ma-student-identity-button"
          {...identityElementProps}
        >
          <span className="ma-latest-avatar">
            {(user?.name || "؟").trim().charAt(0)}
          </span>
          <span className="ma-latest-student-copy">
            {listMode ? (
              <span className="ma-student-name-row">
                <span
                  ref={nameViewportRef}
                  className={`ma-latest-student-name ma-student-name-marquee ${
                    nameOverflow > 0 ? "is-overflowing" : ""
                  }`}
                  dir="auto"
                  style={
                    nameOverflow > 0
                      ? {
                          "--ma-name-overflow": `${nameOverflow}px`,
                          "--ma-name-duration": `${Math.max(
                            6,
                            Math.min(14, 6 + nameOverflow / 18),
                          )}s`,
                        }
                      : undefined
                  }
                >
                  <span
                    ref={nameTrackRef}
                    className="ma-student-name-marquee-track"
                  >
                    {studentName}
                  </span>
                </span>
                {statusBadge}
              </span>
            ) : (
              <span className="ma-latest-student-name">{studentName}</span>
            )}
            <span className="ma-latest-student-subtitle">{subtitle}</span>
          </span>
        </IdentityElement>
        {!listMode && statusBadge}
      </div>
      <div className="ma-latest-divider" />
      {listMode && result ? (
        <>
          <div className="ma-grade-result-meta">
            <div className="ma-grade-result-meta-item">
              <span className="ma-grade-result-meta-icon">
                <CalendarDays size={16} />
              </span>
              <span className="ma-grade-result-meta-copy">
                <small>{tr("تاريخ الدخول")}</small>
                <strong>{activityDate}</strong>
              </span>
            </div>
            <div className="ma-grade-result-meta-item">
              <span className="ma-grade-result-meta-icon">
                <Clock size={16} />
              </span>
              <span className="ma-grade-result-meta-copy">
                <small>{tr("وقت الدخول")}</small>
                <strong>{activityTime}</strong>
              </span>
            </div>
          </div>
          <div className="ma-grade-result-score-row">
            <span className="ma-grade-result-score">
              <Award size={15} />
              <span>
                {tr("الدرجة:")} <strong>{result.score}</strong> / {result.totalMarks}
              </span>
            </span>
            <span className="ma-grade-result-percent">
              {result.percentage}%
            </span>
          </div>
          <div
            className="ma-result-student-progress ma-grade-result-progress"
            aria-label={tr`${tr("نسبة الطالب")} ${result.percentage}%`}
          >
            <span
              className={
                result.isGraded === false
                  ? "neutral"
                  : result.isPass
                  ? "pass"
                  : "fail"
              }
              style={{
                width: `${Math.min(100, Math.max(0, result.percentage))}%`,
              }}
            />
          </div>
        </>
      ) : listMode ? (
        <div className="ma-latest-student-footer">
          <span className="ma-latest-date">
            <CalendarDays size={14} /> {activityDate}
          </span>
          <span className="ma-latest-time">
            <Clock size={14} /> {activityTime}
          </span>
          <div className="ma-student-card-footer-actions">
            {primaryAction && (
              <button
                className={`ma-student-inline-action ${primaryAction.className}`}
                onClick={primaryAction.onClick}
                disabled={
                  busy || disabledForAction(primaryAction, activeTestAvailable)
                }
                type="button"
              >
                {busy ? (
                  <RefreshCw size={13} className="ma-spin" />
                ) : (
                  ActionIcon && <ActionIcon size={14} strokeWidth={2.3} />
                )}
                <span>
                  {busy ? tr("جارٍ التنفيذ...") : tr(primaryAction.label)}
                </span>
              </button>
            )}
            <button
              className="ma-student-menu-button"
              onClick={onOpen}
              type="button"
              aria-label={tr`${tr("المزيد من خيارات")} ${
                user?.name || tr("الطالب")
              }`}
            >
              <ChevronLeft size={19} strokeWidth={2.1} />
            </button>
          </div>
        </div>
      ) : (
        <div className="ma-latest-student-footer">
          <span className="ma-latest-date">
            <CalendarDays size={14} /> {activityDate}
          </span>
          <span className="ma-latest-time">
            <Clock size={14} /> {activityTime}
          </span>
          <button
            className="ma-latest-chevron"
            onClick={onOpen}
            type="button"
            aria-label={tr`${tr("عرض الطالب")} ${user?.name || tr("غير محدد")}`}
          >
            <ChevronLeft size={18} />
          </button>
        </div>
      )}
    </article>
  );
}

function disabledForAction(action, activeTestAvailable) {
  return !activeTestAvailable || typeof action?.onClick !== "function";
}

function StudentCardSkeleton() {
  return (
    <div
      className="ma-latest-student-card ma-latest-skeleton"
      aria-hidden="true"
    >
      <div className="ma-latest-skeleton-avatar" />
      <div className="ma-latest-skeleton-copy">
        <span />
        <span />
      </div>
    </div>
  );
}

// ============================================================
// ============================================================
// TestsTab — Redesigned Grade Sheets Tab
// ============================================================
// ============================================================
// TestsTab — Elite Grade Sheets (mirrors students/home card language)
// ============================================================
function GradeCardArtwork({ kind = "test", className = "" }) {
  const isStudent = kind === "students";
  const isAverage = kind === "average";
  const isHighest = kind === "highest";
  const isPass = kind === "pass";
  const isActive = kind === "active";
  const uid = React.useId().replace(/:/g, "");
  const cardGradient = `maGradeCard${uid}`;
  const blueGradient = `maGradeBlue${uid}`;
  const mintGradient = `maGradeMint${uid}`;

  return (
    <svg
      className={`ma-grade-card-art ${className}`.trim()}
      viewBox="0 0 230 205"
      role="presentation"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={cardGradient} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#E8F5FB" />
        </linearGradient>
        <linearGradient id={blueGradient} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#75B8DD" />
          <stop offset="1" stopColor="#2F729D" />
        </linearGradient>
        <linearGradient id={mintGradient} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#B8E5D0" />
          <stop offset="1" stopColor="#63B38E" />
        </linearGradient>
      </defs>

      {/* The same soft orbit, grounded shadow and floating depth used by both Elite banners. */}
      <circle cx="119" cy="104" r="82" fill="#FFFFFF" opacity=".20" />
      <circle
        cx="119"
        cy="104"
        r="66"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity=".43"
        strokeWidth="1.5"
      />
      <ellipse cx="118" cy="184" rx="72" ry="9" fill="#245D80" opacity=".13" />

      <g
        filter="drop-shadow(0px 8px 7px rgba(36,93,128,.19))"
        transform="rotate(-5 119 104)"
      >
        <rect
          x="69"
          y="27"
          width="106"
          height="151"
          rx="21"
          fill={`url(#${cardGradient})`}
          stroke="#FFFFFF"
          strokeWidth="2"
        />

        {isStudent ? (
          <>
            <circle cx="122" cy="78" r="31" fill="#D9EDF7" />
            <circle cx="122" cy="73" r="17" fill="#E8BFA3" />
            <path
              d="M105 71 C105 54 116 49 126 51 C139 53 142 64 139 74 C134 66 126 65 120 64 C115 69 111 72 105 71Z"
              fill="#39556A"
            />
            <path
              d="M89 127 C91 106 104 96 122 96 C140 96 153 107 155 127 L155 138 L89 138Z"
              fill={`url(#${blueGradient})`}
            />
            <path
              d="M111 97 L122 109 L133 97"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity=".8"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="91" y="147" width="62" height="5" rx="2.5" fill="#B7D5E6" />
            <rect x="103" y="157" width="38" height="4" rx="2" fill="#D1E5F0" />
          </>
        ) : isAverage ? (
          <>
            <rect x="84" y="42" width="76" height="22" rx="7" fill={`url(#${blueGradient})`} />
            <rect x="94" y="50" width="36" height="5" rx="2.5" fill="#FFFFFF" opacity=".95" />
            <rect x="136" y="49" width="14" height="7" rx="2" fill="#FFFFFF" opacity=".55" />
            <rect x="91" y="91" width="10" height="48" rx="5" fill="#D9EAF2" />
            <rect x="108" y="107" width="10" height="32" rx="5" fill="#9AC9DD" />
            <rect x="125" y="80" width="10" height="59" rx="5" fill={`url(#${blueGradient})`} />
            <rect x="142" y="68" width="10" height="71" rx="5" fill={`url(#${mintGradient})`} />
            <rect x="88" y="150" width="68" height="6" rx="3" fill="#D1E5F0" />
          </>
        ) : isHighest ? (
          <>
            <rect x="84" y="42" width="76" height="22" rx="7" fill={`url(#${blueGradient})`} />
            <rect x="94" y="50" width="36" height="5" rx="2.5" fill="#FFFFFF" opacity=".95" />
            <circle cx="122" cy="105" r="34" fill="#F9EBC9" />
            <path
              d="M122 79 L130 96 L149 99 L135 112 L138 131 L122 122 L106 131 L109 112 L95 99 L114 96Z"
              fill="#D6A64C"
            />
            <path d="M108 137 L105 156 L122 148 L139 156 L136 137" fill={`url(#${blueGradient})`} />
          </>
        ) : isPass ? (
          <>
            <rect x="84" y="42" width="76" height="22" rx="7" fill={`url(#${blueGradient})`} />
            <rect x="94" y="50" width="36" height="5" rx="2.5" fill="#FFFFFF" opacity=".95" />
            <circle cx="122" cy="105" r="35" fill="#D8EFE3" />
            <path
              d="M103 105 L116 118 L143 91"
              fill="none"
              stroke="#3D9271"
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="96" y="151" width="52" height="5" rx="2.5" fill="#CDE7D9" />
          </>
        ) : (
          <>
            <rect x="84" y="42" width="76" height="22" rx="7" fill={`url(#${blueGradient})`} />
            <rect x="94" y="50" width="36" height="5" rx="2.5" fill="#FFFFFF" opacity=".95" />
            {[81, 105, 129].map((y, index) => (
              <g key={y}>
                <circle cx="91" cy={y} r="7" fill={index === 2 ? "#F8E9D8" : "#D9EDF7"} />
                <path
                  d={`M88 ${y} L90 ${y + 2} L94 ${y - 3}`}
                  fill="none"
                  stroke={index === 2 ? "#B37A45" : "#397EAD"}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <rect x="104" y={y - 4} width="48" height="5" rx="2.5" fill="#8EBBD4" />
                <rect x="104" y={y + 4} width={index === 1 ? 34 : 38} height="3.5" rx="1.75" fill="#D1E5F0" />
              </g>
            ))}
            <rect x="84" y="151" width="76" height="13" rx="6.5" fill="#E2F0F7" />
            <rect x="89" y="155" width="52" height="5" rx="2.5" fill="#B7D5E6" />
            <rect x="144" y="155" width="10" height="5" rx="2.5" fill={`url(#${mintGradient})`} />
          </>
        )}
      </g>

      {/* Floating mini-illustrations keep the same friendly layered composition. */}
      <g filter="drop-shadow(0px 4px 4px rgba(36,93,128,.16))" transform="rotate(-8 56 128)">
        <circle cx="56" cy="126" r="22" fill="#FFFFFF" />
        <circle cx="56" cy="126" r="14" fill="#EAF4FB" />
        {isStudent ? (
          <>
            <circle cx="56" cy="121" r="5.5" fill="#E8BFA3" />
            <path d="M45 137 C46 130 50 128 56 128 C62 128 66 131 67 137Z" fill="#6BA9C9" />
          </>
        ) : (
          <path
            d="M49 126 L54 131 L64 119"
            fill="none"
            stroke="#4A9B7B"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </g>

      <g filter="drop-shadow(0px 4px 4px rgba(36,93,128,.16))" transform="rotate(8 184 143)">
        <circle cx="184" cy="139" r="25" fill="#FFFFFF" />
        <circle cx="184" cy="139" r="17" fill={isHighest ? "#F9EBC9" : "#DCEEF7"} />
        {isHighest ? (
          <path
            d="M184 126 L188 134 L197 135 L190.5 141.5 L192 151 L184 146.5 L176 151 L177.5 141.5 L171 135 L180 134Z"
            fill="#C7963D"
          />
        ) : isActive ? (
          <>
            <path d="M184 128 V139 L192 144" fill="none" stroke="#397EAD" strokeWidth="3" strokeLinecap="round" />
            <circle cx="184" cy="139" r="2.5" fill="#397EAD" />
          </>
        ) : (
          <path
            d="M176 139 L181 144 L192 132"
            fill="none"
            stroke="#438F70"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </g>

      <g filter="drop-shadow(0px 4px 4px rgba(36,93,128,.16))">
        <circle cx="177" cy="49" r="17" fill="#FFFFFF" />
        <circle cx="177" cy="49" r="12.5" fill={isHighest ? "#F7E9C7" : `url(#${mintGradient})`} />
        {isHighest ? (
          <path
            d="M177 41 L179 45 L183.5 45.7 L180.2 48.9 L181 53.5 L177 51.3 L173 53.5 L173.8 48.9 L170.5 45.7 L175 45Z"
            fill="#C7963D"
          />
        ) : (
          <path
            d="M171 49 L175 53 L183 44"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </g>

      <path d="M42 58 L45 64 L51 67 L45 70 L42 76 L39 70 L33 67 L39 64Z" fill="#FFFFFF" opacity=".82" />
      <circle cx="190" cy="91" r="3" fill="#FFFFFF" opacity=".78" />
      <circle cx="68" cy="164" r="3" fill="#FFFFFF" opacity=".8" />
    </svg>
  );
}

// ============================================================
// TestsTab — Grade Sheets and Results
// The result card now reuses StudentIdentityCard, including its avatar,
// name marquee, same-line status badge, school/track details and registration metadata.
// ============================================================
function TestsTab({
  tests,
  resultsLoading,
  selectedTest,
  testResults,
  filteredResultStudents,
  studentFilter,
  setStudentFilter,
  branchView,
  setBranchView,
  onSelectTest,
  onBack,
  onDeleteTest,
  deletingTest,
  onExport,
  onHaptic,
  showPhone = false,
}) {
  const tr = useAdminT();

  // ---- Results View ----
  if (selectedTest) {
    const testInfo = tests.find((t) => String(t.id) === String(selectedTest));
    const totalMarks = Number(
      testInfo?.total_marks ?? testResults?.totalMarks ?? 0,
    );
    const testTitle =
      testInfo?.title || testResults?.testTitle || tr("اختبار بدون عنوان");
    const students = filteredResultStudents || [];

    const scores = students.map((s) => Number(s.score) || 0);
    const avgScore = scores.length
      ? scores.reduce((a, b) => a + b, 0) / scores.length
      : 0;
    const highestScore = scores.length ? Math.max(...scores) : 0;
    const passCount = students.filter(
      (s) => totalMarks > 0 && Number(s.score) / totalMarks >= 0.5,
    ).length;
    const passRate = students.length
      ? Math.round((passCount / students.length) * 100)
      : 0;
    const avgPercent =
      totalMarks > 0 ? Math.round((avgScore / totalMarks) * 100) : 0;

    return (
      <div className="ma-tab ma-tests-tab ma-grade-results-view">
        <div className="ma-grade-result-header">
          <div className="ma-grade-result-header-main">
            <button
              type="button"
              className="ma-grade-back-btn"
              onClick={onBack}
              aria-label={tr("رجوع")}
            >
              <ChevronRight size={19} />
            </button>
            <div className="ma-grade-sheet-art">
              <GradeCardArtwork kind="test" />
            </div>
            <div className="ma-active-test-title-copy">
              <strong title={testTitle}>{testTitle}</strong>
              <span>
                <ClipboardList size={13} />
                {tr("نتائج الاختبارات")}
              </span>
              <small>
                {students.length} {tr("طالب")} <i /> {totalMarks} {tr("درجة")}
              </small>
            </div>
          </div>
          <button
            type="button"
            className="ma-grade-delete-btn"
            onClick={() => onDeleteTest?.(selectedTest)}
            disabled={deletingTest === selectedTest}
            aria-label={tr("حذف الكشف")}
          >
            {deletingTest === selectedTest ? (
              <RefreshCw size={16} className="ma-spin" />
            ) : (
              <Trash2 size={16} />
            )}
          </button>
        </div>

        <div className="ma-stats-hero ma-grade-result-stats">
          <div className="ma-stats-hero-item ma-grade-stat-item">
            <div className="ma-grade-stat-art">
              <GradeCardArtwork kind="students" />
            </div>
            <div className="ma-grade-stat-copy">
              <div className="ma-stats-hero-value">{students.length}</div>
              <div className="ma-stats-hero-label">{tr("طالب")}</div>
            </div>
          </div>
          <div className="ma-stats-hero-item ma-grade-stat-item">
            <div className="ma-grade-stat-art">
              <GradeCardArtwork kind="average" />
            </div>
            <div className="ma-grade-stat-copy">
              <div className="ma-stats-hero-value">{avgPercent}%</div>
              <div className="ma-stats-hero-label">{tr("المتوسط")}</div>
            </div>
          </div>
          <div className="ma-stats-hero-item ma-grade-stat-item">
            <div className="ma-grade-stat-art">
              <GradeCardArtwork kind="highest" />
            </div>
            <div className="ma-grade-stat-copy">
              <div className="ma-stats-hero-value">{highestScore}</div>
              <div className="ma-stats-hero-label">
                {tr("الأعلى")} / {totalMarks}
              </div>
            </div>
          </div>
          <div className="ma-stats-hero-item ma-grade-stat-item">
            <div className="ma-grade-stat-art">
              <GradeCardArtwork kind="pass" />
            </div>
            <div className="ma-grade-stat-copy">
              <div className="ma-stats-hero-value">{passRate}%</div>
              <div className="ma-stats-hero-label">{tr("نسبة النجاح")}</div>
            </div>
          </div>
        </div>

        <div className="ma-search-wrapper ma-grade-search-wrapper">
          <Search size={17} className="ma-search-icon" />
          <input
            type="text"
            className="ma-search-input"
            value={studentFilter}
            onChange={(e) => setStudentFilter(e.target.value)}
            placeholder={tr("ابحث عن طالب في الكشف")}
            aria-label={tr("البحث في كشف الدرجات")}
            dir="auto"
          />
          {studentFilter && (
            <button
              type="button"
              className="ma-search-clear"
              onClick={() => setStudentFilter("")}
              aria-label={tr("مسح البحث")}
            >
              <X size={15} />
            </button>
          )}
        </div>

        <div className="ma-sort-filter-bar ma-grade-branch-filter" role="tablist">
          {[
            { key: null, label: tr("الكل") },
            { key: "scientific", label: tr("العلمي") },
            { key: "literary", label: tr("الأدبي") },
          ].map((opt) => (
            <button
              key={opt.key ?? "all"}
              type="button"
              role="tab"
              aria-selected={branchView === opt.key}
              className={`ma-sf-btn ${branchView === opt.key ? "active" : ""}`}
              onClick={() => {
                onHaptic?.("light");
                setBranchView(opt.key);
              }}
            >
              <span>{opt.label}</span>
            </button>
          ))}
        </div>

        {students.length > 0 && (
          <button
            type="button"
            className="ma-action-btn ma-grade-export-btn"
            onClick={onExport}
          >
            <Download size={17} />
            <span>{tr("تصدير Excel")}</span>
          </button>
        )}

        <div className="ma-grade-results-list-heading">
          <div>
            <strong>{tr("قائمة الطلاب")}</strong>
            <span>
              {students.length} {tr("طالب")}
            </span>
          </div>
        </div>

        {resultsLoading ? (
          <div className="ma-dashboard-empty">
            <div className="ma-dashboard-empty-icon">
              <RefreshCw size={20} className="ma-spin" />
            </div>
            <div>
              <strong>{tr("جارٍ تحميل النتائج")}</strong>
              <span>{tr("يتم تجهيز كشف الدرجات الآن")}</span>
            </div>
          </div>
        ) : students.length === 0 ? (
          <div className="ma-dashboard-empty">
            <div className="ma-dashboard-empty-icon">
              <ClipboardList size={20} />
            </div>
            <div>
              <strong>{tr("لا توجد نتائج")}</strong>
              <span>{tr("لا يوجد طلاب يطابقون الفلاتر")}</span>
            </div>
          </div>
        ) : (
          <div className="ma-grade-results-list">
            {students.map((student) => {
              const score = Number(student.score) || 0;
              const percentage =
                totalMarks > 0
                  ? Math.max(0, Math.min(100, Math.round((score / totalMarks) * 100)))
                  : 0;
              const isGraded = totalMarks > 0;
              const isPass = isGraded && percentage >= 50;
              const gradeLabel =
                totalMarks <= 0
                  ? tr("تم التسليم")
                  : percentage >= 90
                  ? tr("ممتاز")
                  : percentage >= 80
                  ? tr("جيد جداً")
                  : percentage >= 70
                  ? tr("جيد")
                  : percentage >= 50
                  ? tr("مقبول")
                  : tr("راسب");
              const studentUser = {
                id: student.studentId,
                name: student.studentName,
                branch: student.branch,
                school: student.school,
                phone: student.phone,
                started_at: student.started_at,
              };

              return (
                <StudentIdentityCard
                  key={student.studentId}
                  user={studentUser}
                  activation={{ status: "completed" }}
                  activeTestAvailable={false}
                  showPhone={showPhone}
                  listMode
                  interactive={false}
                  result={{
                    score,
                    totalMarks,
                    percentage,
                    isPass,
                    isGraded,
                    gradeLabel,
                  }}
                />
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ---- Tests List View ----
  const openCount = tests.filter((t) => t.is_open).length;
  const totalCompleted = tests.reduce(
    (sum, t) => sum + (Number(t.completedCount) || 0),
    0,
  );

  return (
    <div className="ma-tab ma-tests-tab ma-grade-sheets-view">
      <div className="ma-page-intro ma-grade-page-intro">
        <div className="ma-grade-intro-art">
          <GradeCardArtwork kind="test" />
        </div>
        <div>
          <div className="ma-section-kicker">{tr("الكشوف والدرجات")}</div>
          <div className="ma-section-title">{tr("نتائج الاختبارات")}</div>
          <div className="ma-section-subtitle">
            {tr("راجع النتائج وتابع أداء الطلاب في كل اختبار.")}
          </div>
        </div>
      </div>

      {tests.length > 0 && (
        <div className="ma-stats-hero ma-grade-overview-grid">
          <div className="ma-stats-hero-item ma-grade-stat-item">
            <div className="ma-grade-stat-art">
              <GradeCardArtwork kind="test" />
            </div>
            <div className="ma-grade-stat-copy">
              <div className="ma-stats-hero-value">{tests.length}</div>
              <div className="ma-stats-hero-label">{tr("إجمالي الكشوف")}</div>
            </div>
          </div>
          <div className="ma-stats-hero-item ma-grade-stat-item">
            <div className="ma-grade-stat-art">
              <GradeCardArtwork kind="active" />
            </div>
            <div className="ma-grade-stat-copy">
              <div className="ma-stats-hero-value">{openCount}</div>
              <div className="ma-stats-hero-label">{tr("مفتوح حالياً")}</div>
            </div>
          </div>
          <div className="ma-stats-hero-item ma-grade-stat-item">
            <div className="ma-grade-stat-art">
              <GradeCardArtwork kind="pass" />
            </div>
            <div className="ma-grade-stat-copy">
              <div className="ma-stats-hero-value">{totalCompleted}</div>
              <div className="ma-stats-hero-label">{tr("تم التسليم")}</div>
            </div>
          </div>
        </div>
      )}

      {resultsLoading ? (
        <div className="ma-dashboard-empty">
          <div className="ma-dashboard-empty-icon">
            <RefreshCw size={20} className="ma-spin" />
          </div>
          <div>
            <strong>{tr("جارٍ تحميل الكشوف")}</strong>
            <span>{tr("يتم تحديث البيانات")}</span>
          </div>
        </div>
      ) : tests.length === 0 ? (
        <div className="ma-dashboard-empty">
          <div className="ma-dashboard-empty-icon">
            <ClipboardList size={20} />
          </div>
          <div>
            <strong>{tr("لا توجد كشوف")}</strong>
            <span>{tr("لم يقم المعلم بإنشاء أي اختبار بعد")}</span>
          </div>
        </div>
      ) : (
        <div className="ma-active-tests-list ma-grade-sheet-list">
          {tests.map((test) => {
            const activated = Number(test.studentCount) || 0;
            const completed = Number(test.completedCount) || 0;
            const inProgress = Number(test.activeCount) || 0;
            const pending = Number(test.pendingCount) || 0;
            const progress =
              activated > 0 ? Math.round((completed / activated) * 100) : 0;

            return (
              <div
                key={test.id}
                className="ma-active-test-card ma-grade-sheet-card"
                onClick={() => onSelectTest(test.id)}
              >
                <div className="ma-active-test-card-top">
                  <div className="ma-active-test-title-wrap">
                    <div className="ma-grade-sheet-art">
                      <GradeCardArtwork kind="test" />
                    </div>
                    <div className="ma-active-test-title-copy">
                      <strong>{test.title || tr("اختبار بدون عنوان")}</strong>
                      <span>
                        {test.questions_count || 0} {tr("سؤال")}
                        <i />
                        {test.total_marks || 0} {tr("درجة")}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`ma-active-test-live ${
                      test.is_open ? "" : "is-closed"
                    }`}
                    style={
                      !test.is_open
                        ? {
                            color: "#89959B",
                            background: "#F1F4F6",
                            borderColor: "#E4EAED",
                          }
                        : undefined
                    }
                  >
                    <span className="ma-live-dot" />
                    {test.is_open ? tr("مفتوح") : tr("مغلق")}
                  </span>
                </div>

                <div className="ma-active-test-overview">
                  <span>
                    <Users size={14} />
                    {completed}/{activated} {tr("طالب")}
                  </span>
                  <span>
                    <CheckCircle2 size={14} />
                    {tr("تم التسليم")}: {progress}%
                  </span>
                </div>

                <div className="ma-active-test-progress">
                  <span style={{ width: `${progress}%` }} />
                </div>

                <div className="ma-active-test-stats">
                  <div className="is-completed">
                    <span className="ma-active-test-stat-label">
                      <CheckCircle2 size={13} />
                      {tr("تم التسليم")}
                    </span>
                    <strong>{completed}</strong>
                  </div>
                  <div className="is-progress">
                    <span className="ma-active-test-stat-label">
                      <Play size={13} />
                      {tr("قيد الحل")}
                    </span>
                    <strong>{inProgress}</strong>
                  </div>
                  <div className="is-pending">
                    <span className="ma-active-test-stat-label">
                      <Clock size={13} />
                      {tr("لم يبدأ بعد")}
                    </span>
                    <strong>{pending}</strong>
                  </div>
                </div>

                <button
                  type="button"
                  className="ma-active-test-manage"
                  onClick={(event) => {
                    event.stopPropagation();
                    onDeleteTest?.(test.id);
                  }}
                  disabled={deletingTest === test.id}
                  aria-label={tr("حذف الكشف")}
                  title={tr("حذف الكشف")}
                >
                  <span>
                    {deletingTest === test.id
                      ? tr("جاري الحذف...")
                      : tr("حذف الكشف")}
                  </span>
                  {deletingTest === test.id ? (
                    <RefreshCw size={15} className="ma-spin" />
                  ) : (
                    <Trash2 size={15} />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ResultCard({ student, totalMarks }) {
  const tr = useAdminT();
  const language = useAdminLanguage();

  const percentage =
    totalMarks > 0
      ? Math.max(
          0,
          Math.min(100, Math.round((student.score / totalMarks) * 100)),
        )
      : 0;
  const isPass = percentage >= 50;
  const gradeLabel = tr(
    percentage >= 90
      ? "ممتاز"
      : percentage >= 80
      ? "جيد جداً"
      : percentage >= 65
      ? "جيد"
      : isPass
      ? "مقبول"
      : "راسب",
  );

  return (
    <article
      className="ma-latest-student-card ma-student-list-card ma-result-student-card"
      dir={language === "en" ? "ltr" : "rtl"}
    >
      <div className="ma-latest-student-top">
        <div
          className="ma-student-identity-button ma-result-student-identity"
          aria-label={tr`${tr("نتيجة الطالب")} ${
            student.studentName || tr("غير معروف")
          }`}
        >
          <span className="ma-latest-avatar">
            {(student.studentName || "؟").trim().charAt(0)}
          </span>
          <span className="ma-latest-student-copy">
            <span className="ma-latest-student-name">
              {student.studentName || tr("طالب غير معروف")}
            </span>
            <span className="ma-latest-student-subtitle">
              {[tr(student.branch || ""), tr(student.school || "")]
                .filter(Boolean)
                .join(" · ") || tr("طالب مسجل في المنصة")}
            </span>
          </span>
        </div>
        <span
          className={`ma-latest-status ${isPass ? "is-active" : "is-pending"}`}
        >
          {tr(gradeLabel)}
        </span>
      </div>
      <div className="ma-latest-divider" />
      <div className="ma-latest-student-footer ma-result-student-footer">
        <span className="ma-latest-date">
          <Award size={14} /> {tr("الدرجة:")} <strong>{student.score}</strong> /{" "}
          {totalMarks}
        </span>
        <span className={`ma-result-percentage ${isPass ? "pass" : "fail"}`}>
          {percentage}%
        </span>
      </div>
      <div
        className="ma-result-student-progress"
        aria-label={tr`${tr("نسبة الطالب")} ${percentage}%`}
      >
        <span
          style={{ width: `${percentage}%` }}
          className={isPass ? "pass" : "fail"}
        />
      </div>
    </article>
  );
}

// ============================================================
function StatsTab({ stats, tests, users, onBack }) {
  const tr = useAdminT();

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
      <button className="ma-stats-return" onClick={onBack} type="button">
        <ChevronRight size={16} /> {tr("العودة للرئيسية")}
      </button>
      <div className="ma-section-intro ma-page-intro">
        <div>
          <div className="ma-section-kicker">{tr("مؤشرات المنصة")}</div>
          <h2 className="ma-section-title">{tr("الإحصائيات")}</h2>
          <p className="ma-section-subtitle">
            {tr("نظرة سريعة على الطلاب والاختبارات المسجلة.")}
          </p>
        </div>
        <div className="ma-page-intro-icon">
          <BarChart3 size={22} />
        </div>
      </div>
      <div className="ma-stats-card">
        <div className="ma-stats-card-title">{tr("نظرة عامة")}</div>
        <div className="ma-stats-big">
          <div className="ma-stats-big-item">
            <Users size={24} />
            <div className="ma-stats-big-value">{stats.totalStudents}</div>
            <div className="ma-stats-big-label">{tr("إجمالي الطلاب")}</div>
          </div>
          <div className="ma-stats-big-item">
            <CheckCircle size={24} />
            <div className="ma-stats-big-value">{stats.activeStudents}</div>
            <div className="ma-stats-big-label">{tr("نشط حالياً")}</div>
          </div>
        </div>
      </div>

      <div className="ma-stats-card">
        <div className="ma-stats-card-title">{tr("توزيع الفروع")}</div>
        <div className="ma-bar-chart">
          <BarChart
            label={tr("العلمي")}
            value={branchStats.sci}
            total={users.length}
            color="blue"
          />
          <BarChart
            label={tr("الأدبي")}
            value={branchStats.lit}
            total={users.length}
            color="green"
          />
          {branchStats.other > 0 && (
            <BarChart
              label={tr("غير محدد")}
              value={branchStats.other}
              total={users.length}
              color="gray"
            />
          )}
        </div>
      </div>

      <div className="ma-stats-card">
        <div className="ma-stats-card-title">{tr("الطلاب حسب المدرسة")}</div>
        <div className="ma-bar-chart">
          {schoolStats.map((s) => (
            <BarChart
              key={s.name}
              label={tr(s.name)}
              value={s.count}
              total={users.length}
              color="purple"
            />
          ))}
        </div>
      </div>

      <div className="ma-stats-card">
        <div className="ma-stats-card-title">{tr("الكشوف")}</div>
        <div className="ma-stats-big">
          <div className="ma-stats-big-item">
            <FileText size={24} />
            <div className="ma-stats-big-value">{tests.length}</div>
            <div className="ma-stats-big-label">{tr("إجمالي الكشوف")}</div>
          </div>
          <div className="ma-stats-big-item">
            <Award size={24} />
            <div className="ma-stats-big-value">
              {tests.filter((t) => t.is_open).length}
            </div>
            <div className="ma-stats-big-label">{tr("مفتوح حالياً")}</div>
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
        <div
          className={`ma-bar-fill bar-${color}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

// ============================================================
function ToggleRow({
  icon: Icon,
  title,
  description,
  checked,
  onChange,
  compact = false,
}) {
  return (
    <button
      className={`ma-toggle-row ${compact ? "is-compact" : ""} ${
        checked ? "is-on" : ""
      }`}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
    >
      {Icon && (
        <span className="ma-toggle-icon">
          <Icon size={18} />
        </span>
      )}
      <span className="ma-toggle-copy">
        <span className="ma-toggle-title">{title}</span>
        {description && (
          <span className="ma-toggle-description">{description}</span>
        )}
      </span>
      <span className="ma-switch" aria-hidden="true">
        <span />
      </span>
    </button>
  );
}

function SettingsTab({
  adminProfile,
  onLogout,
  preferences,
  onPreferenceChange,
  onRefresh,
  isRefreshing,
  onEditProfile,
  onOpenStats,
}) {
  const tr = useAdminT();

  return (
    <div className="ma-tab ma-settings-tab">
      <div className="ma-section-intro ma-page-intro">
        <div>
          <div className="ma-section-kicker">{tr("حسابك وتفضيلاتك")}</div>
          <h2 className="ma-section-title">{tr("الإعدادات")}</h2>
          <p className="ma-section-subtitle">
            {tr("خصص طريقة عرض لوحة الإدارة كما تفضل.")}
          </p>
        </div>
        <div className="ma-page-intro-icon">
          <Settings size={22} />
        </div>
      </div>
      <div className="ma-profile-card">
        <div className="ma-profile-identity">
          <div className="ma-profile-avatar">
            {(adminProfile?.name || "؟").trim().charAt(0)}
          </div>
          <div className="ma-profile-copy">
            <div className="ma-profile-name">
              {adminProfile?.name || tr("مدير النظام")}
            </div>
            <span className="ma-profile-role">{tr("مسؤول منصة النخبة")}</span>
          </div>
        </div>
        <button
          className="ma-profile-edit-btn"
          onClick={onEditProfile}
          type="button"
          aria-label={tr("تعديل الملف الشخصي")}
          title={tr("تعديل الملف الشخصي")}
        >
          <Pencil size={17} />
        </button>
      </div>

      <section className="ma-settings-group">
        <div className="ma-settings-group-heading">
          <div className="ma-settings-group-icon">
            <SlidersHorizontal size={17} />
          </div>
          <div>
            <div className="ma-settings-group-title">
              {tr("تخصيص تجربة الاستخدام")}
            </div>
            <div className="ma-settings-group-sub">
              {tr("اضبط طريقة عرض البيانات بما يناسبك")}
            </div>
          </div>
        </div>

        <div className="ma-settings-control ma-settings-language-control">
          <div className="ma-settings-control-copy">
            <div className="ma-settings-item-title">{tr("لغة التطبيق")}</div>
            <div className="ma-settings-item-sub">
              {tr("اختر اللغة التي تفضّل استخدامها في لوحة الإدارة")}
            </div>
          </div>
          <div
            className="ma-segmented-control"
            role="group"
            aria-label={tr("لغة التطبيق")}
          >
            <button
              type="button"
              className={preferences.language === "ar" ? "active" : ""}
              aria-pressed={preferences.language === "ar"}
              onClick={() => onPreferenceChange("language", "ar")}
            >
              العربية
            </button>
            <button
              type="button"
              className={preferences.language === "en" ? "active" : ""}
              aria-pressed={preferences.language === "en"}
              onClick={() => onPreferenceChange("language", "en")}
            >
              English
            </button>
          </div>
        </div>
        <div className="ma-settings-control ma-settings-page-size">
          <div className="ma-settings-control-copy">
            <div className="ma-settings-item-title">
              {tr("عدد الطلاب في كل دفعة")}
            </div>
            <div className="ma-settings-item-sub">
              {tr("يتم تحميل المزيد عند الحاجة")}
            </div>
          </div>
          <div
            className="ma-page-size-options"
            role="group"
            aria-label={tr("عدد الطلاب في كل دفعة")}
          >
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
          icon={Moon}
          title={tr("الوضع الداكن")}
          description={
            preferences.darkMode
              ? tr("المظهر الداكن مفعّل على لوحة الإدارة")
              : tr("استخدم المظهر الداكن مع جميع صفحات اللوحة")
          }
          checked={preferences.darkMode}
          onChange={(value) => onPreferenceChange("darkMode", value)}
        />
        <ToggleRow
          icon={Phone}
          title={tr("إظهار أرقام الهواتف")}
          description={tr("عرض رقم الطالب ضمن بيانات القائمة")}
          checked={preferences.showPhone}
          onChange={(value) => onPreferenceChange("showPhone", value)}
        />
        <ToggleRow
          icon={Smartphone}
          title={tr("الاهتزاز عند التفاعل")}
          description={tr("تغذية لمسية على الأجهزة المدعومة")}
          checked={preferences.haptics}
          onChange={(value) => onPreferenceChange("haptics", value)}
        />
      </section>

      <section className="ma-settings-group">
        <div className="ma-settings-group-heading">
          <div className="ma-settings-group-icon">
            <Shield size={17} />
          </div>
          <div>
            <div className="ma-settings-group-title">
              {tr("التطبيق والبيانات")}
            </div>
            <div className="ma-settings-group-sub">
              {tr("إجراءات ومعلومات عامة")}
            </div>
          </div>
        </div>
        <button
          className="ma-settings-action"
          type="button"
          onClick={onOpenStats}
        >
          <span className="ma-settings-action-icon">
            <BarChart3 size={18} />
          </span>
          <span className="ma-settings-action-copy">
            <span className="ma-settings-item-title">
              {tr("إحصائيات المنصة")}
            </span>
            <span className="ma-settings-item-sub">
              {tr("عرض ملخص أعداد الطلاب والاختبارات")}
            </span>
          </span>
          <ChevronLeft size={17} />
        </button>
        <button
          className="ma-settings-action"
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
        >
          <span className="ma-settings-action-icon">
            <RefreshCw className={isRefreshing ? "ma-spin" : ""} size={17} />
          </span>
          <span className="ma-settings-action-copy">
            <span className="ma-settings-item-title">
              {tr("تحديث بيانات اللوحة")}
            </span>
            <span className="ma-settings-item-sub">
              {tr("مزامنة الطلاب والكشوف والإحصائيات")}
            </span>
          </span>
          <ChevronLeft size={17} />
        </button>
        <div className="ma-settings-action ma-settings-about">
          <span className="ma-settings-action-icon">
            <Info size={17} />
          </span>
          <span className="ma-settings-action-copy">
            <span className="ma-settings-item-title">Elite English</span>
            <span className="ma-settings-item-sub">
              {tr("الإصدار 1.0.0 · لوحة الإدارة")}
            </span>
          </span>
        </div>
      </section>

      <button className="ma-logout-btn" onClick={onLogout} type="button">
        <LogOut size={18} />
        <span>{tr("تسجيل الخروج")}</span>
      </button>
      <div className="ma-settings-footer">
        {tr("تفضيلات المظهر والعرض تُحفظ على هذا الجهاز فقط")}
      </div>
    </div>
  );
}

// ============================================================
// STYLES (same as before + new buttons)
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

.ma-app input,.ma-app textarea,.ma-app select,.ma-app button { font-family: inherit; }
.ma-app input,.ma-app textarea,.ma-app select { -webkit-user-select: text; user-select: text; }

.ma-stats-hero-body { display: flex; flex-direction: column; min-width: 0; }
  .ma-list-heading-copy { display: flex; flex-direction: column; gap: 2px; }
  .ma-meta-school-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%; }
  .ma-meta-phone { color: var(--ma-text); font-weight: 700; }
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
  .ma-skeleton-btn {
    height: 44px; border-radius: 12px;
    background: linear-gradient(90deg, #f1f5f9, #e2e8f0, #f1f5f9);
    background-size: 200% 100%;
    animation: ma-shimmer 1.5s infinite;
  }
  .ma-bar-item { display: flex; flex-direction: column; gap: 6px; }
  .ma-bar-value { color: var(--ma-primary-dark); font-weight: 800; }
  .ma-settings-tab { gap: 14px; }
  .ma-edit-input-auto { text-align: right; }
  .ma-edit-hero-info { flex: 1; min-width: 0; }
  .ma-edit-hero-name { font-size: 15px; font-weight: 800; color: var(--ma-text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ma-edit-hero-sub { font-size: 12px; color: var(--ma-text-secondary); font-weight: 600; margin-top: 2px; }
  .ma-edit-field { display: flex; flex-direction: column; gap: 6px; }
  .ma-edit-field-label-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--ma-text-muted); }
  .ma-edit-field-label-dot.new { background: var(--ma-primary); }
  .ma-edit-current-icon { color: var(--ma-text-secondary); display: flex; }
  .ma-edit-current-text { font-size: 14px; font-weight: 700; color: var(--ma-text); flex: 1; }
  .ma-edit-arrow { display: flex; align-items: center; gap: 8px; }
  .ma-edit-arrow-line { flex: 1; height: 1px; background: var(--ma-border); }
  .ma-edit-input-wrap { position: relative; }
  .ma-edit-input-icon { position: absolute; right: 14px; top: 50%; transform: translateY(-50%); color: var(--ma-text-muted); pointer-events: none; z-index: 1; }
  .ma-edit-input-wrap .ma-edit-input { padding-right: 42px; }
  .ma-edit-select-chevron { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: var(--ma-text-muted); pointer-events: none; }
  .ma-edit-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .ma-spinner-inline { display: inline-block; width: 14px; height: 14px; border: 2px solid rgba(255, 255, 255, 0.4); border-top-color: white; border-radius: 50%; animation: ma-spin-anim 0.7s linear infinite; margin-right: 4px; }

/* ============================================================
     REFINED MOBILE DASHBOARD — soft cards, editorial hierarchy
     and a floating native-style navigation bar.
  ============================================================ */
  :root {
    --ma-primary: #2563eb;
    --ma-primary-dark: #173b63;
    --ma-primary-light: #edf5ff;
    --ma-primary-subtle: #d7eaff;
    --ma-success: #8bcf78;
    --ma-success-dark: #397d45;
    --ma-success-light: #e9f8e4;
    --ma-danger: #e45b55;
    --ma-danger-dark: #bd403a;
    --ma-danger-light: #fff0ee;
    --ma-warning: #e3a64b;
    --ma-warning-light: #fff5e5;
    --ma-purple: #8f82d9;
    --ma-purple-light: #f0edff;
    --ma-bg: #f3f6f3;
    --ma-surface: #ffffff;
    --ma-text: #17232d;
    --ma-text-secondary: #697780;
    --ma-text-muted: #9aa5aa;
    --ma-border: #e8eeea;
    --ma-border-light: #f1f4f1;
    --ma-shadow-sm: 0 3px 14px rgba(35, 52, 45, .045);
    --ma-shadow-md: 0 8px 24px rgba(35, 52, 45, .075);
    --ma-shadow-lg: 0 18px 42px rgba(35, 52, 45, .12);
    --ma-radius-md: 16px;
    --ma-radius-lg: 21px;
    --ma-radius-xl: 27px;
  }

  html, body, #root { min-height: 100%; }
  body { margin: 0; background: #edf1ed; }
  * { box-sizing: border-box; }
  button { -webkit-tap-highlight-color: transparent; }

  .ma-app {
    width: 100%;
    max-width: 760px;
    height: 100vh;
    height: 100dvh;
    min-height: 0;
    margin: 0 auto;
    overflow: hidden;
    position: relative;
    display: flex;
    flex-direction: column;
    color: var(--ma-text);
    background: var(--ma-bg);
    font-family: 'Cairo', 'Noto Sans Arabic', -apple-system, BlinkMacSystemFont, sans-serif;
    -webkit-font-smoothing: antialiased;
  }

  .ma-topbar {
    flex: 0 0 auto;
    position: relative;
    z-index: 20;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto 44px;
    align-items: center;
    gap: 12px;
    padding: calc(18px + var(--ma-safe-top)) 20px 15px;
    border: 0;
    background: rgba(243, 246, 243, .94);
    box-shadow: none;
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
  }
  .ma-topbar-user { min-width: 0; display: flex; align-items: center; gap: 10px; }
  .ma-topbar-avatar {
    width: 42px;
    height: 42px;
    flex: 0 0 42px;
    border-radius: 50%;
    color: #fff;
    background: linear-gradient(145deg, #8dc6ed, #4c94c7);
    border: 2px solid rgba(255,255,255,.95);
    box-shadow: 0 3px 10px rgba(50, 114, 155, .16);
    font-size: 16px;
    font-weight: 800;
  }
  .ma-topbar-user-text { display: flex; min-width: 0; flex-direction: column; gap: 1px; }
  .ma-topbar-user-role {
    color: #7a8587;
    font-size: 10px;
    line-height: 1.3;
    font-weight: 600;
  }
  .ma-topbar-user-name {
    max-width: 150px;
    color: #17232d;
    font-size: 18px;
    line-height: 1.3;
    font-weight: 800;
    letter-spacing: -.35px;
  }
  .ma-topbar-logo-slot { display: flex; justify-content: center; align-items: center; min-width: 42px; }
  .ma-topbar-logo-img { display: block; width: auto; max-width: 82px; height: 39px; object-fit: contain; filter: none; }
  .ma-topbar-refresh {
    justify-self: end;
    width: 42px;
    height: 42px;
    border-radius: 50%;
    border: 1px solid rgba(255,255,255,.9);
    background: #fff;
    color: #26343d;
    box-shadow: 0 3px 13px rgba(35, 52, 45, .07);
    transition: transform .18s ease, background .18s ease;
  }
  .ma-topbar-refresh:active:not(:disabled) { transform: scale(.92); background: #eff7ed; box-shadow: none; }
  .ma-topbar-refresh:disabled { opacity: .55; }

  .ma-main {
    flex: 1 1 auto;
    min-height: 0;
    min-width: 0;
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior-y: contain;
    -webkit-overflow-scrolling: touch;
    touch-action: pan-y;
    padding: 4px 18px calc(118px + var(--ma-safe-bottom));
    scrollbar-width: none;
  }
  .ma-main::-webkit-scrollbar { display: none; }
  .ma-tab { display: flex; flex-direction: column; gap: 15px; animation: ma-fade-in .24s ease both; }

  .ma-active-banner {
    position: relative;
    isolation: isolate;
    min-height: 205px;
    display: flex;
    align-items: stretch;
    overflow: hidden;
    padding: 21px 20px;
    border: 0;
    border-radius: 27px;
    background: linear-gradient(116deg, #b8def7 0%, #8cc0f3 54%, #5d9be9 100%);
    box-shadow: 0 9px 22px rgba(82, 145, 208, .16);
  }
  .ma-active-banner::before,
  .ma-active-banner::after {
    content: '';
    position: absolute;
    z-index: -1;
    display: block;
    border-radius: 50%;
    pointer-events: none;
  }
  .ma-active-banner::before {
    width: 205px;
    height: 205px;
    left: -46px;
    top: 25px;
    background: rgba(255,255,255,.15);
  }
  .ma-active-banner::after {
    width: 142px;
    height: 142px;
    left: 40px;
    top: -72px;
    background: rgba(255,255,255,.12);
  }
  .ma-active-body { position: relative; z-index: 2; width: 100%; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; }
  .ma-active-label {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    margin-bottom: 11px;
    padding: 5px 9px;
    border-radius: 30px;
    color: #183d5e;
    background: rgba(255,255,255,.58);
    font-size: 10px;
    font-weight: 800;
  }
  .ma-live-dot { width: 7px; height: 7px; border-radius: 50%; background: #4caa64; box-shadow: 0 0 0 3px rgba(76,170,100,.14); }
  .ma-live-dot.is-idle { background: #97a6ac; box-shadow: 0 0 0 3px rgba(151,166,172,.14); }
  .ma-active-title {
    max-width: 72%;
    margin: 0 0 5px;
    color: #102e49;
    font-size: clamp(20px, 5vw, 27px);
    font-weight: 800;
    line-height: 1.3;
    letter-spacing: -.7px;
    text-align: right;
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .ma-active-description { max-width: 68%; margin-bottom: 10px; color: rgba(18, 48, 74, .8); font-size: 11px; line-height: 1.65; font-weight: 600; }
  .ma-active-meta { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; color: #173b5b; font-size: 10px; font-weight: 700; }
  .ma-active-meta span { display: inline-flex; align-items: center; gap: 5px; padding: 4px 8px; border-radius: 20px; background: rgba(255,255,255,.43); }
  .ma-active-icon {
    position: absolute;
    z-index: 1;
    left: 5px;
    bottom: 9px;
    width: 132px;
    height: 132px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: rgba(255,255,255,.85);
    background: transparent;
    border-radius: 0;
    opacity: .65;
    box-shadow: none;
    transform: rotate(-10deg);
  }
  .ma-hero-cta {
    position: relative;
    z-index: 3;
    min-height: 37px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 0 13px;
    border: 0;
    border-radius: 22px;
    background: #172d3c;
    color: #fff;
    font-family: inherit;
    font-size: 11px;
    font-weight: 800;
    box-shadow: 0 4px 10px rgba(24, 48, 66, .14);
    cursor: pointer;
    transition: transform .16s ease, opacity .16s ease;
  }
  .ma-hero-cta:active { transform: scale(.96); }
  .ma-active-banner-empty { background: linear-gradient(116deg, #e5edf0 0%, #d6e4e8 58%, #c6dbe2 100%); box-shadow: 0 8px 20px rgba(76, 112, 122, .08); }
  .ma-active-banner-empty .ma-active-label { color: #425c64; }
  .ma-active-banner-empty .ma-active-title { color: #213e49; }
  .ma-active-banner-empty .ma-active-description { color: #526b73; }
  .ma-active-banner-empty .ma-active-icon { color: rgba(255,255,255,.85); }

  .ma-stats-hero {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: stretch;
    gap: 10px;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
    animation: ma-card-in .3s ease both;
  }
  .ma-stats-hero-item {
    min-width: 0;
    min-height: 86px;
    gap: 11px;
    padding: 13px 12px;
    border: 1px solid rgba(232,238,234,.85);
    border-radius: 20px;
    background: #fff;
    box-shadow: 0 4px 16px rgba(35,52,45,.035);
  }
  .ma-stats-hero-icon {
    width: 39px;
    height: 39px;
    padding: 9px;
    border-radius: 13px;
    background: #fff0e9;
    color: #ee916b;
  }
  .ma-stats-hero-icon.green { color: #4eae65; background: #e8f8e9; }
  .ma-stats-hero-icon.blue { color: #e98b68; background: #fff0e9; }
  .ma-stats-hero-value { color: #1d2b32; font-size: 22px; line-height: 1.1; font-weight: 800; }
  .ma-stats-hero-label { color: #758187; font-size: 10px; margin-top: 4px; font-weight: 700; white-space: normal; }
  .ma-stats-hero-divider { display: none; }

  .ma-section-intro { display: flex; align-items: center; justify-content: space-between; gap: 14px; padding: 1px 2px 0; }
  .ma-section-kicker { color: #899596; font-size: 10px; font-weight: 700; margin-bottom: 1px; }
  .ma-section-title { margin: 0; color: #1c2a30; font-size: 19px; line-height: 1.4; font-weight: 800; letter-spacing: -.35px; }
  .ma-section-subtitle { margin: 2px 0 0; color: #859094; font-size: 11px; line-height: 1.6; font-weight: 500; }
  .ma-page-intro { padding: 8px 3px 3px; margin-bottom: 1px; }
  .ma-page-intro-icon { width: 45px; height: 45px; flex: 0 0 45px; border-radius: 15px; display: flex; align-items: center; justify-content: center; color: #4e91c8; background: #e5f2fb; }

  .ma-search-wrapper { position: relative; width: 100%; border-radius: 18px;}
  .ma-search-icon { position: absolute; right: 15px; top: 50%; z-index: 1; transform: translateY(-50%); color: #929fa2; }
  .ma-search-input {
    width: 100%;
    height: 49px;
    padding: 0 45px 0 42px;
    border: 1px solid #edf1ed;
    border-radius: 16px;
    outline: 0;
    color: #26353a;
    background: #fff;
    box-shadow: 0 4px 15px rgba(35,52,45,.035);
    font-size: 13px;
    font-weight: 600;
    text-align: right;
    direction: rtl;
    transition: border-color .18s ease, box-shadow .18s ease;
  }
  .ma-search-input::placeholder { color: #a1abad; text-align: right; direction: rtl; }
  .ma-search-input:focus { border-color: #9dc8e9; box-shadow: 0 0 0 3px rgba(121,177,221,.13); }
  .ma-search-clear { left: 10px; right: auto; top: 50%; width: 28px; height: 28px; border-radius: 50%; background: #f1f4f2; color: #758184; }

  .ma-sort-filter-bar { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; }
  .ma-sf-btn {
    min-height: 43px;
    padding: 9px 12px;
    border: 1px solid #e9efeb;
    border-radius: 14px;
    background: #fff;
    box-shadow: none;
    color: #647278;
    font-size: 11px;
    font-weight: 700;
  }
  .ma-sf-btn.active { color: #3f814c; background: #eff8ec; border-color: #dcefd8; }
  .ma-sf-value { color: #3c6d83; font-size: 10px; }
  .ma-sf-badge { margin-inline-start: auto; background: #8bcf78; color: #214b2c; box-shadow: none; }

  .ma-actions-row { grid-template-columns: 1.15fr .85fr; gap: 9px; }
  .ma-action-btn {
    min-height: 45px;
    border: 1px solid #e6eee7;
    border-radius: 15px;
    padding: 10px 11px;
    background: #fff;
    color: #477a50;
    box-shadow: 0 3px 12px rgba(35,52,45,.035);
    font-size: 11px;
    font-weight: 800;
  }
  .ma-action-btn:active:not(:disabled) { transform: scale(.98); background: #f3faef; border-color: #cce7c6; }
  .ma-action-btn.full { color: #fff; background: #274c68; border-color: #274c68; box-shadow: 0 5px 13px rgba(39,76,104,.16); }

  .ma-list-heading { margin-top: 3px; padding: 4px 2px 0; }
  .ma-list-heading-title { font-size: 16px; font-weight: 800; color: #1f2e34; }
  .ma-list-heading-sub { color: #899497; font-size: 10px; font-weight: 600; }
  .ma-list-count { border: 0; border-radius: 18px; padding: 5px 10px; color: #477e50; background: #eaf6e7; font-size: 10px; }

  .ma-student-card {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 0;
    padding: 13px 14px;
    border: 1px solid #edf1ed;
    border-radius: 19px;
    background: #fff;
    box-shadow: 0 4px 14px rgba(35,52,45,.035);
    animation: ma-card-in .26s ease both;
  }
  .ma-student-card:active { transform: scale(.992); box-shadow: var(--ma-shadow-sm); }
  .ma-student-header { gap: 11px; margin: 0; }
  .ma-student-avatar {
    width: 43px;
    height: 43px;
    border: 2px solid #fff;
    border-radius: 50%;
    color: #356b8e;
    background: linear-gradient(145deg, #d8edf9, #b8d8ec);
    box-shadow: 0 2px 8px rgba(53,107,142,.12);
    font-size: 16px;
  }
  .ma-student-info { flex: 1; min-width: 0; }
  .ma-student-name { margin-bottom: 3px; color: #233238; font-size: 13px; font-weight: 800; }
  .ma-student-meta { display: flex; flex-wrap: wrap; gap: 5px 8px; }
  .ma-meta-item { color: #7b888b; font-size: 10px; font-weight: 600; }
  .ma-meta-branch { color: #5483a1; }
  .ma-meta-school { color: #7f8a8a; }
  .ma-student-more { width: 34px; height: 34px; border-radius: 50%; border: 0; background: #f5f7f5; color: #7d898b; }
  .ma-student-actions { display: flex; justify-content: flex-start; padding-top: 8px; border-top: 1px solid #f0f3f0; }
  .ma-activate-btn, .ma-deactivate-btn, .ma-reactivate-btn {
    min-height: 34px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 0 13px;
    border-radius: 18px;
    border: 1px solid #dcefd8;
    color: #3f814d;
    background: #f1faee;
    font-family: inherit;
    font-size: 10px;
    font-weight: 800;
  }
  .ma-deactivate-btn { border-color: #f5dfdc; color: #bb5a50; background: #fff4f2; }
  .ma-reactivate-btn { border-color: #dfe9f5; color: #4e7fa8; background: #f0f6fc; }
  .ma-activate-btn:disabled { opacity: .4; }

  .ma-load-more { width: 100%; min-height: 44px; border: 1px solid #e5eee5; border-radius: 15px; background: #fff; color: #4f8156; font-family: inherit; font-size: 12px; font-weight: 800; }
  .ma-empty { padding: 30px 18px; border: 1px dashed #dce6df; border-radius: 20px; background: rgba(255,255,255,.72); text-align: center; }
  .ma-empty-icon { width: 56px; height: 56px; margin: 0 auto 12px; display: flex; align-items: center; justify-content: center; border-radius: 18px; background: #edf5ef; color: #689b70; }
  .ma-empty-title { color: #2b3a3e; font-size: 14px; font-weight: 800; }
  .ma-empty-sub { margin-top: 4px; color: #899497; font-size: 11px; line-height: 1.6; }

  .ma-bottom-nav {
    position: fixed;
    z-index: 60;
    left: 50%;
    bottom: max(12px, var(--ma-safe-bottom));
    transform: translateX(-50%);
    width: min(calc(100% - 28px), 470px);
    min-height: 64px;
    display: flex;
    align-items: center;
    justify-content: space-around;
    gap: 4px;
    padding: 7px 9px;
    border: 1px solid rgba(237,241,237,.95);
    border-radius: 25px;
    background: rgba(255,255,255,.94);
    box-shadow: 0 9px 28px rgba(28,45,37,.12);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
  }
  .ma-nav-item {
    position: relative;
    flex: 1 1 0;
    min-width: 0;
    height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    padding: 0 8px;
    border: 0;
    border-radius: 17px;
    color: #778387;
    background: transparent;
    cursor: pointer;
    transition: background .18s ease, color .18s ease, transform .18s ease;
  }
  .ma-nav-item:active { transform: scale(.94); }
  .ma-nav-item.active { flex: 1.3 1 0; color: #244c2d; background: #b8eea6; }
  .ma-nav-icon-wrapper { position: relative; display: flex; align-items: center; justify-content: center; flex: 0 0 auto; }
  .ma-nav-item.active .ma-nav-icon-wrapper { color: #244c2d; }
  .ma-nav-label { display: none; color: inherit; font-size: 10px; font-weight: 800; white-space: nowrap; }
  .ma-nav-item.active .ma-nav-label { display: inline; }
  .ma-nav-badge { position: absolute; top: -7px; left: -8px; min-width: 17px; height: 17px; padding: 0 4px; display: flex; align-items: center; justify-content: center; border: 2px solid #fff; border-radius: 10px; color: #fff; background: #e98270; font-size: 8px; font-weight: 800; }

  /* Tests, result cards, statistics and profile settings */
  .ma-test-card, .ma-result-card, .ma-stats-card, .ma-profile-card, .ma-settings-group {
    border: 1px solid #eaf0eb;
    border-radius: 20px;
    background: #fff;
    box-shadow: 0 4px 15px rgba(35,52,45,.035);
  }
  .ma-test-card { width: 100%; padding: 15px; text-align: right; cursor: pointer; transition: transform .16s ease, box-shadow .16s ease; }
  .ma-test-card:active { transform: scale(.99); }
  .ma-test-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
  .ma-test-number { color: #90a0a1; font-size: 10px; font-weight: 800; }
  .ma-status-open, .ma-status-closed { padding: 4px 9px; border-radius: 20px; font-size: 9px; font-weight: 800; }
  .ma-status-open { color: #3e7c49; background: #eaf7e7; }
  .ma-status-closed { color: #778486; background: #f0f3f1; }
  .ma-test-title { color: #25363b; font-size: 14px; font-weight: 800; line-height: 1.6; }
  .ma-test-stats { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; margin-top: 10px; color: #748287; font-size: 10px; font-weight: 700; }
  .ma-test-stats span { display: inline-flex; align-items: center; gap: 5px; }
  .ma-test-date { margin-top: 9px; padding-top: 8px; border-top: 1px solid #f0f3f0; color: #9aa5a6; font-size: 10px; }
  .ma-detail-header { display: flex; justify-content: space-between; align-items: center; }
  .ma-back-btn, .ma-delete-btn { min-height: 39px; display: inline-flex; align-items: center; justify-content: center; gap: 6px; border: 0; border-radius: 13px; background: #fff; color: #5e7076; box-shadow: var(--ma-shadow-sm); font-family: inherit; font-size: 11px; font-weight: 800; }
  .ma-back-btn { padding: 0 11px; }
  .ma-delete-btn { width: 39px; color: #ce6259; }
  .ma-detail-title-card { padding: 16px; border-radius: 20px; color: #183c5a; background: linear-gradient(120deg,#d6ebfa,#afd3f1); }
  .ma-detail-title { color: #183c5a; font-size: 17px; font-weight: 800; }
  .ma-detail-meta { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 8px; color: #416782; font-size: 10px; font-weight: 700; }
  .ma-detail-meta span { display: inline-flex; align-items: center; gap: 5px; }
  .ma-chip-row { display: flex; gap: 7px; overflow-x: auto; scrollbar-width: none; }
  .ma-chip { min-height: 35px; display: inline-flex; align-items: center; justify-content: center; gap: 5px; padding: 0 13px; border: 1px solid #e7eee8; border-radius: 20px; background: #fff; color: #788589; font-family: inherit; font-size: 10px; font-weight: 800; white-space: nowrap; }
  .ma-chip.active { border-color: #d8eed1; color: #3e7547; background: #edf8e9; }
  .ma-result-card { padding: 14px; }
  .ma-result-header { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .ma-result-name { color: #26363b; font-size: 12px; font-weight: 800; }
  .ma-result-score { color: #3f7c4a; font-size: 12px; font-weight: 800; direction: ltr; }
  .ma-result-score.fail { color: #cc6257; }
  .ma-result-meta { display: flex; gap: 7px; align-items: center; margin-top: 6px; color: #879396; font-size: 10px; }
  .ma-branch-tag { padding: 3px 8px; border-radius: 15px; color: #497c9f; background: #edf5fb; font-size: 9px; font-weight: 800; }
  .ma-school-text { color: #879396; }
  .ma-result-footer { display: flex; align-items: center; gap: 10px; margin-top: 12px; }
  .ma-progress-bar { height: 6px; flex: 1; overflow: hidden; border-radius: 10px; background: #edf1ee; }
  .ma-progress-fill { height: 100%; border-radius: inherit; background: #8bcf78; }
  .ma-progress-fill.fail { background: #e58a7f; }
  .ma-result-grade { color: #4c8755; font-size: 9px; font-weight: 800; white-space: nowrap; }
  .ma-result-grade.fail { color: #c45f55; }

  .ma-stats-card { padding: 17px; }
  .ma-stats-card-title { margin-bottom: 13px; color: #34444a; font-size: 13px; font-weight: 800; }
  .ma-stats-big { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; }
  .ma-stats-big-item { min-width: 0; padding: 13px 9px; border-radius: 16px; background: #f6f9f6; color: #639a6b; text-align: center; }
  .ma-stats-big-item svg { margin-bottom: 3px; }
  .ma-stats-big-value { color: #26373c; font-size: 23px; font-weight: 800; line-height: 1.2; }
  .ma-stats-big-label { color: #849092; font-size: 10px; font-weight: 700; }
  .ma-bar-chart { display: flex; flex-direction: column; gap: 13px; }
  .ma-bar-label { display: flex; justify-content: space-between; gap: 10px; margin-bottom: 6px; color: #657479; font-size: 10px; font-weight: 700; }
  .ma-bar-track { height: 7px; overflow: hidden; border-radius: 10px; background: #eff3ef; }
  .ma-bar-fill { height: 100%; border-radius: inherit; background: #86bd8b; }
  .ma-bar-fill.bar-blue { background: #83b7dc; }
  .ma-bar-fill.bar-green { background: #8bcf78; }
  .ma-bar-fill.bar-purple { background: #a89bdd; }
  .ma-bar-fill.bar-gray { background: #b7c1c1; }

  .ma-profile-card { display: flex; flex-direction: column; align-items: center; gap: 9px; padding: 20px; }
  .ma-profile-avatar { width: 62px; height: 62px; border: 3px solid #fff; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #fff; background: linear-gradient(145deg,#8fc8ed,#528fbf); box-shadow: 0 4px 13px rgba(61,126,166,.16); font-size: 23px; font-weight: 800; }
  .ma-profile-name { color: #26363b; font-size: 16px; font-weight: 800; }
  .ma-profile-edit-btn { min-height: 36px; display: inline-flex; align-items: center; gap: 6px; padding: 0 12px; border: 1px solid #e5eee6; border-radius: 20px; color: #527d59; background: #f6faf5; font-family: inherit; font-size: 10px; font-weight: 800; }
  .ma-settings-group { padding: 16px; }
  .ma-settings-group-heading { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; }
  .ma-settings-group-icon { width: 37px; height: 37px; display: flex; align-items: center; justify-content: center; border-radius: 13px; color: #4f8c62; background: #edf7eb; }
  .ma-settings-group-title { color: #304146; font-size: 12px; font-weight: 800; }
  .ma-settings-group-sub { color: #929d9e; font-size: 9px; font-weight: 600; }
  .ma-settings-control { display: flex; flex-direction: column; gap: 10px; padding: 12px 0; }
  .ma-settings-control-copy { display: flex; flex-direction: column; gap: 2px; }
  .ma-settings-item-title { color: #3b4b50; font-size: 11px; font-weight: 800; }
  .ma-settings-item-sub { color: #929c9e; font-size: 9px; line-height: 1.55; font-weight: 600; }
  .ma-segmented-control, .ma-page-size-options { display: flex; gap: 6px; padding: 4px; border-radius: 13px; background: #f3f6f3; }
  .ma-segmented-control button, .ma-page-size-options button { min-height: 34px; flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 5px; border: 0; border-radius: 10px; color: #829091; background: transparent; font-family: inherit; font-size: 10px; font-weight: 800; }
  .ma-segmented-control button.active, .ma-page-size-options button.active { color: #356c40; background: #fff; box-shadow: 0 2px 8px rgba(35,52,45,.07); }
  .ma-settings-divider { height: 1px; margin: 4px 0 8px; background: #edf1ed; }
  .ma-toggle-row { width: 100%; min-height: 57px; display: flex; align-items: center; gap: 10px; padding: 9px 0; border: 0; border-bottom: 1px solid #f0f3f0; background: transparent; text-align: right; }
  .ma-toggle-row:last-child { border-bottom: 0; }
  .ma-toggle-icon { width: 34px; height: 34px; flex: 0 0 34px; display: flex; align-items: center; justify-content: center; border-radius: 11px; color: #77958a; background: #f0f6f1; }
  .ma-toggle-copy { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .ma-toggle-title { color: #405056; font-size: 10px; font-weight: 800; }
  .ma-toggle-description { color: #98a2a2; font-size: 9px; }
  .ma-switch { width: 39px; height: 23px; flex: 0 0 39px; padding: 3px; border-radius: 20px; background: #dce4df; transition: background .18s ease; }
  .ma-switch span { display: block; width: 17px; height: 17px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.13); transition: transform .18s ease; }
  .ma-toggle-row.is-on .ma-switch { background: #8bcf78; }
  .ma-toggle-row.is-on .ma-switch span { transform: translateX(-16px); }
  .ma-settings-action { width: 100%; min-height: 58px; display: flex; align-items: center; gap: 10px; padding: 8px 0; border: 0; border-bottom: 1px solid #f0f3f0; background: transparent; text-align: right; color: #829091; }
  .ma-settings-action:last-child { border-bottom: 0; }
  .ma-settings-action-icon { width: 35px; height: 35px; flex: 0 0 35px; display: flex; align-items: center; justify-content: center; border-radius: 11px; color: #63966e; background: #eff7ed; }
  .ma-settings-action-copy { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .ma-settings-about { cursor: default; }
  .ma-logout-btn { width: 100%; min-height: 47px; display: inline-flex; align-items: center; justify-content: center; gap: 8px; border: 1px solid #f1deda; border-radius: 15px; color: #bd5c52; background: #fff7f5; font-family: inherit; font-size: 11px; font-weight: 800; }
  .ma-settings-footer { color: #a1aaaa; text-align: center; font-size: 9px; }

  /* Sheets and dialogs retain the same actions, with a softer surface. */
  .ma-sheet-overlay { position: fixed; inset: 0; z-index: 1000; display: flex; align-items: flex-end; justify-content: center; padding: 14px 10px 0; background: rgba(24,38,34,.34); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); animation: ma-fade-in-overlay .18s ease; }
  .ma-sheet { width: 100%; max-width: 560px; max-height: min(88dvh, 820px); overflow: hidden; display: flex; flex-direction: column; padding: 8px 18px calc(18px + var(--ma-safe-bottom)); border: 1px solid rgba(255,255,255,.8); border-radius: 26px 26px 0 0; background: #fbfcfb; box-shadow: 0 -10px 40px rgba(20,37,29,.16); animation: ma-slide-up .24s ease both; }
  .ma-sheet-handle-wrap { height: 19px; display: flex; align-items: flex-start; justify-content: center; flex: 0 0 auto; }
  .ma-sheet-handle { width: 38px; height: 4px; border-radius: 5px; background: #d9e0da; }
  .ma-sheet-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 5px 0 13px; border-bottom: 1px solid #edf1ed; }
  .ma-sheet-header-left { display: flex; align-items: center; gap: 10px; }
  .ma-sheet-title-badge { width: 39px; height: 39px; display: flex; align-items: center; justify-content: center; border-radius: 13px; color: #56885f; background: #edf7eb; }
  .ma-sheet-header-text { display: flex; flex-direction: column; gap: 1px; }
  .ma-sheet-title { margin: 0; color: #27373b; font-size: 14px; font-weight: 800; }
  .ma-sheet-subtitle { color: #a0aaaa; font-size: 9px; }
  .ma-sheet-close { width: 34px; height: 34px; display: flex; align-items: center; justify-content: center; border: 0; border-radius: 50%; color: #778587; background: #f0f4f0; }
  .ma-sheet-body { min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding-top: 14px; -webkit-overflow-scrolling: touch; }
  .ma-sheet-list { display: flex; flex-direction: column; gap: 6px; }
  .ma-sheet-list-item { width: 100%; min-height: 49px; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 11px; border: 1px solid #edf1ed; border-radius: 13px; color: #54656a; background: #fff; font-family: inherit; font-size: 11px; font-weight: 700; text-align: right; }
  .ma-sheet-list-item.active { color: #3f7547; border-color: #dcefd7; background: #f2faef; }
  .ma-sheet-item-left, .ma-sheet-item-right { display: inline-flex; align-items: center; gap: 8px; }
  .ma-sheet-item-icon { width: 31px; height: 31px; display: flex; align-items: center; justify-content: center; border-radius: 10px; color: #5f8e69; background: #f0f7ee; }
  .ma-sheet-item-icon.danger { color: #bf5b52; background: #fff0ed; }
  .ma-sort-dir-label { color: #7b8c8a; font-size: 9px; }
  .ma-sheet-hint { margin-top: 10px; color: #9aa4a4; text-align: center; font-size: 9px; }
  .ma-filter-section { margin-bottom: 17px; }
  .ma-filter-section-heading { display: flex; flex-direction: column; gap: 2px; margin-bottom: 8px; }
  .ma-filter-label { color: #4d5e62; font-size: 11px; font-weight: 800; }
  .ma-filter-section-hint { color: #9ca6a5; font-size: 9px; }
  .ma-filter-switch-list { display: flex; flex-direction: column; padding: 5px 12px; border: 1px solid #edf1ed; border-radius: 15px; background: #fff; }
  .ma-toggle-row.is-compact { min-height: 48px; }
  .ma-toggle-row.is-compact .ma-toggle-icon { width: 30px; height: 30px; flex-basis: 30px; }
  .ma-sheet-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; margin-top: 15px; }
  .ma-btn-primary, .ma-btn-secondary, .ma-btn-danger { min-height: 45px; border: 0; border-radius: 13px; font-family: inherit; font-size: 11px; font-weight: 800; }
  .ma-btn-primary { color: #fff; background: #315d7a; }
  .ma-btn-secondary { color: #627176; border: 1px solid #e5ece6; background: #fff; }
  .ma-btn-danger { color: #fff; background: #d6635a; }
  .ma-delete-body { padding: 8px 0 4px; }
  .ma-delete-icon { width: 60px; height: 60px; margin-bottom: 12px; color: #c45f56; background: #fff0ed; box-shadow: none; }
  .ma-delete-title { color: #27373b; font-size: 16px; }
  .ma-delete-msg { color: #758286; font-size: 11px; }
  .ma-activate-info { text-align: center; }
  .ma-activate-icon { width: 60px; height: 60px; margin: 0 auto 12px; display: flex; align-items: center; justify-content: center; border-radius: 18px; color: #568c61; background: #edf7eb; }
  .ma-activate-count { color: #293a3d; font-size: 16px; font-weight: 800; }
  .ma-activate-count strong { color: #477e50; font-size: 20px; }
  .ma-activate-sub { color: #859294; font-size: 10px; }
  .ma-activate-test-name { padding: 10px; border: 1px solid #edf1ed; border-radius: 12px; background: #f6f9f6; color: #526266; font-size: 12px; }
  .ma-activate-meta { color: #879394; font-size: 9px; }
  .ma-edit-sheet { gap: 12px; }
  .ma-edit-body { padding: 3px 0; }
  .ma-edit-label, .ma-edit-field-label { color: #5d6d70; font-size: 10px; font-weight: 800; }
  .ma-edit-hint { color: #97a2a1; font-size: 9px; }
  .ma-edit-input { height: 46px; border: 1px solid #e5ece6; border-radius: 13px; color: #26363b; background: #fff; font-family: inherit; font-size: 13px; }
  .ma-edit-input:focus { border-color: #9bc7e3; box-shadow: 0 0 0 3px rgba(121,177,221,.13); }
  .ma-edit-input-plain { background: #fff; }
  .ma-edit-hero { padding: 11px; border: 1px solid #edf1ed; border-radius: 15px; background: #fff; }
  .ma-edit-hero-avatar { background: linear-gradient(145deg,#8fc8ed,#528fbf); }
  .ma-edit-current-card { border: 1px solid #edf1ed; border-radius: 12px; background: #f5f8f5; }
  .ma-edit-arrow-icon { color: #568b60; background: #edf7eb; }
  .ma-edit-btn { min-height: 45px; border-radius: 13px; font-family: inherit; font-size: 11px; }
  .ma-edit-btn.ghost { border: 1px solid #e5ece6; color: #647377; background: #fff; }
  .ma-edit-btn.primary { color: #fff; background: #315d7a; box-shadow: none; }

  @media (min-width: 600px) {
    .ma-app { border-left: 1px solid #e8eee9; border-right: 1px solid #e8eee9; box-shadow: 0 0 45px rgba(35,52,45,.045); }
    .ma-main { padding-right: 24px; padding-left: 24px; }
    .ma-topbar { padding-right: 24px; padding-left: 24px; }
    .ma-active-banner { min-height: 220px; padding: 24px; }
    .ma-active-title { font-size: 28px; }
    .ma-stats-hero-item { min-height: 94px; }
  }
  @media (max-width: 380px) {
    .ma-main { padding-right: 13px; padding-left: 13px; }
    .ma-topbar { gap: 7px; padding-right: 14px; padding-left: 14px; }
    .ma-topbar-avatar { width: 38px; height: 38px; flex-basis: 38px; }
    .ma-topbar-user-name { max-width: 112px; font-size: 16px; }
    .ma-topbar-logo-img { max-width: 68px; height: 34px; }
    .ma-active-banner { min-height: 196px; padding: 17px 15px; }
    .ma-active-icon { left: -13px; width: 112px; height: 112px; }
    .ma-active-title { max-width: 75%; font-size: 20px; }
    .ma-active-description { max-width: 73%; font-size: 10px; }
    .ma-stats-hero-item { gap: 8px; padding: 11px 9px; }
    .ma-stats-hero-icon { width: 34px; height: 34px; padding: 8px; }
    .ma-nav-item { padding: 0 5px; }
    .ma-nav-item.active { flex: 1.35 1 0; }
  }
  @media (prefers-reduced-motion: reduce) {
    .ma-app *, .ma-app *::before, .ma-app *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
  }

/* ============================================================
     ELITE MOBILE DESIGN SYSTEM — coherent reference-matched layer
  ============================================================ */
  .ma-app {
    --ma-primary: #397EAD; --ma-primary-dark: #173B63;
    --ma-primary-light: #EAF4FB; --ma-primary-subtle: #D5E9F6;
    --ma-success: #2F8B68; --ma-success-dark: #236B50; --ma-success-light: #E8F5EF;
    --ma-bg: #F3F6F5; --ma-surface: #fff; --ma-text: #1C2D3A;
    --ma-text-secondary: #687D8B; --ma-text-muted: #96A5AE;
    --ma-border: #E3EBEF; --ma-border-light: #EDF2F4;
    --ma-shadow-sm: 0 3px 12px rgba(23,59,99,.045);
    --ma-shadow-md: 0 8px 24px rgba(23,59,99,.075);
    --ma-shadow-lg: 0 18px 42px rgba(23,59,99,.12);
    background: var(--ma-bg); color: var(--ma-text);
  }
  body { background: #EDF1EF; }

  /* Header: greeting/profile at the RTL start, refresh action opposite. */
  .ma-topbar.ma-topbar-modern {
    position: relative; z-index: 20; display: flex; flex: 0 0 auto;
    align-items: center; justify-content: space-between; gap: 14px;
    min-height: 68px; padding: calc(11px + var(--ma-safe-top)) 18px 10px;
    border: 0; background: rgba(243,246,245,.96); box-shadow: none;
    backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
  }
  .ma-topbar-user { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .ma-topbar-avatar {
    position: relative; width: 42px; height: 42px; flex: 0 0 42px;
    display: grid; place-items: center; border: 2px solid #fff; border-radius: 50%;
    color: #fff; background: linear-gradient(145deg,#7CB7D9 0%,#397EAD 64%,#245D80 100%);
    box-shadow: 0 3px 10px rgba(57,126,173,.16); font-size: 16px; font-weight: 700;
  }
  .ma-topbar-user-text { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
  .ma-topbar-user-role { color: #84919A; font-size: 10px; line-height: 1.35; font-weight: 500; }
  .ma-topbar-user-name { max-width: 170px; color: #1D2C36; font-size: 18px; line-height: 1.2; font-weight: 700; letter-spacing: -.3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .ma-topbar-refresh {
    position: relative; width: 42px; height: 42px; flex: 0 0 42px;
    display: grid; place-items: center; border: 1px solid rgba(255,255,255,.95);
    border-radius: 50%; color: #263C4A; background: #fff;
    box-shadow: 0 3px 12px rgba(23,59,99,.06); transition: transform .18s ease,background .18s ease;
  }
  .ma-topbar-refresh::after { content: ''; position: absolute; top: 7px; inset-inline-start: 7px; width: 6px; height: 6px; border: 1.5px solid #fff; border-radius: 50%; background: #6BBE81; }
  .ma-topbar-refresh:active:not(:disabled) { transform: scale(.93); background: #EAF4FB; box-shadow: none; }
  .ma-topbar-refresh:disabled { opacity: .55; }

  /* Scroll region and page rhythm. */
  .ma-main {
    flex: 1 1 auto; min-height: 0; min-width: 0; overflow-x: hidden; overflow-y: auto;
    overscroll-behavior-y: contain; -webkit-overflow-scrolling: touch; touch-action: pan-y;
    padding: 5px 18px calc(104px + var(--ma-safe-bottom)); scrollbar-width: none;
  }
  .ma-main::-webkit-scrollbar { display: none; }
  .ma-tab { display: flex; flex-direction: column; gap: 15px; animation: ma-fade-in .24s ease both; }
  .ma-dashboard-tab { gap: 16px; padding-bottom: 3px; }

  /* The hero intentionally mirrors the reference card's scale and hierarchy. */
  .ma-active-banner.ma-dashboard-hero {
    position: relative; isolation: isolate; display: block; min-height: 208px;
    padding: 18px 17px; overflow: hidden; border: 0; border-radius: 25px;
    background: linear-gradient(116deg,#CBE6F5 0%,#A9D4EE 44%,#78B8E1 100%);
    box-shadow: 0 8px 22px rgba(57,126,173,.12);
  }
  .ma-dashboard-hero::before,.ma-dashboard-hero::after {
    content: ''; position: absolute; z-index: -1; display: block;
    border-radius: 50%; pointer-events: none;
  }
  .ma-dashboard-hero::before { width: 210px; height: 210px; left: -70px; top: 35px; background: rgba(255,255,255,.15); }
  .ma-dashboard-hero::after { width: 150px; height: 150px; left: 36px; top: -85px; background: rgba(255,255,255,.13); }
  .ma-active-body { position: relative; z-index: 3; width: 100%; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; }
  .ma-dashboard-hero .ma-active-label {
    display: inline-flex; align-items: center; gap: 7px; margin: 0 0 9px; padding: 3px 0;
    border-radius: 30px; color: #285B7C; background: transparent;
    font-size: 9px; line-height: 1.4; font-weight: 700;
  }
  .ma-dashboard-hero .ma-live-dot { width: 6px; height: 6px; background: #397EAD; box-shadow: 0 0 0 3px rgba(57,126,173,.12); }
  .ma-dashboard-hero .ma-active-title {
    max-width: 58%; margin: 0 0 5px; color: #173B59;
    font-size: clamp(24px,6.1vw,30px); line-height: 1.22; font-weight: 700;
    letter-spacing: -.7px; text-align: right; white-space: normal; overflow-wrap: break-word;
  }
  .ma-dashboard-hero .ma-active-description { max-width: 56%; min-height: 31px; margin: 0 0 6px; color: rgba(23,59,89,.82); font-size: 10px; line-height: 1.6; font-weight: 500; }
  .ma-dashboard-hero .ma-active-meta { display: flex; flex-wrap: wrap; gap: 5px; max-width: 56%; margin: 0 0 10px; color: #285B7C; font-size: 9px; line-height: 1.45; font-weight: 700; }
  .ma-dashboard-hero .ma-active-meta span { display: inline-flex; align-items: center; gap: 5px; padding: 0; border: 0; border-radius: 0; background: transparent; }
  .ma-dashboard-hero .ma-hero-cta { min-height: 35px; display: inline-flex; align-items: center; justify-content: center; gap: 7px; padding: 0 14px; border: 0; border-radius: 22px; color: #fff; background: #173B63; box-shadow: 0 4px 10px rgba(23,59,99,.16); font-size: 10px; font-weight: 700; }
  .ma-dashboard-hero .ma-hero-cta:active { background: #102F50; transform: scale(.98); }
  .ma-dashboard-active-test { display: flex; align-items: center; gap: 6px; max-width: 56%; margin-top: 7px; color: #285B7C; font-size: 8px; line-height: 1.35; font-weight: 600; }
  .ma-dashboard-active-test .ma-live-dot { flex: 0 0 6px; }
  .ma-dashboard-active-test-label { flex: 0 0 auto; }

  /* Purpose-built layered education illustration, balanced against the hero copy. */
  .ma-dashboard-hero-art { position: absolute; z-index: 1; left: -3px; bottom: -2px; width: 166px; height: 166px; display: block; opacity: 1; pointer-events: none; animation: ma-hero-float 5s ease-in-out infinite; }
  .ma-education-illustration { display: block; width: 100%; height: 100%; overflow: visible; }
  @keyframes ma-hero-float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }

  /* Section headings and lightweight view-all links. */
  .ma-dashboard-section { display: flex; flex-direction: column; gap: 9px; min-width: 0; }
  .ma-dashboard-section-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 23px; padding: 0 2px; }
  .ma-dashboard-section-heading h2 { margin: 0; color: #1D3445; font-size: 16px; line-height: 1.35; font-weight: 700; letter-spacing: -.25px; }
  .ma-view-all { display: inline-flex; align-items: center; justify-content: center; gap: 2px; min-height: 28px; padding: 2px 0 2px 2px; border: 0; color: #5F7888; background: transparent; font-family: inherit; font-size: 10px; line-height: 1; font-weight: 600; white-space: nowrap; }
  .ma-view-all:active { color: #173B63; }

  /* Latest student card mirrors the reference's appointment card. */
  .ma-latest-student-card { width: 100%; min-width: 0; display: block; padding: 12px 13px 10px; border: 1px solid #E6EEF3; border-radius: 21px; color: inherit; background: #fff; box-shadow: 0 5px 17px rgba(23,59,99,.05); font-family: inherit; text-align: right; cursor: pointer; transition: transform .16s ease,box-shadow .16s ease; }
  .ma-latest-student-card:active { transform: scale(.99); box-shadow: 0 2px 8px rgba(23,59,99,.06); }
  .ma-latest-student-top,.ma-latest-student-identity { display: flex; align-items: center; min-width: 0; }
  .ma-latest-student-top { justify-content: space-between; gap: 9px; }
  .ma-latest-student-identity { flex: 1 1 auto; gap: 10px; }
  .ma-latest-avatar { width: 42px; height: 42px; flex: 0 0 42px; display: grid; place-items: center; border: 2px solid #fff; border-radius: 50%; color: #245D80; background: linear-gradient(145deg,#E0F0F9,#BBDCEF); box-shadow: 0 2px 8px rgba(57,126,173,.12); font-size: 15px; font-weight: 700; }
  .ma-latest-student-copy { min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .ma-latest-student-name { overflow: hidden; color: #203747; font-size: 13px; line-height: 1.35; font-weight: 700; text-overflow: ellipsis; white-space: nowrap; }
  .ma-latest-student-subtitle { overflow: hidden; color: #81919A; font-size: 9px; line-height: 1.4; font-weight: 500; text-overflow: ellipsis; white-space: nowrap; }
  .ma-latest-status { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-height: 23px; max-width: 116px; padding: 4px 8px; border-radius: 20px; font-size: 8.5px; line-height: 1; font-weight: 700; white-space: nowrap; }
  .ma-latest-status.is-active { color: #245D80; background: #DCEEF8; }
  .ma-latest-status.is-completed { color: #466A81; background: #EDF4F8; }
  .ma-latest-status.is-pending { color: #936D31; background: #FFF3DE; }
  .ma-latest-status.is-neutral { color: #547286; background: #EDF4F8; }
  .ma-latest-divider { height: 1px; margin: 10px 0 8px; border-top: 1px dashed #E8EFF4; }
  .ma-latest-student-footer { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .ma-latest-date,.ma-latest-time { display: inline-flex; align-items: center; gap: 5px; min-width: 0; color: #667B89; font-size: 9px; line-height: 1.3; font-weight: 500; white-space: nowrap; }
  .ma-latest-date svg,.ma-latest-time svg,.ma-latest-chevron { flex: 0 0 auto; color: #6E8798; }
  .ma-latest-chevron { display: inline-flex; align-items: center; justify-content: center; margin-inline-start: auto; }
  .ma-dashboard-empty { min-height: 82px; display: flex; align-items: center; gap: 11px; padding: 13px; border: 1px solid #E5EEF4; border-radius: 20px; background: #fff; }
  .ma-dashboard-empty-icon { width: 40px; height: 40px; flex: 0 0 40px; display: grid; place-items: center; border-radius: 13px; color: #397EAD; background: #EAF4FB; }
  .ma-dashboard-empty strong,.ma-dashboard-empty span { display: block; }
  .ma-dashboard-empty strong { color: #294456; font-size: 11px; font-weight: 700; }
  .ma-dashboard-empty span { margin-top: 3px; color: #82939D; font-size: 9px; line-height: 1.5; }
  .ma-latest-skeleton { min-height: 92px; display: flex; align-items: center; gap: 11px; }
  .ma-latest-skeleton-avatar { width: 42px; height: 42px; flex: 0 0 42px; border-radius: 50%; background: #E7F0F6; animation: ma-pulse 1.2s ease-in-out infinite; }
  .ma-latest-skeleton-copy { flex: 1; display: flex; flex-direction: column; gap: 8px; }
  .ma-latest-skeleton-copy span { display: block; width: 56%; height: 9px; border-radius: 8px; background: #E7F0F6; animation: ma-pulse 1.2s ease-in-out infinite; }
  .ma-latest-skeleton-copy span + span { width: 38%; }

  /* Two record tiles, with icon top-right and arrow top-left in RTL. */
  .ma-dashboard-record-grid { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 9px; }
  .ma-dashboard-record-card { position: relative; min-width: 0; min-height: 112px; display: flex; flex-direction: column; align-items: flex-start; justify-content: space-between; gap: 6px; padding: 11px 12px 10px; overflow: hidden; border: 1px solid #E6EEF3; border-radius: 19px; color: inherit; background: #fff; box-shadow: 0 4px 15px rgba(23,59,99,.04); font-family: inherit; text-align: right; cursor: pointer; transition: transform .16s ease,box-shadow .16s ease; }
  .ma-dashboard-record-card:active { transform: scale(.985); box-shadow: 0 2px 8px rgba(23,59,99,.05); }
  .ma-dashboard-record-icon { width: 39px; height: 39px; display: flex; align-items: center; justify-content: center; border-radius: 13px; color: #fff; box-shadow: inset 0 1px 0 rgba(255,255,255,.28),0 3px 8px rgba(23,59,99,.09); }
  .ma-dashboard-record-icon.is-blue { background: linear-gradient(145deg,#8FC6E5,#4C94C7); }
  .ma-dashboard-record-icon.is-navy { background: linear-gradient(145deg,#5F9FC5,#245D83); }
  .ma-dashboard-record-arrow { position: absolute; top: 13px; left: 12px; color: #6C8595; }
  .ma-dashboard-record-copy { min-width: 0; width: 100%; display: flex; flex-direction: column; align-items: flex-start; gap: 3px; }
  .ma-dashboard-record-title { color: #243D4E; font-size: 11px; line-height: 1.4; font-weight: 700; }
  .ma-dashboard-record-subtitle { max-width: 100%; overflow: hidden; color: #84949D; font-size: 9px; line-height: 1.4; font-weight: 500; text-overflow: ellipsis; white-space: nowrap; }

  /* Floating bottom dock: icon-only inactive items, one extended active pill. */
  .ma-bottom-nav {
    position: absolute !important; z-index: 70; left: 50%; right: auto;
    bottom: calc(10px + var(--ma-safe-bottom)); transform: translateX(-50%);
    width: min(calc(100% - 28px),450px); max-width: calc(100% - 28px); min-height: 60px;
    display: flex; align-items: center; justify-content: space-between; gap: 5px;
    padding: 6px 9px; overflow: visible; border: 1px solid rgba(227,237,243,.96);
    border-radius: 24px; background: rgba(255,255,255,.97);
    box-shadow: 0 8px 26px rgba(23,59,99,.10);
    backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
  }
  .ma-nav-item { position: relative; flex: 0 0 44px; width: 44px; min-width: 0; height: 44px; display: flex; align-items: center; justify-content: center; gap: 7px; padding: 0; border: 0; border-radius: 16px; color: #7A8A94; background: transparent; cursor: pointer; transition: background .18s ease,color .18s ease,transform .18s ease; }
  .ma-nav-item:active { transform: scale(.94); }
  .ma-nav-icon-wrapper { position: relative; display: flex; align-items: center; justify-content: center; flex: 0 0 auto; width: 24px; height: 24px; }
  .ma-nav-item.active { flex: 0 0 auto; width: auto; min-width: 84px; padding: 0 12px; color: #173B63; background: #CDE7F5; }
  .ma-nav-item.active .ma-nav-icon-wrapper { color: #173B63; }
  .ma-nav-label { display: none; color: inherit; font-size: 10px; line-height: 1; font-weight: 700; white-space: nowrap; }
  .ma-nav-item.active .ma-nav-label { display: inline; }
  .ma-nav-badge { position: absolute; top: -7px; left: -8px; min-width: 17px; height: 17px; padding: 0 4px; display: flex; align-items: center; justify-content: center; border: 2px solid #fff; border-radius: 10px; color: #fff; background: #397EAD; font-size: 8px; font-weight: 700; box-shadow: 0 2px 6px rgba(23,59,99,.15); }
  .ma-main { padding-bottom: calc(94px + var(--ma-safe-bottom)); }
  .ma-stats-return { align-self: flex-start; min-height: 30px; display: inline-flex; align-items: center; gap: 4px; padding: 3px 1px; border: 0; color: #5F7888; background: transparent; font-family: inherit; font-size: 10px; font-weight: 600; }

  /* Keep the surrounding admin tools in the same brand system. */
  .ma-load-more { border-color: #DDEAF2; color: #2E6F9A; }
  .ma-empty-icon { background: #EAF4FB; color: #397EAD; }
  .ma-settings-action-icon,.ma-settings-group-icon,.ma-sheet-title-badge { color: #245D80; background: #EAF4FB; }
  .ma-sheet-list-item.active { border-color: #8FBFDC; background: #EAF4FB; }
  .ma-sheet-item-icon { color: #397EAD; background: #EAF4FB; }
  .ma-toggle-row.is-on { border-color: #C9E1F0; background: #F0F7FB; }
  .ma-toggle-row.is-on .ma-toggle-icon { background: #397EAD; color: #fff; }
  .ma-btn-primary,.ma-activate-btn,.ma-edit-btn.primary { background: linear-gradient(135deg,#397EAD,#173B63); border-color: #245D80; }
  .ma-btn-primary { box-shadow: 0 4px 12px rgba(23,59,99,.18); }

  @media (max-width: 380px) {
    .ma-topbar.ma-topbar-modern { min-height: 64px; padding-inline: 15px; }
    .ma-main { padding-inline: 14px; padding-bottom: calc(92px + var(--ma-safe-bottom)); }
    .ma-dashboard-tab { gap: 14px; }
    .ma-active-banner.ma-dashboard-hero { min-height: 204px; padding: 16px 14px; }
    .ma-dashboard-hero .ma-active-title { max-width: 58%; font-size: 22px; }
    .ma-dashboard-hero .ma-active-description { max-width: 56%; font-size: 9px; }
    .ma-dashboard-hero .ma-active-meta { max-width: 56%; gap: 4px; font-size: 8px; }
    .ma-dashboard-hero-art { left: -17px; width: 145px; height: 145px; transform-origin: bottom left; }
    .ma-latest-student-card { padding: 11px 10px 9px; }
    .ma-latest-student-top { gap: 6px; }
    .ma-latest-avatar { width: 39px; height: 39px; flex-basis: 39px; }
    .ma-latest-status { max-width: 108px; padding-inline: 6px; font-size: 8px; }
    .ma-latest-student-footer { gap: 8px; }
    .ma-latest-date,.ma-latest-time { font-size: 8.5px; gap: 4px; }
    .ma-latest-chevron { margin-inline-start: auto; }
    .ma-latest-status { max-width: 104px; font-size: 7.8px; }
    .ma-dashboard-record-card { min-height: 104px; padding: 10px; }
    .ma-nav-item { flex-basis: 40px; width: 40px; height: 42px; }
    .ma-nav-item.active { min-width: 80px; padding-inline: 9px; }
    .ma-nav-label { font-size: 9px; }
  }
  @media (min-width: 600px) {
    .ma-dashboard-tab { max-width: 520px; width: 100%; margin-inline: auto; }
  }
  @media (prefers-reduced-motion: reduce) {
    .ma-app *,.ma-app *::before,.ma-app *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
  }

  /* ============================================================
     ELITE MOBILE FINISH — centered brand, Cairo, unified student cards
     and a reference-style floating navigation dock.
  ============================================================ */
  .ma-app {
    direction: rtl;
    font-family: 'Cairo', 'Noto Sans Arabic', -apple-system, BlinkMacSystemFont, sans-serif;
    font-optical-sizing: auto;
    font-synthesis: none;
    letter-spacing: 0;
  }
  .ma-app button,
  .ma-app input,
  .ma-app textarea,
  .ma-app select {
    font-family: inherit;
  }

  /* Exact three-column header: profile on the right, logo centered, refresh left. */
  .ma-topbar.ma-topbar-modern {
    direction: rtl;
    display: grid;
    grid-template-columns: minmax(0, 1fr) 88px minmax(0, 1fr);
    align-items: center;
    column-gap: 7px;
    min-height: 76px;
    padding: calc(12px + var(--ma-safe-top)) 17px 10px;
  }
  .ma-topbar-user {
    grid-column: 1;
    justify-self: start;
    min-width: 0;
    max-width: 100%;
    gap: 9px;
  }
  .ma-topbar-avatar {
    width: 44px;
    height: 44px;
    flex-basis: 44px;
    font-size: 17px;
    font-weight: 800;
  }
  .ma-topbar-user-role {
    font-family: inherit;
    font-size: 10.5px;
    line-height: 1.45;
    font-weight: 600;
  }
  .ma-topbar-user-name {
    max-width: 84px;
    font-family: inherit;
    font-size: 19px;
    line-height: 1.2;
    font-weight: 800;
  }
  .ma-topbar-logo-slot {
    grid-column: 2;
    justify-self: center;
    width: 88px;
    height: 44px;
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: visible;
  }
  .ma-topbar-logo-img {
    display: block;
    width: 82px;
    max-width: 100%;
    height: 40px;
    object-fit: contain;
    object-position: center;
  }
  .ma-topbar-refresh {
    grid-column: 3;
    justify-self: end;
    width: 44px;
    height: 44px;
    flex-basis: 44px;
  }

  /* Keep the dashboard content scrollable without covering the dock. */
  .ma-main {
    padding-bottom: calc(92px + var(--ma-safe-bottom));
  }
  .ma-dashboard-tab {
    min-height: 100%;
    gap: 15px;
    padding-bottom: 3px;
  }
  .ma-dashboard-section-heading h2 {
    font-family: inherit;
    font-size: 16px;
    font-weight: 800;
  }
  .ma-view-all {
    font-family: inherit;
    font-size: 11px;
    font-weight: 700;
    color: #59788C;
  }

  /* The same appointment-style student card is reused in the full list. */
  .ma-latest-student-card {
    padding: 13px 14px 11px;
    border: 1px solid #E6EEF3;
    border-radius: 23px;
    background: #fff;
    box-shadow: 0 6px 19px rgba(23,59,99,.055);
    text-align: right;
  }
  .ma-latest-student-top {
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  .ma-student-identity-button {
    flex: 1 1 auto;
    display: flex;
    align-items: center;
    min-width: 0;
    gap: 10px;
    padding: 0;
    border: 0;
    color: inherit;
    background: transparent;
    text-align: right;
    cursor: pointer;
  }
  .ma-latest-avatar {
    width: 44px;
    height: 44px;
    flex-basis: 44px;
    border: 2px solid #fff;
    color: #245D80;
    background: linear-gradient(145deg,#E2F2FA,#B8DCEE);
    font-family: inherit;
    font-size: 16px;
    font-weight: 800;
  }
  .ma-latest-student-copy { flex: 1 1 auto; min-width: 0; }
  .ma-latest-student-name {
    font-family: inherit;
    font-size: 13px;
    line-height: 1.5;
    font-weight: 800;
  }
  .ma-latest-student-subtitle {
    font-family: inherit;
    font-size: 10px;
    line-height: 1.55;
    font-weight: 600;
  }
  .ma-latest-status {
    max-width: 124px;
    min-height: 25px;
    padding: 5px 9px;
    gap: 5px;
    border-radius: 18px;
    font-family: inherit;
    font-size: 9.5px;
    font-weight: 800;
  }
  .ma-latest-status.is-active {
    color: #246B55;
    background: #E7F5ED;
  }
  .ma-latest-status.is-completed {
    color: #2B6686;
    background: #E7F2F8;
  }
  .ma-latest-status.is-pending {
    color: #8B672C;
    background: #FFF3DC;
  }
  .ma-latest-status.is-neutral {
    color: #657C89;
    background: #EEF3F6;
  }
  .ma-latest-divider {
    margin: 11px 0 9px;
    border-top: 1px dashed #E4EDF2;
  }
  .ma-latest-student-footer {
    min-height: 22px;
    flex-wrap: wrap;
    gap: 8px 12px;
  }
  .ma-latest-date,
  .ma-latest-time {
    color: #6D8290;
    font-family: inherit;
    font-size: 10px;
    line-height: 1.45;
    font-weight: 600;
  }
  .ma-latest-date svg,
  .ma-latest-time svg,
  .ma-latest-chevron { color: #718B9C; }
  .ma-latest-chevron {
    width: 28px;
    height: 26px;
    margin-inline-start: auto;
    padding: 0;
    border: 0;
    border-radius: 9px;
    background: transparent;
    cursor: pointer;
  }
  .ma-student-list-card {
    flex: 0 0 auto;
    width: 100%;
    margin: 0;
    animation: ma-card-in .22s ease both;
  }
  .ma-student-card-footer-actions {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-inline-start: auto;
  }
  .ma-student-inline-action {
    min-height: 29px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    padding: 0 10px;
    border: 1px solid transparent;
    border-radius: 18px;
    font-family: inherit;
    font-size: 9px;
    font-weight: 800;
    white-space: nowrap;
    cursor: pointer;
    transition: transform .16s ease, background .16s ease;
  }
  .ma-student-inline-action:active { transform: scale(.96); }
  .ma-student-inline-action.is-primary {
    color: #245D80;
    background: #E6F2F9;
    border-color: #D7E9F4;
  }
  .ma-student-inline-action.is-danger {
    color: #A84F4B;
    background: #FFF0EE;
    border-color: #F7DFDC;
  }
  .ma-student-inline-action.is-secondary {
    color: #3E7195;
    background: #EDF5FA;
    border-color: #DDEBF4;
  }
  .ma-student-inline-action:disabled { opacity: .48; cursor: not-allowed; }
  .ma-student-menu-button {
    width: 28px;
    height: 28px;
    display: inline-grid;
    place-items: center;
    padding: 0;
    border: 0;
    border-radius: 50%;
    color: #78909F;
    background: #F1F6F9;
    cursor: pointer;
  }
  .ma-latest-skeleton {
    display: flex;
    align-items: center;
    min-height: 92px;
  }

  /* Records grow into the remaining dashboard space instead of leaving a dead zone. */
  .ma-dashboard-records-section {
    flex: 1 0 auto;
    display: flex;
    flex-direction: column;
    min-height: 0;
    gap: 10px;
  }
  .ma-dashboard-record-grid {
    flex: 1 1 auto;
    min-height: 166px;
    grid-template-columns: repeat(2,minmax(0,1fr));
    grid-template-rows: minmax(154px,1fr);
    align-items: stretch;
    gap: 11px;
  }
  .ma-dashboard-record-card {
    width: 100%;
    height: 100%;
    min-height: 154px;
    padding: 15px 14px 14px;
    border: 1px solid #E5EEF4;
    border-radius: 23px;
    box-shadow: 0 5px 18px rgba(23,59,99,.045);
  }
  .ma-dashboard-record-icon {
    width: 45px;
    height: 45px;
    border-radius: 15px;
  }
  .ma-dashboard-record-arrow { top: 16px; left: 14px; }
  .ma-dashboard-record-copy { gap: 5px; }
  .ma-dashboard-record-title {
    color: #203D50;
    font-family: inherit;
    font-size: 13px;
    line-height: 1.5;
    font-weight: 800;
  }
  .ma-dashboard-record-subtitle {
    color: #82939D;
    font-family: inherit;
    font-size: 10px;
    line-height: 1.5;
    font-weight: 600;
    white-space: normal;
  }

  /* Native-like floating dock: rounded container, outline icons, active pill. */
  .ma-bottom-nav {
    position: absolute !important;
    z-index: 70;
    left: 50%;
    right: auto;
    bottom: calc(10px + var(--ma-safe-bottom));
    transform: translateX(-50%);
    width: min(calc(100% - 28px), 500px);
    max-width: calc(100% - 28px);
    min-height: 68px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 5px;
    padding: 7px 9px;
    overflow: visible;
    border: 1px solid rgba(227,237,243,.96);
    border-radius: 34px;
    background: rgba(255,255,255,.97);
    box-shadow: 0 8px 27px rgba(23,59,99,.105);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
  }
  .ma-nav-item {
    position: relative;
    flex: 0 0 50px;
    width: 50px;
    min-width: 50px;
    height: 50px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 0;
    border: 0;
    border-radius: 22px;
    color: #7D8D96;
    background: transparent;
  }
  .ma-nav-item.active {
    flex: 0 0 auto;
    width: auto;
    min-width: 112px;
    max-width: 150px;
    padding: 0 15px;
    color: #173B63;
    background: #CBE8F5;
  }
  .ma-nav-icon-wrapper {
    width: 27px;
    height: 27px;
  }
  .ma-nav-icon-wrapper svg {
    width: 25px;
    height: 25px;
    stroke-width: 1.9;
  }
  .ma-nav-item.active .ma-nav-icon-wrapper svg { stroke-width: 2.15; }
  .ma-nav-item.active .ma-nav-icon-wrapper { color: #173B63; }
  .ma-nav-label {
    display: none;
    font-family: inherit;
    font-size: 11px;
    line-height: 1.2;
    font-weight: 800;
  }
  .ma-nav-item.active .ma-nav-label { display: inline; }
  .ma-nav-badge {
    top: -6px;
    left: -7px;
    min-width: 18px;
    height: 18px;
    border: 2px solid #fff;
    color: #fff;
    background: #397EAD;
    font-size: 8px;
  }

  @media (max-width: 380px) {
    .ma-topbar.ma-topbar-modern {
      grid-template-columns: minmax(0,1fr) 72px minmax(0,1fr);
      min-height: 70px;
      padding-inline: 13px;
      column-gap: 4px;
    }
    .ma-topbar-logo-slot { width: 72px; }
    .ma-topbar-logo-img { width: 68px; height: 36px; }
    .ma-topbar-user { gap: 7px; }
    .ma-topbar-avatar { width: 40px; height: 40px; flex-basis: 40px; }
    .ma-topbar-user-name { max-width: 78px; font-size: 17px; }
    .ma-topbar-refresh { width: 40px; height: 40px; }
    .ma-main { padding-inline: 14px; padding-bottom: calc(91px + var(--ma-safe-bottom)); }
    .ma-latest-student-card { padding: 11px 10px 9px; }
    .ma-latest-student-top { gap: 6px; }
    .ma-latest-avatar { width: 39px; height: 39px; flex-basis: 39px; }
    .ma-latest-status { max-width: 105px; padding-inline: 7px; font-size: 8.5px; }
    .ma-latest-student-footer { gap: 7px; }
    .ma-latest-date,.ma-latest-time { font-size: 9px; gap: 4px; }
    .ma-student-inline-action { min-height: 27px; padding-inline: 8px; font-size: 8.5px; }
    .ma-student-menu-button { width: 26px; height: 26px; }
    .ma-dashboard-record-grid { min-height: 148px; grid-template-rows: minmax(145px,1fr); gap: 8px; }
    .ma-dashboard-record-card { min-height: 145px; padding: 12px 10px; }
    .ma-dashboard-record-icon { width: 41px; height: 41px; }
    .ma-dashboard-record-title { font-size: 11.5px; }
    .ma-dashboard-record-subtitle { font-size: 9px; }
    .ma-bottom-nav { width: calc(100% - 24px); min-height: 64px; padding: 6px 7px; gap: 3px; }
    .ma-nav-item { flex-basis: 43px; width: 43px; min-width: 43px; height: 48px; }
    .ma-nav-item.active { min-width: 100px; padding-inline: 10px; }
    .ma-nav-label { font-size: 10px; }
  }



  /* ============================================================
     FINAL UI REFINEMENT — consistent spacing, hierarchy and surfaces
     Presentation only: data flow and admin actions remain unchanged.
  ============================================================ */
  .ma-app {
    --ma-bg: #F3F7FA;
    --ma-surface: #FFFFFF;
    --ma-text: #183247;
    --ma-text-secondary: #637D8E;
    --ma-text-muted: #8FA1AD;
    --ma-border: #E2EBF1;
    --ma-border-light: #EDF3F6;
    --ma-primary: #397EAD;
    --ma-primary-dark: #173B63;
    --ma-primary-light: #EAF4FB;
    --ma-success: #2F8968;
    --ma-success-light: #E9F5EF;
    background: var(--ma-bg);
    color: var(--ma-text);
  }

  .ma-app,
  .ma-app button,
  .ma-app input,
  .ma-app textarea,
  .ma-app select {
    font-family: 'Cairo', 'Noto Sans Arabic', -apple-system, BlinkMacSystemFont, sans-serif;
  }

  .ma-app button:focus-visible,
  .ma-app input:focus-visible,
  .ma-app textarea:focus-visible,
  .ma-app select:focus-visible {
    outline: 3px solid rgba(57,126,173,.24);
    outline-offset: 2px;
  }

  .ma-topbar.ma-topbar-modern {
    display: grid;
    grid-template-columns: minmax(0,1fr) 88px minmax(0,1fr);
    align-items: center;
    column-gap: 10px;
    min-height: 74px;
    padding: calc(10px + var(--ma-safe-top)) 18px 10px;
    border-bottom: 1px solid rgba(222,233,240,.78);
    background: rgba(246,249,251,.97);
    box-shadow: 0 3px 14px rgba(23,59,99,.025);
  }
  .ma-topbar-user {
    grid-column: 1;
    justify-self: start;
    max-width: 100%;
    gap: 9px;
  }
  .ma-topbar-avatar {
    width: 41px;
    height: 41px;
    flex-basis: 41px;
    border: 2px solid #FFFFFF;
    background: linear-gradient(145deg,#8CC3E0,#397EAD 72%,#245D80);
    box-shadow: 0 3px 9px rgba(39,105,148,.15);
    font-size: 16px;
  }
  .ma-topbar-user-role {
    color: #8295A2;
    font-size: 10px;
    line-height: 1.4;
    font-weight: 600;
  }
  .ma-topbar-user-name {
    max-width: 112px;
    color: #1B3548;
    font-size: 16px;
    line-height: 1.35;
    font-weight: 800;
    letter-spacing: 0;
  }
  .ma-topbar-logo-slot {
    grid-column: 2;
    justify-self: center;
    width: 88px;
    height: 46px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .ma-topbar-logo-img {
    width: 84px;
    max-width: 100%;
    height: 43px;
    object-fit: contain;
    object-position: center;
  }
  .ma-topbar-refresh {
    grid-column: 3;
    justify-self: end;
    width: 41px;
    height: 41px;
    display: grid;
    place-items: center;
    border: 1px solid #E3ECF1;
    border-radius: 14px;
    color: #386E91;
    background: #FFFFFF;
    box-shadow: 0 3px 10px rgba(23,59,99,.045);
  }
  .ma-topbar-refresh::after { display: none; }
  .ma-topbar-refresh svg { width: 18px; height: 18px; stroke-width: 2; }

  .ma-main {
    flex: 1 1 auto;
    min-height: 0;
    padding: 15px 18px calc(104px + var(--ma-safe-bottom));
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior-y: contain;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
  }
  .ma-main::-webkit-scrollbar { display: none; }
  .ma-tab { gap: 17px; }
  .ma-dashboard-tab {
    width: 100%;
    min-height: 100%;
    display: flex;
    flex-direction: column;
    gap: 17px;
    padding-bottom: 6px;
  }

  .ma-active-banner.ma-dashboard-hero {
    min-height: 204px;
    padding: 19px 20px;
    border: 1px solid rgba(255,255,255,.64);
    border-radius: 25px;
    background: linear-gradient(118deg,#DCEEF8 0%,#B9DDED 54%,#91C5E0 100%);
    box-shadow: 0 8px 22px rgba(39,105,148,.105);
  }
  .ma-dashboard-hero::before {
    width: 205px;
    height: 205px;
    left: -78px;
    top: 34px;
    background: rgba(255,255,255,.19);
  }
  .ma-dashboard-hero::after {
    width: 145px;
    height: 145px;
    left: 42px;
    top: -82px;
    background: rgba(255,255,255,.17);
  }
  .ma-dashboard-hero .ma-active-body {
    width: 61%;
    align-items: flex-start;
  }
  .ma-dashboard-hero .ma-active-label {
    margin: 0 0 10px;
    padding: 5px 9px;
    border: 1px solid rgba(255,255,255,.58);
    border-radius: 20px;
    color: #315E79;
    background: rgba(255,255,255,.46);
    font-size: 10px;
    line-height: 1.2;
    font-weight: 800;
  }
  .ma-dashboard-hero .ma-live-dot {
    width: 7px;
    height: 7px;
    background: #318D70;
    box-shadow: 0 0 0 3px rgba(49,141,112,.12);
  }
  .ma-dashboard-hero .ma-active-title {
    max-width: 100%;
    margin: 0 0 5px;
    color: #183D59;
    font-size: clamp(22px,5.8vw,28px);
    line-height: 1.25;
    font-weight: 900;
    letter-spacing: -.35px;
  }
  .ma-dashboard-hero .ma-active-description {
    max-width: 100%;
    min-height: 0;
    margin: 0 0 8px;
    color: #476B82;
    font-size: 10.5px;
    line-height: 1.65;
    font-weight: 600;
  }
  .ma-dashboard-hero .ma-active-meta {
    max-width: 100%;
    margin: 0 0 11px;
    gap: 6px;
    color: #315E79;
    font-size: 9.5px;
    line-height: 1.4;
    font-weight: 800;
  }
  .ma-dashboard-hero .ma-active-meta span {
    gap: 5px;
    padding: 4px 8px;
    border: 1px solid rgba(255,255,255,.48);
    border-radius: 20px;
    background: rgba(255,255,255,.34);
  }
  .ma-dashboard-hero .ma-active-meta svg { width: 14px; height: 14px; }
  .ma-dashboard-hero .ma-hero-cta {
    min-height: 36px;
    padding: 0 13px;
    border: 1px solid rgba(255,255,255,.14);
    border-radius: 12px;
    color: #FFFFFF;
    background: #1E4D6C;
    box-shadow: 0 4px 10px rgba(25,66,94,.14);
    font-size: 10px;
    font-weight: 800;
  }
  .ma-dashboard-hero .ma-hero-cta svg { width: 15px; height: 15px; }
  .ma-dashboard-hero-art {
    left: -5px;
    bottom: -5px;
    width: clamp(138px,43%,170px);
    height: auto;
    aspect-ratio: 1 / 1;
    opacity: .96;
  }
  .ma-dashboard-hero .ma-dashboard-active-test {
    max-width: 100%;
    margin-top: 8px;
    color: #2C6482;
    font-size: 9px;
    font-weight: 800;
  }

  .ma-dashboard-section {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .ma-dashboard-section-heading {
    min-height: 26px;
    padding: 0 2px;
    gap: 12px;
  }
  .ma-dashboard-section-heading h2 {
    color: #1D3A50;
    font-size: 14px;
    line-height: 1.45;
    font-weight: 900;
    letter-spacing: 0;
  }
  .ma-view-all {
    min-height: 28px;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 0 3px;
    color: #527D98;
    font-size: 10px;
    font-weight: 800;
  }
  .ma-view-all svg { width: 14px; height: 14px; }

  .ma-latest-student-card {
    width: 100%;
    min-width: 0;
    padding: 14px 15px 11px;
    border: 1px solid #E2EBF1;
    border-radius: 20px;
    color: inherit;
    background: #FFFFFF;
    box-shadow: 0 5px 16px rgba(23,59,99,.045);
    text-align: right;
  }
  .ma-latest-student-top { gap: 10px; }
  .ma-student-identity-button { gap: 10px; }
  .ma-latest-avatar {
    width: 43px;
    height: 43px;
    flex-basis: 43px;
    border: 2px solid #FFFFFF;
    color: #245D80;
    background: linear-gradient(145deg,#E3F1F8,#C3DFEF);
    box-shadow: 0 2px 7px rgba(57,126,173,.10);
    font-size: 15px;
    font-weight: 900;
  }
  .ma-latest-student-copy { gap: 3px; }
  .ma-latest-student-name {
    color: #1D3B50;
    font-size: 12.5px;
    line-height: 1.45;
    font-weight: 900;
  }
  .ma-latest-student-subtitle {
    color: #758B99;
    font-size: 9.5px;
    line-height: 1.55;
    font-weight: 600;
  }
  .ma-latest-status {
    max-width: 122px;
    min-height: 25px;
    padding: 5px 8px;
    gap: 5px;
    border: 1px solid transparent;
    border-radius: 9px;
    font-size: 9px;
    line-height: 1.2;
    font-weight: 800;
  }
  .ma-latest-status svg { width: 13px; height: 13px; }
  .ma-latest-status.is-active { color: #287257; background: #EAF6F0; border-color: #D8EEE3; }
  .ma-latest-status.is-completed { color: #2E6B8A; background: #EAF3F8; border-color: #DCEBF3; }
  .ma-latest-status.is-pending { color: #8B672C; background: #FFF5E4; border-color: #F4E8CC; }
  .ma-latest-status.is-neutral { color: #637B8A; background: #F0F4F6; border-color: #E7EDF0; }
  .ma-latest-divider { margin: 10px 0 8px; border-top: 1px solid #EDF2F5; }
  .ma-latest-student-footer { min-height: 24px; flex-wrap: wrap; gap: 8px 13px; }
  .ma-latest-date,
  .ma-latest-time {
    color: #6D8493;
    font-size: 9.5px;
    line-height: 1.4;
    font-weight: 700;
  }
  .ma-latest-date svg,
  .ma-latest-time svg { width: 14px; height: 14px; color: #7893A4; }
  .ma-latest-chevron { color: #577C94; }

  .ma-dashboard-empty {
    min-height: 82px;
    padding: 14px;
    border: 1px dashed #D7E5ED;
    border-radius: 18px;
    background: rgba(255,255,255,.78);
  }
  .ma-dashboard-empty-icon { border-radius: 12px; }
  .ma-dashboard-empty strong { color: #28485D; font-size: 11px; font-weight: 800; }
  .ma-dashboard-empty span { color: #7C909D; font-size: 10px; }

  .ma-dashboard-records-section {
    flex: 1 0 auto;
    min-height: 0;
    gap: 10px;
  }
  .ma-dashboard-record-grid {
    flex: 1 1 auto;
    min-height: 176px;
    grid-template-columns: repeat(2,minmax(0,1fr));
    grid-template-rows: minmax(176px,1fr);
    align-items: stretch;
    gap: 10px;
  }
  .ma-dashboard-record-card {
    position: relative;
    width: 100%;
    height: 100%;
    min-height: 176px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    padding: 15px 14px 14px;
    border: 1px solid #E0EAF0;
    border-radius: 20px;
    color: inherit;
    background: linear-gradient(155deg,#FFFFFF 0%,#F9FCFE 100%);
    box-shadow: 0 5px 16px rgba(23,59,99,.045);
    text-align: right;
    transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease;
  }
  .ma-dashboard-record-card:active {
    transform: translateY(1px) scale(.99);
    border-color: #C9DFEC;
    box-shadow: 0 2px 8px rgba(23,59,99,.05);
  }
  .ma-dashboard-record-icon {
    width: 43px;
    height: 43px;
    border-radius: 14px;
    box-shadow: none;
  }
  .ma-dashboard-record-icon svg { width: 20px; height: 20px; stroke-width: 1.9; }
  .ma-dashboard-record-icon.is-blue { color: #FFFFFF; background: linear-gradient(145deg,#75B6D9,#397EAD); }
  .ma-dashboard-record-icon.is-navy { color: #FFFFFF; background: linear-gradient(145deg,#4E8DB4,#245D80); }
  .ma-dashboard-record-arrow {
    top: 16px;
    left: 14px;
    width: 30px;
    height: 30px;
    padding: 7px;
    border: 1px solid #E5EEF3;
    border-radius: 10px;
    color: #6D8798;
    background: #FFFFFF;
  }
  .ma-dashboard-record-copy {
    width: 100%;
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  .ma-dashboard-record-title {
    color: #234258;
    font-size: 12px;
    line-height: 1.45;
    font-weight: 900;
  }
  .ma-dashboard-record-value-row {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 5px 7px;
    direction: rtl;
  }
  .ma-dashboard-record-value {
    color: #1F5578;
    font-size: 24px;
    line-height: 1;
    font-weight: 900;
    font-variant-numeric: tabular-nums;
  }
  .ma-dashboard-record-subtitle {
    max-width: 100%;
    color: #8497A3;
    font-size: 9.5px;
    line-height: 1.5;
    font-weight: 700;
    white-space: normal;
  }

  .ma-bottom-nav {
    left: 50%;
    right: auto;
    bottom: calc(10px + var(--ma-safe-bottom));
    width: min(calc(100% - 28px),500px);
    max-width: calc(100% - 28px);
    min-height: 66px;
    gap: 6px;
    padding: 7px 9px;
    border: 1px solid rgba(222,234,241,.96);
    border-radius: 24px;
    background: rgba(255,255,255,.97);
    box-shadow: 0 8px 25px rgba(23,59,99,.10);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
  }
  .ma-nav-item {
    flex: 1 1 0;
    width: auto;
    min-width: 0;
    height: 50px;
    gap: 7px;
    border-radius: 16px;
    color: #80919B;
  }
  .ma-nav-item.active {
    flex: 1.45 1 0;
    width: auto;
    min-width: 0;
    max-width: none;
    padding: 0 10px;
    color: #174666;
    background: #E1F0F8;
  }
  .ma-nav-icon-wrapper { width: 25px; height: 25px; }
  .ma-nav-icon-wrapper svg { width: 22px; height: 22px; stroke-width: 1.9; }
  .ma-nav-item.active .ma-nav-icon-wrapper svg { stroke-width: 2.1; }
  .ma-nav-label { font-size: 10px; font-weight: 900; }
  .ma-nav-badge {
    top: -5px;
    left: -6px;
    min-width: 17px;
    height: 17px;
    border: 2px solid #FFFFFF;
    background: #397EAD;
    font-size: 8px;
  }

  /* Student list: clear hierarchy and controls that share the same visual rhythm. */
  .ma-stats-hero { gap: 10px; }
  .ma-stats-hero-item {
    min-height: 78px;
    display: flex;
    align-items: center;
    gap: 11px;
    padding: 12px 13px;
    border: 1px solid #E2EBF1;
    border-radius: 18px;
    box-shadow: 0 4px 13px rgba(23,59,99,.035);
  }
  .ma-stats-hero-icon {
    width: 38px;
    height: 38px;
    padding: 9px;
    border-radius: 12px;
  }
  .ma-stats-hero-icon.blue { color: #397EAD; background: #EAF4FB; }
  .ma-stats-hero-icon.green { color: #328667; background: #EAF6F0; }
  .ma-stats-hero-value { color: #1D3B50; font-size: 21px; font-weight: 900; }
  .ma-stats-hero-label { color: #758B98; font-size: 9.5px; font-weight: 700; }
  .ma-section-kicker { color: #8196A3; font-size: 9.5px; font-weight: 800; }
  .ma-section-title { color: #1D3B50; font-size: 19px; font-weight: 900; }
  .ma-section-subtitle { color: #788E9C; font-size: 10.5px; }
  .ma-search-input {
    height: 48px;
    padding-inline: 44px 42px;
    border: 1px solid #E0EAF0;
    border-radius: 15px;
    color: #203E52;
    background: #FFFFFF;
    box-shadow: 0 3px 12px rgba(23,59,99,.035);
    font-size: 12px;
    font-weight: 600;
  }
  .ma-search-icon { color: #8298A6; width: 17px; height: 17px; }
  .ma-search-clear {
    position: absolute;
    z-index: 2;
    top: 50%;
    left: 9px;
    right: auto;
    width: 29px;
    height: 29px;
    display: grid;
    place-items: center;
    padding: 0;
    transform: translateY(-50%);
    border: 1px solid #E8EEF2;
    border-radius: 9px;
    color: #718897;
    background: #F5F8FA;
  }
  .ma-search-input::placeholder { color: #98A9B3; }
  .ma-sort-filter-bar { gap: 9px; }
  .ma-sf-btn {
    min-height: 42px;
    gap: 7px;
    padding: 8px 11px;
    border: 1px solid #E1EAF0;
    border-radius: 13px;
    color: #59778B;
    background: #FFFFFF;
    font-size: 10px;
  }
  .ma-sf-btn > svg { width: 16px; height: 16px; }
  .ma-sf-btn.active { color: #245D80; border-color: #C5DFED; background: #F2F8FB; }
  .ma-actions-row { gap: 9px; }
  .ma-action-btn {
    min-height: 43px;
    gap: 7px;
    padding: 8px 10px;
    border: 1px solid #DDE9F0;
    border-radius: 13px;
    color: #2E6488;
    background: #FFFFFF;
    font-size: 10px;
    font-weight: 800;
  }
  .ma-action-btn svg { width: 16px; height: 16px; flex: 0 0 auto; }
  .ma-action-btn:disabled { opacity: .48; }
  .ma-list-heading { margin-top: 2px; padding: 2px 2px 0; }
  .ma-list-heading-title { color: #1D3B50; font-size: 14px; font-weight: 900; }
  .ma-list-heading-sub { color: #8295A1; font-size: 9.5px; font-weight: 600; }
  .ma-list-count {
    padding: 5px 9px;
    border: 1px solid #DDEEE5;
    border-radius: 10px;
    color: #2F7B5E;
    background: #EFF8F3;
    font-size: 9.5px;
    font-weight: 800;
  }
  .ma-student-list-card {
    border-color: #E2EBF1;
    border-radius: 18px;
    box-shadow: 0 3px 12px rgba(23,59,99,.035);
  }
  .ma-student-inline-action {
    min-height: 30px;
    padding-inline: 10px;
    border-radius: 10px;
    font-size: 9.5px;
  }
  .ma-student-inline-action svg { width: 13px; height: 13px; }
  .ma-student-menu-button { border-radius: 10px; }

  @media (max-width: 380px) {
    .ma-topbar.ma-topbar-modern {
      grid-template-columns: minmax(0,1fr) 72px minmax(0,1fr);
      min-height: 68px;
      padding-inline: 13px;
      column-gap: 5px;
    }
    .ma-topbar-logo-slot { width: 72px; }
    .ma-topbar-logo-img { width: 69px; height: 37px; }
    .ma-topbar-user { gap: 7px; }
    .ma-topbar-avatar { width: 38px; height: 38px; flex-basis: 38px; }
    .ma-topbar-user-name { max-width: 84px; font-size: 14px; }
    .ma-topbar-refresh { width: 38px; height: 38px; }
    .ma-main { padding: 12px 13px calc(98px + var(--ma-safe-bottom)); }
    .ma-dashboard-tab { gap: 14px; }
    .ma-active-banner.ma-dashboard-hero { min-height: 192px; padding: 16px 14px; }
    .ma-dashboard-hero .ma-active-body { width: 59%; }
    .ma-dashboard-hero .ma-active-title { font-size: 21px; }
    .ma-dashboard-hero .ma-active-description { font-size: 9.5px; }
    .ma-dashboard-hero-art { left: -13px; width: 42%; }
    .ma-latest-student-card { padding: 12px 11px 10px; }
    .ma-latest-student-top { gap: 7px; }
    .ma-latest-avatar { width: 39px; height: 39px; flex-basis: 39px; }
    .ma-latest-status { max-width: 105px; padding-inline: 6px; font-size: 8px; }
    .ma-latest-date,.ma-latest-time { font-size: 9px; gap: 4px; }
    .ma-dashboard-record-grid { min-height: 158px; grid-template-rows: minmax(158px,1fr); gap: 8px; }
    .ma-dashboard-record-card { min-height: 158px; padding: 12px 10px; }
    .ma-dashboard-record-icon { width: 40px; height: 40px; }
    .ma-dashboard-record-arrow { top: 12px; left: 10px; width: 27px; height: 27px; padding: 6px; }
    .ma-dashboard-record-title { font-size: 11px; }
    .ma-dashboard-record-value { font-size: 21px; }
    .ma-dashboard-record-subtitle { font-size: 9px; }
    .ma-bottom-nav { width: calc(100% - 24px); min-height: 62px; padding: 6px 7px; gap: 3px; }
    .ma-nav-item { height: 47px; gap: 5px; }
    .ma-nav-item.active { padding-inline: 6px; }
    .ma-nav-label { font-size: 9px; }
    .ma-stats-hero-item { min-height: 74px; padding: 10px; gap: 8px; }
    .ma-stats-hero-icon { width: 34px; height: 34px; padding: 8px; }
    .ma-action-btn { font-size: 9px; gap: 5px; padding-inline: 7px; }
  }

  @media (min-width: 600px) {
    .ma-main { padding-inline: 24px; }
    .ma-dashboard-tab { max-width: 540px; margin-inline: auto; }
  }


  /* ============================================================
     ELITE ADMIN EXPERIENCE — final reference-led polish
     Clear controls, bold record tiles, purposeful student actions,
     and a calmer settings experience. No business logic changes.
  ============================================================ */
  .ma-app {
    --ma-ink: #1B3447;
    --ma-muted: #7F929F;
    --ma-line: #E5EDF2;
    --ma-blue: #397EAD;
    --ma-blue-soft: #EAF4FB;
    --ma-mint: #4C9B79;
    --ma-mint-soft: #EAF6EF;
    background: #F4F7F8;
  }

  /* The admin/student hero has a student identity illustration, not a paper checklist. */
  .ma-active-banner.ma-dashboard-hero {
    min-height: 205px;
    padding: 19px 19px 18px;
    border: 1px solid rgba(255,255,255,.72);
    border-radius: 25px;
    background: linear-gradient(118deg,#D9EFFA 0%,#B7DDF1 53%,#8BC4E5 100%);
    box-shadow: 0 9px 24px rgba(57,126,173,.12);
  }
  .ma-dashboard-hero .ma-active-body { width: 61%; }
  .ma-dashboard-hero .ma-active-title {
    max-width: 100%;
    color: #173B59;
    font-size: clamp(23px,6vw,29px);
    line-height: 1.2;
    font-weight: 900;
    letter-spacing: -.45px;
  }
  .ma-dashboard-hero .ma-active-description {
    max-width: 100%;
    color: #426B84;
    font-size: 10.5px;
    line-height: 1.65;
    font-weight: 600;
  }
  .ma-dashboard-hero .ma-active-label {
    padding: 5px 9px;
    border: 1px solid rgba(255,255,255,.65);
    border-radius: 20px;
    color: #2D607F;
    background: rgba(255,255,255,.46);
    font-size: 9.5px;
    font-weight: 800;
  }
  .ma-dashboard-hero .ma-active-meta span {
    padding: 4px 8px;
    border: 1px solid rgba(255,255,255,.5);
    border-radius: 20px;
    color: #285B7C;
    background: rgba(255,255,255,.35);
  }
  .ma-dashboard-hero .ma-hero-cta {
    min-height: 36px;
    border-radius: 12px;
    background: #183D5A;
    font-size: 10px;
    font-weight: 800;
  }
  .ma-dashboard-hero-art {
    left: -5px;
    bottom: -5px;
    width: clamp(145px,44%,176px);
    aspect-ratio: 230 / 205;
    height: auto;
    opacity: 1;
  }
  .ma-education-illustration { width: 100%; height: 100%; overflow: visible; }

  /* Record tiles: the complete tile becomes the colored visual, with a large free icon. */
  .ma-dashboard-record-grid {
    display: grid;
    grid-template-columns: repeat(2,minmax(0,1fr));
    grid-template-rows: minmax(160px,1fr);
    align-items: stretch;
    gap: 11px;
    min-height: 160px;
  }
  .ma-dashboard-record-card {
    position: relative;
    min-width: 0;
    min-height: 160px;
    height: 100%;
    padding: 14px 14px 13px;
    overflow: hidden;
    isolation: isolate;
    border: 1px solid transparent;
    border-radius: 22px;
    text-align: right;
    box-shadow: 0 6px 18px rgba(27,62,83,.07);
  }
  .ma-dashboard-record-card::before,
  .ma-dashboard-record-card::after {
    content: '';
    position: absolute;
    z-index: -1;
    border-radius: 50%;
    pointer-events: none;
  }
  .ma-dashboard-record-card::before {
    width: 150px;
    height: 150px;
    top: -68px;
    right: -50px;
    background: rgba(255,255,255,.34);
  }
  .ma-dashboard-record-card::after {
    width: 95px;
    height: 95px;
    bottom: -53px;
    left: -30px;
    background: rgba(255,255,255,.22);
  }
  .ma-dashboard-record-card.is-blue {
    border-color: #D3E9F5;
    background: linear-gradient(145deg,#E7F5FC 0%,#C9E6F5 100%);
  }
  .ma-dashboard-record-card.is-green {
    border-color: #D7EDE1;
    background: linear-gradient(145deg,#EAF7F0 0%,#D0EBDD 100%);
  }
  .ma-dashboard-record-card:active {
    transform: translateY(1px) scale(.985);
    box-shadow: 0 3px 10px rgba(27,62,83,.06);
  }
  .ma-dashboard-record-icon {
    position: absolute;
    top: 8px;
    right: 9px;
    z-index: 0;
    width: 88px;
    height: 88px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
    opacity: .32;
    pointer-events: none;
  }
  .ma-dashboard-record-icon svg { width: 72px; height: 72px; stroke-width: 1.45; }
  .ma-dashboard-record-icon.is-blue { color: #397EAD; background: transparent; }
  .ma-dashboard-record-icon.is-green { color: #378866; background: transparent; }
  .ma-dashboard-record-arrow {
    z-index: 2;
    top: 12px;
    left: 12px;
    width: 28px;
    height: 28px;
    padding: 6px;
    border: 1px solid rgba(255,255,255,.68);
    border-radius: 10px;
    color: #52788F;
    background: rgba(255,255,255,.38);
  }
  .ma-dashboard-record-copy {
    position: relative;
    z-index: 1;
    width: 100%;
    min-width: 0;
    margin-top: auto;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 7px;
  }
  .ma-dashboard-record-title {
    color: #20445C;
    font-size: 12px;
    line-height: 1.45;
    font-weight: 900;
  }
  .ma-dashboard-record-value-row { align-items: baseline; gap: 5px 7px; }
  .ma-dashboard-record-value {
    color: #173F5B;
    font-size: 25px;
    line-height: 1;
    font-weight: 900;
    font-variant-numeric: tabular-nums;
  }
  .ma-dashboard-record-subtitle {
    color: #567789;
    font-size: 9.5px;
    line-height: 1.45;
    font-weight: 700;
  }

  /* Equal-width paired controls; icons and labels no longer collide or compress. */
  .ma-sort-filter-bar,
  .ma-actions-row {
    display: grid;
    grid-template-columns: repeat(2,minmax(0,1fr));
    align-items: stretch;
    gap: 10px;
    width: 100%;
    min-width: 0;
  }
  .ma-sf-btn,
  .ma-action-btn {
    width: 100%;
    min-width: 0;
    min-height: 46px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 8px 10px;
    border: 1px solid #DFE9EF;
    border-radius: 14px;
    color: #315F7B;
    background: #FFFFFF;
    font-family: inherit;
    font-size: 10px;
    line-height: 1.35;
    font-weight: 800;
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
  }
  .ma-sf-btn > svg,
  .ma-action-btn > svg {
    flex: 0 0 16px;
    width: 16px;
    height: 16px;
  }
  .ma-sf-btn > span,
  .ma-action-btn > span {
    min-width: 0;
    flex: 0 1 auto;
    line-height: 1.35;
  }
  .ma-sf-value {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding-inline-start: 5px;
    border-inline-start: 1px solid #E6EEF3;
    color: #77909F;
    font-size: 9px;
    font-weight: 700;
  }
  .ma-sf-value svg { flex: 0 0 12px; }
  .ma-sf-btn.active { border-color: #BFDCEB; color: #245D80; background: #F0F7FB; }
  .ma-action-btn { color: #315F7B; background: #FFFFFF; }
  .ma-action-btn:active:not(:disabled),
  .ma-sf-btn:active { transform: scale(.985); background: #F1F7FA; }
  .ma-action-btn:disabled { opacity: .48; cursor: not-allowed; }

  /* In list rows, actions finish with the same directional affordance as the latest card. */
  .ma-student-card-footer-actions { gap: 8px; }
  .ma-student-menu-button {
    width: 30px;
    height: 30px;
    flex: 0 0 30px;
    display: inline-grid;
    place-items: center;
    border: 1px solid #E2EBF0;
    border-radius: 10px;
    color: #5F8197;
    background: #F7FAFC;
    transition: transform .16s ease, background .16s ease;
  }
  .ma-student-menu-button:active { transform: scale(.94); background: #EAF4FB; }
  .ma-student-menu-button svg { width: 19px; height: 19px; }
  .ma-student-inline-action { gap: 7px; padding-inline: 11px; }

  /* Student actions sheet: identity first, quick edit actions second, destructive action last. */
  .ma-student-action-profile {
    display: flex;
    align-items: center;
    gap: 11px;
    min-width: 0;
    padding: 13px;
    border: 1px solid #E1EBF1;
    border-radius: 18px;
    background: linear-gradient(125deg,#F4FAFD,#FFFFFF);
  }
  .ma-student-action-avatar {
    width: 48px;
    height: 48px;
    flex: 0 0 48px;
    display: grid;
    place-items: center;
    border: 2px solid #FFFFFF;
    border-radius: 15px;
    color: #245D80;
    background: linear-gradient(145deg,#DCEFF8,#B8DCEC);
    box-shadow: 0 3px 9px rgba(57,126,173,.10);
    font-size: 18px;
    font-weight: 900;
  }
  .ma-student-action-identity { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .ma-student-action-identity strong { overflow: hidden; color: #1D3B50; font-size: 12px; line-height: 1.5; font-weight: 900; text-overflow: ellipsis; white-space: nowrap; }
  .ma-student-action-identity small { color: #879AA6; font-size: 9px; line-height: 1.4; font-weight: 600; direction: ltr; text-align: right; }
  .ma-student-action-status { flex: 0 0 auto; padding: 5px 8px; border-radius: 9px; font-size: 8.5px; line-height: 1.3; font-weight: 800; white-space: nowrap; }
  .ma-student-action-status.is-active { color: #287257; background: #EAF6F0; }
  .ma-student-action-status.is-completed { color: #2E6B8A; background: #EAF3F8; }
  .ma-student-action-status.is-neutral { color: #70828D; background: #F0F4F6; }
  .ma-student-action-meta { display: flex; flex-wrap: wrap; gap: 7px; margin: 10px 1px 14px; }
  .ma-student-action-meta span { min-width: 0; max-width: 100%; display: inline-flex; align-items: center; gap: 5px; padding: 6px 8px; border: 1px solid #E7EEF2; border-radius: 9px; color: #6F8593; background: #FFFFFF; font-size: 8.5px; line-height: 1.3; font-weight: 700; overflow-wrap: anywhere; }
  .ma-student-action-meta svg { flex: 0 0 13px; color: #7D9AAB; }
  .ma-student-action-grid { display: flex; flex-direction: column; gap: 8px; }
  .ma-student-action-item {
    width: 100%;
    min-width: 0;
    min-height: 62px;
    display: flex;
    align-items: center;
    gap: 11px;
    padding: 9px 11px;
    border: 1px solid #E5EDF2;
    border-radius: 15px;
    color: #708797;
    background: #FFFFFF;
    text-align: right;
    transition: transform .16s ease, border-color .16s ease, background .16s ease;
  }
  .ma-student-action-item:active { transform: scale(.99); border-color: #C8E0ED; background: #F8FBFD; }
  .ma-student-action-icon { width: 39px; height: 39px; flex: 0 0 39px; display: grid; place-items: center; border-radius: 12px; }
  .ma-student-action-icon.is-blue { color: #397EAD; background: #EAF4FB; }
  .ma-student-action-icon.is-violet { color: #7D73B9; background: #F0EEFA; }
  .ma-student-action-icon.is-mint { color: #3C9275; background: #EAF6F0; }
  .ma-student-action-copy { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .ma-student-action-copy strong { color: #29485C; font-size: 10.5px; line-height: 1.4; font-weight: 900; }
  .ma-student-action-copy small { color: #8B9CA6; font-size: 8.5px; line-height: 1.4; font-weight: 600; }
  .ma-student-action-item > svg { flex: 0 0 17px; color: #9AAAB3; }
  .ma-student-action-delete {
    width: 100%;
    min-height: 48px;
    display: flex;
    align-items: center;
    gap: 9px;
    margin-top: 12px;
    padding: 9px 12px;
    border: 1px solid #F2DFDD;
    border-radius: 14px;
    color: #B75A53;
    background: #FFF7F6;
    text-align: right;
  }
  .ma-student-action-delete > span { width: 29px; height: 29px; flex: 0 0 29px; display: grid; place-items: center; border-radius: 9px; color: #C15C55; background: #FCEBE8; }
  .ma-student-action-delete strong { font-size: 10px; font-weight: 900; }
  .ma-student-action-delete small { flex: 1 1 auto; color: #B98782; font-size: 8px; font-weight: 600; }
  .ma-student-action-delete > svg { flex: 0 0 17px; color: #C88B86; }

  /* Settings page: account strip, grouped preferences and accessible controls. */
  .ma-settings-tab { gap: 15px; padding-bottom: 10px; }
  .ma-settings-tab .ma-page-intro { align-items: center; margin-bottom: 1px; }
  .ma-settings-tab .ma-section-title { font-size: 21px; letter-spacing: -.2px; }
  .ma-settings-tab .ma-page-intro-icon { width: 43px; height: 43px; border: 1px solid #E1EBF1; border-radius: 15px; color: #397EAD; background: #FFFFFF; box-shadow: 0 4px 12px rgba(23,59,99,.04); }
  .ma-profile-card {
    min-width: 0;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 15px;
    border: 1px solid #DDEAF1;
    border-radius: 21px;
    background: linear-gradient(115deg,#E8F4FA 0%,#F8FBFD 100%);
    box-shadow: 0 5px 16px rgba(23,59,99,.045);
  }
  .ma-profile-identity { flex: 1 1 auto; min-width: 0; display: flex; align-items: center; gap: 12px; }
  .ma-profile-avatar {
    width: 52px;
    height: 52px;
    flex: 0 0 52px;
    border: 2px solid #FFFFFF;
    border-radius: 17px;
    color: #FFFFFF;
    background: linear-gradient(145deg,#78B8D9,#397EAD 72%,#245D80);
    box-shadow: 0 4px 12px rgba(57,126,173,.15);
    font-size: 19px;
  }
  .ma-profile-copy { min-width: 0; display: flex; flex-direction: column; gap: 3px; }
  .ma-profile-name { max-width: 100%; overflow: hidden; color: #1D3B50; font-size: 13px; line-height: 1.45; font-weight: 900; text-overflow: ellipsis; white-space: nowrap; }
  .ma-profile-role { color: #718B9B; font-size: 9px; line-height: 1.4; font-weight: 700; }
  .ma-profile-edit-btn {
    width: 39px;
    height: 39px;
    min-height: 39px;
    flex: 0 0 39px;
    display: grid;
    place-items: center;
    padding: 0;
    border: 1px solid #D7E7F0;
    border-radius: 13px;
    color: #397EAD;
    background: #FFFFFF;
    box-shadow: 0 2px 7px rgba(23,59,99,.04);
  }
  .ma-settings-group {
    padding: 16px 15px 13px;
    border: 1px solid #E2EBF0;
    border-radius: 21px;
    background: #FFFFFF;
    box-shadow: 0 5px 17px rgba(23,59,99,.035);
  }
  .ma-settings-group-heading { gap: 11px; margin-bottom: 12px; }
  .ma-settings-group-icon { width: 39px; height: 39px; flex: 0 0 39px; border: 1px solid #DDEBF3; border-radius: 13px; color: #397EAD; background: #EFF7FB; }
  .ma-settings-group-title { color: #24445A; font-size: 11.5px; line-height: 1.45; font-weight: 900; }
  .ma-settings-group-sub { margin-top: 2px; color: #8A9BA5; font-size: 8.8px; line-height: 1.45; font-weight: 600; }
  .ma-settings-control { gap: 9px; padding: 11px 0; }
  .ma-settings-item-title { color: #2B4B60; font-size: 10.5px; font-weight: 900; }
  .ma-settings-item-sub { color: #8B9CA6; font-size: 8.7px; line-height: 1.55; font-weight: 600; }
  .ma-segmented-control,
  .ma-page-size-options { gap: 5px; padding: 4px; border: 1px solid #E7EEF2; border-radius: 13px; background: #F5F8FA; }
  .ma-segmented-control button,
  .ma-page-size-options button { min-height: 35px; border-radius: 10px; color: #82949F; font-size: 9.5px; font-weight: 800; }
  .ma-segmented-control button.active,
  .ma-page-size-options button.active { color: #245D80; background: #FFFFFF; box-shadow: 0 2px 8px rgba(23,59,99,.09); }
  .ma-settings-divider { margin: 7px 0 5px; background: #EAF0F3; }
  .ma-toggle-row { min-height: 62px; gap: 11px; padding: 10px 0; border-bottom-color: #EEF2F5; }
  .ma-toggle-icon { width: 36px; height: 36px; flex: 0 0 36px; border: 1px solid #E4EDF2; border-radius: 12px; color: #5C849C; background: #F2F7FA; }
  .ma-toggle-title { color: #2F4D60; font-size: 10px; font-weight: 800; }
  .ma-toggle-description { margin-top: 2px; color: #91A0A9; font-size: 8.5px; line-height: 1.4; }
  .ma-switch { width: 42px; height: 24px; flex-basis: 42px; background: #DDE6EB; }
  .ma-switch span { width: 18px; height: 18px; }
  .ma-toggle-row.is-on .ma-switch { background: #6BB58E; }
  .ma-toggle-row.is-on .ma-switch span { transform: translateX(-18px); }
  .ma-settings-action { min-height: 62px; gap: 11px; border-bottom-color: #EEF2F5; }
  .ma-settings-action-icon { width: 38px; height: 38px; flex: 0 0 38px; border: 1px solid #E0EBF1; border-radius: 12px; color: #397EAD; background: #F0F7FB; }
  .ma-settings-action > svg { flex: 0 0 17px; color: #9AAAB3; }
  .ma-settings-about { margin-top: 2px; }
  .ma-logout-btn {
    min-height: 49px;
    border: 1px solid #F0DEDC;
    border-radius: 15px;
    color: #B85D55;
    background: #FFF8F7;
    font-size: 10.5px;
    box-shadow: 0 3px 10px rgba(184,93,85,.035);
  }
  .ma-settings-footer { padding-bottom: 2px; color: #91A0A9; font-size: 8.5px; }

  /* Shared navigation: predictable tap targets and a restrained active state. */
  .ma-bottom-nav {
    width: min(calc(100% - 28px),500px);
    min-height: 66px;
    padding: 7px 8px;
    gap: 5px;
    border: 1px solid rgba(222,234,241,.96);
    border-radius: 24px;
    background: rgba(255,255,255,.97);
    box-shadow: 0 9px 28px rgba(23,59,99,.12);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
  }
  .ma-nav-item {
    flex: 1 1 0;
    width: auto;
    min-width: 0;
    height: 50px;
    border-radius: 16px;
    color: #82939D;
  }
  .ma-nav-item.active {
    flex: 1.4 1 0;
    min-width: 0;
    max-width: none;
    padding-inline: 10px;
    color: #1D5273;
    background: #E4F2F9;
  }
  .ma-nav-icon-wrapper { width: 25px; height: 25px; }
  .ma-nav-icon-wrapper svg { width: 23px; height: 23px; stroke-width: 1.9; }
  .ma-nav-item.active .ma-nav-icon-wrapper svg { stroke-width: 2.2; }
  .ma-nav-label { font-size: 10px; font-weight: 900; }
  .ma-nav-badge { border-color: #FFFFFF; background: #397EAD; }

  /* Bottom sheets now match the same cool, clean surfaces. */
  .ma-sheet-overlay { background: rgba(20,39,53,.38); backdrop-filter: blur(7px); -webkit-backdrop-filter: blur(7px); }
  .ma-sheet {
    padding: 8px 17px calc(17px + var(--ma-safe-bottom));
    border: 1px solid rgba(255,255,255,.9);
    border-radius: 27px 27px 0 0;
    background: #F8FAFB;
    box-shadow: 0 -12px 44px rgba(19,48,67,.16);
  }
  .ma-sheet-handle { background: #D4E0E7; }
  .ma-sheet-header { padding-bottom: 12px; border-bottom-color: #E7EEF2; }
  .ma-sheet-title { color: #1D3B50; font-size: 13px; font-weight: 900; }
  .ma-sheet-subtitle { color: #9AAAB3; }
  .ma-sheet-title-badge { color: #397EAD; background: #EAF4FB; }
  .ma-sheet-close { color: #6E8797; background: #EDF3F6; }
  .ma-sheet-body { padding-top: 13px; }

  @media (max-width: 380px) {
    .ma-active-banner.ma-dashboard-hero { min-height: 194px; padding: 16px 14px; }
    .ma-dashboard-hero .ma-active-body { width: 62%; }
    .ma-dashboard-hero .ma-active-title { font-size: 21px; }
    .ma-dashboard-hero-art { left: -12px; width: 43%; }
    .ma-dashboard-record-grid { min-height: 150px; grid-template-rows: minmax(150px,1fr); gap: 8px; }
    .ma-dashboard-record-card { min-height: 150px; padding: 12px 10px; }
    .ma-dashboard-record-icon { top: 7px; right: 5px; width: 76px; height: 76px; }
    .ma-dashboard-record-icon svg { width: 63px; height: 63px; }
    .ma-dashboard-record-arrow { top: 9px; left: 8px; width: 26px; height: 26px; padding: 5px; }
    .ma-dashboard-record-title { font-size: 10.5px; }
    .ma-dashboard-record-value { font-size: 22px; }
    .ma-sort-filter-bar, .ma-actions-row { gap: 8px; }
    .ma-sf-btn, .ma-action-btn { min-height: 44px; gap: 6px; padding-inline: 7px; font-size: 9px; }
    .ma-sf-value { font-size: 8px; gap: 2px; }
    .ma-student-action-profile { gap: 8px; padding: 10px; }
    .ma-student-action-avatar { width: 43px; height: 43px; flex-basis: 43px; }
    .ma-student-action-identity strong { font-size: 10.5px; }
    .ma-student-action-status { padding-inline: 6px; font-size: 8px; }
    .ma-profile-card { padding: 12px; gap: 8px; }
    .ma-profile-identity { gap: 9px; }
    .ma-profile-avatar { width: 47px; height: 47px; flex-basis: 47px; }
    .ma-profile-name { font-size: 11.5px; }
    .ma-settings-group { padding: 14px 12px 11px; }
    .ma-settings-group-title { font-size: 10.5px; }
    .ma-toggle-row { gap: 8px; }
    .ma-nav-item.active { flex: 1.35 1 0; padding-inline: 7px; }
    .ma-nav-label { font-size: 9px; }
  }
  @media (min-width: 600px) {
    .ma-dashboard-tab { max-width: 560px; }
    .ma-settings-tab { max-width: 560px; width: 100%; margin-inline: auto; }
  }


  /* ============================================================
     PREMIUM SHEET + NAV FINISH
     Dedicated layouts for student actions and profile editing.
  ============================================================ */
  .ma-sheet--student-actions,
  .ma-sheet--profile-edit {
    width: min(100%, 520px);
    max-width: 520px;
    padding: 8px 18px calc(14px + var(--ma-safe-bottom));
    border: 1px solid rgba(255,255,255,.94);
    border-radius: 30px 30px 0 0;
    background: #F7FAFC;
    box-shadow: 0 -18px 52px rgba(24,58,79,.19);
  }
  .ma-sheet--student-actions { max-height: min(86dvh, 790px); }
  .ma-sheet--profile-edit { max-height: min(92dvh, 850px); }
  .ma-sheet--student-actions .ma-sheet-header,
  .ma-sheet--profile-edit .ma-sheet-header {
    padding: 7px 1px 15px;
    border-bottom: 1px solid #E6EEF3;
  }
  .ma-sheet--student-actions .ma-sheet-title,
  .ma-sheet--profile-edit .ma-sheet-title {
    color: #193B52;
    font-size: 15px;
    font-weight: 900;
    letter-spacing: -.15px;
  }
  .ma-sheet--student-actions .ma-sheet-title-badge,
  .ma-sheet--profile-edit .ma-sheet-title-badge {
    width: 42px;
    height: 42px;
    border: 1px solid #DCEBF3;
    border-radius: 15px;
    color: #2F759E;
    background: #EAF5FB;
  }
  .ma-sheet--student-actions .ma-sheet-close,
  .ma-sheet--profile-edit .ma-sheet-close {
    width: 38px;
    height: 38px;
    border: 1px solid #E4EDF2;
    color: #57788D;
    background: #FFFFFF;
  }
  .ma-sheet--student-actions .ma-sheet-body {
    padding-top: 15px;
    padding-bottom: 3px;
  }
  .ma-student-action-layout { display: flex; flex-direction: column; gap: 14px; }
  .ma-student-action-profile {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-width: 0;
    padding: 15px;
    border: 1px solid #DCEAF2;
    border-radius: 22px;
    background: linear-gradient(125deg,#E7F4FB 0%,#F4F9FC 58%,#FFFFFF 100%);
    box-shadow: 0 5px 16px rgba(35,91,122,.045);
  }
  .ma-student-action-profile-main { display: flex; align-items: center; gap: 12px; min-width: 0; flex: 1 1 auto; }
  .ma-student-action-avatar {
    width: 56px;
    height: 56px;
    flex: 0 0 56px;
    border: 2px solid rgba(255,255,255,.98);
    border-radius: 18px;
    color: #FFFFFF;
    background: linear-gradient(145deg,#78B9D9 0%,#397EAD 68%,#245D80 100%);
    box-shadow: 0 6px 14px rgba(44,111,151,.18);
    font-size: 21px;
    font-weight: 900;
  }
  .ma-student-action-identity { gap: 2px; }
  .ma-student-action-eyebrow {
    color: #7193A7;
    font-size: 8px;
    line-height: 1.35;
    font-weight: 800;
  }
  .ma-student-action-identity strong {
    color: #1D3D53;
    font-size: 13px;
    line-height: 1.45;
    font-weight: 900;
  }
  .ma-student-action-username {
    color: #78909E;
    font-size: 9px;
    line-height: 1.4;
    font-weight: 600;
    text-align: right;
  }
  .ma-student-action-status {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex: 0 0 auto;
    padding: 7px 9px;
    border: 1px solid transparent;
    border-radius: 20px;
    font-size: 8.5px;
    font-weight: 900;
  }
  .ma-student-action-status-dot { width: 6px; height: 6px; flex: 0 0 6px; border-radius: 50%; background: currentColor; }
  .ma-student-action-status.is-active { color: #287858; border-color: #CBE9D9; background: #E9F7EF; }
  .ma-student-action-status.is-completed { color: #2F7191; border-color: #D2E7F1; background: #EAF5FA; }
  .ma-student-action-status.is-neutral { color: #788B96; border-color: #E2EAF0; background: #F2F6F8; }
  .ma-student-action-meta {
    display: grid;
    grid-template-columns: repeat(2,minmax(0,1fr));
    gap: 8px;
    margin: -2px 0 0;
  }
  .ma-student-action-meta span {
    min-width: 0;
    max-width: none;
    min-height: 39px;
    display: flex;
    align-items: center;
    gap: 7px;
    padding: 8px 10px;
    border: 1px solid #E4EDF2;
    border-radius: 13px;
    color: #587589;
    background: #FFFFFF;
    font-size: 9px;
    line-height: 1.45;
    font-weight: 700;
    overflow-wrap: anywhere;
  }
  .ma-student-action-meta span > span { min-height: 0; display: block; padding: 0; border: 0; color: inherit; background: transparent; font-size: inherit; }
  .ma-student-action-meta svg { flex: 0 0 15px; color: #6D9AB4; }
  .ma-student-action-meta .ma-student-action-phone { grid-column: 1 / -1; }
  .ma-student-actions-heading { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 1px; }
  .ma-student-actions-heading > div { display: flex; flex-direction: column; gap: 2px; }
  .ma-student-actions-heading strong { color: #24465D; font-size: 12px; line-height: 1.45; font-weight: 900; }
  .ma-student-actions-heading span { color: #90A1AB; font-size: 8.5px; line-height: 1.4; font-weight: 600; }
  .ma-student-actions-count { padding: 5px 9px; border: 1px solid #E4EDF2; border-radius: 20px; color: #68869A !important; background: #FFFFFF; white-space: nowrap; }
  .ma-student-action-grid { display: flex; flex-direction: column; gap: 9px; }
  .ma-student-action-item {
    min-height: 68px;
    gap: 12px;
    padding: 10px 12px;
    border: 1px solid #E2EBF1;
    border-radius: 18px;
    background: #FFFFFF;
    box-shadow: 0 3px 11px rgba(27,64,87,.035);
  }
  .ma-student-action-item:active { transform: scale(.992); border-color: #BBD9E9; background: #FBFDFE; }
  .ma-student-action-icon { width: 44px; height: 44px; flex: 0 0 44px; border-radius: 15px; }
  .ma-student-action-icon.is-blue { color: #2F7BA5; background: #E5F3FA; }
  .ma-student-action-icon.is-violet { color: #7770AE; background: #F0EFFA; }
  .ma-student-action-icon.is-mint { color: #398C72; background: #E8F6EF; }
  .ma-student-action-copy { gap: 3px; }
  .ma-student-action-copy strong { color: #26475C; font-size: 11px; line-height: 1.45; font-weight: 900; }
  .ma-student-action-copy small { color: #8A9CA7; font-size: 9px; line-height: 1.4; font-weight: 600; }
  .ma-student-action-arrow { width: 29px; height: 29px; flex: 0 0 29px; display: grid; place-items: center; border: 1px solid #E8EFF3; border-radius: 10px; color: #7290A2; background: #F8FAFB; }
  .ma-student-action-delete {
    min-height: 58px;
    gap: 11px;
    margin-top: 0;
    padding: 9px 12px;
    border: 1px solid #F0DEDC;
    border-radius: 17px;
    background: #FFF9F8;
  }
  .ma-student-action-delete-icon { width: 38px; height: 38px; flex: 0 0 38px; display: grid; place-items: center; border-radius: 13px; color: #BC625B; background: #FCECE9; }
  .ma-student-action-delete-copy { min-width: 0; flex: 1 1 auto; display: flex; flex-direction: column; gap: 2px; text-align: right; }
  .ma-student-action-delete-copy strong { color: #A94F49; font-size: 10px; line-height: 1.4; font-weight: 900; }
  .ma-student-action-delete-copy small { color: #B88A86; font-size: 8.5px; line-height: 1.4; font-weight: 600; }
  .ma-student-action-delete > svg { color: #C58E88; }

  /* Profile editor: independent scrolling content and a persistent action footer. */
  .ma-sheet--profile-edit .ma-sheet-body {
    min-height: 0;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    padding-top: 14px;
  }
  .ma-profile-edit-content {
    min-height: 0;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 14px;
    overflow-y: auto;
    padding: 1px 1px 12px;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
  }
  .ma-profile-edit-content::-webkit-scrollbar { display: none; }
  .ma-profile-edit-intro {
    display: flex;
    align-items: center;
    gap: 11px;
    min-width: 0;
    padding: 13px;
    border: 1px solid #DCEAF2;
    border-radius: 19px;
    background: linear-gradient(120deg,#E8F5FB 0%,#F6FAFC 70%,#FFFFFF 100%);
  }
  .ma-profile-edit-intro-icon { width: 46px; height: 46px; flex: 0 0 46px; display: grid; place-items: center; border: 1px solid rgba(255,255,255,.9); border-radius: 15px; color: #2F759E; background: #D8ECF7; box-shadow: 0 3px 9px rgba(50,113,148,.08); }
  .ma-profile-edit-intro-copy { min-width: 0; flex: 1 1 auto; display: flex; flex-direction: column; gap: 3px; }
  .ma-profile-edit-intro-copy strong { color: #24465D; font-size: 11px; line-height: 1.4; font-weight: 900; }
  .ma-profile-edit-intro-copy span { color: #7B94A3; font-size: 8.5px; line-height: 1.5; font-weight: 600; }
  .ma-profile-edit-tag { padding: 5px 7px; border: 1px solid #DAEAF2; border-radius: 8px; color: #5A829A; background: rgba(255,255,255,.68); font-size: 7px; line-height: 1; font-weight: 900; letter-spacing: .7px; }
  .ma-profile-edit-section,
  .ma-profile-edit-password-section {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 15px;
    border: 1px solid #E2EBF0;
    border-radius: 20px;
    background: #FFFFFF;
    box-shadow: 0 4px 13px rgba(27,64,87,.03);
  }
  .ma-profile-edit-section-heading { display: flex; flex-direction: column; gap: 3px; }
  .ma-profile-edit-section-heading strong { color: #294B61; font-size: 11px; line-height: 1.4; font-weight: 900; }
  .ma-profile-edit-section-heading > span,
  .ma-profile-edit-section-heading div > span { color: #91A1AA; font-size: 8.5px; line-height: 1.45; font-weight: 600; }
  .ma-profile-edit-field { min-width: 0; display: flex; flex-direction: column; gap: 7px; }
  .ma-profile-edit-field > label { color: #557184; font-size: 9.5px; line-height: 1.4; font-weight: 800; }
  .ma-profile-edit-control {
    min-width: 0;
    min-height: 51px;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0 12px;
    border: 1px solid #E2EBF0;
    border-radius: 15px;
    background: #F9FBFC;
    transition: border-color .18s ease, background .18s ease, box-shadow .18s ease;
  }
  .ma-profile-edit-control:focus-within { border-color: #9BC9E0; background: #FFFFFF; box-shadow: 0 0 0 3px rgba(83,153,190,.11); }
  .ma-profile-edit-control-icon { width: 29px; height: 29px; flex: 0 0 29px; display: grid; place-items: center; border-radius: 10px; color: #6593AD; background: #EAF4F9; }
  .ma-profile-edit-control-icon svg { width: 17px; height: 17px; }
  .ma-profile-edit-at { font-size: 16px; font-weight: 900; }
  .ma-profile-edit-control input {
    width: 100%;
    min-width: 0;
    height: 48px;
    padding: 0;
    border: 0;
    outline: 0;
    color: #24455A;
    background: transparent;
    font-family: inherit;
    font-size: 12px;
    font-weight: 700;
    text-align: right;
  }
  .ma-profile-edit-control input[dir="ltr"] { text-align: left; }
  .ma-profile-edit-control input::placeholder {
    color: #A2B0B8; font-size: 10px; font-weight: 500; opacity: 1;
    direction: rtl; text-align: right;
  }
  .ma-profile-edit-field-hint { display: flex; align-items: flex-start; gap: 5px; color: #8298A6; font-size: 8px; line-height: 1.55; font-weight: 600; }
  .ma-profile-edit-field-hint svg { flex: 0 0 13px; margin-top: 1px; color: #79A1B8; }
  .ma-profile-edit-password-section { gap: 11px; border-color: #E1EAF0; background: linear-gradient(180deg,#FFFFFF 0%,#FBFCFD 100%); }
  .ma-profile-edit-password-section .ma-profile-edit-section-heading { flex-direction: row; align-items: center; gap: 9px; margin-bottom: 1px; }
  .ma-profile-edit-password-heading-icon { width: 34px; height: 34px; flex: 0 0 34px; display: grid; place-items: center; border-radius: 11px; color: #5488A4; background: #EAF4F9; }
  .ma-profile-edit-password-section .ma-profile-edit-section-heading > div:last-child { display: flex; flex-direction: column; gap: 2px; }
  .ma-profile-edit-password-section .ma-profile-edit-field + .ma-profile-edit-field { padding-top: 1px; }
  .ma-profile-edit-footer {
    flex: 0 0 auto;
    display: grid;
    grid-template-columns: .82fr 1.18fr;
    gap: 10px;
    padding: 12px 1px 2px;
    border-top: 1px solid #E7EEF2;
    background: #F7FAFC;
  }
  .ma-profile-edit-footer button {
    min-width: 0;
    min-height: 49px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 0 13px;
    border-radius: 15px;
    font-family: inherit;
    font-size: 10px;
    font-weight: 900;
    transition: transform .16s ease, opacity .16s ease;
  }
  .ma-profile-edit-footer button:active:not(:disabled) { transform: scale(.98); }
  .ma-profile-edit-footer button:disabled { opacity: .55; }
  .ma-profile-edit-cancel { border: 1px solid #DEE8EE; color: #6B8392; background: #FFFFFF; }
  .ma-profile-edit-save { border: 1px solid #2D6E96; color: #FFFFFF; background: linear-gradient(135deg,#438EB7 0%,#245D80 100%); box-shadow: 0 5px 13px rgba(36,93,128,.18); }

  /* Premium Android navigation dock: one unmistakable active destination. */
  .ma-bottom-nav {
    width: min(calc(100% - 30px), 490px);
    min-height: 74px;
    gap: 5px;
    padding: 8px;
    border: 1px solid rgba(222,234,241,.98);
    border-radius: 27px;
    background: rgba(255,255,255,.96);
    box-shadow: 0 12px 34px rgba(28,62,82,.15), inset 0 1px 0 rgba(255,255,255,.95);
    backdrop-filter: blur(20px) saturate(1.18);
    -webkit-backdrop-filter: blur(20px) saturate(1.18);
  }
  .ma-nav-item {
    position: relative;
    flex: 1 1 0;
    min-width: 0;
    height: 56px;
    gap: 8px;
    padding: 0 8px;
    border: 1px solid transparent;
    border-radius: 19px;
    color: #8798A2;
    background: transparent;
    transition: flex .2s ease, color .2s ease, background .2s ease, box-shadow .2s ease, transform .16s ease;
  }
  .ma-nav-item:active { transform: scale(.95); }
  .ma-nav-item.active {
    flex: 1.55 1 0;
    min-width: 0;
    max-width: none;
    padding-inline: 11px;
    border-color: rgba(137,196,119,.35);
    color: #244F31;
    background: linear-gradient(135deg,#E4F8DE 0%,#C7EFB9 100%);
    box-shadow: inset 0 1px 0 rgba(255,255,255,.85), 0 4px 12px rgba(91,157,74,.13);
  }
  .ma-nav-icon-wrapper { width: 27px; height: 27px; }
  .ma-nav-icon-wrapper svg { width: 24px; height: 24px; stroke-width: 1.95; }
  .ma-nav-item.active .ma-nav-icon-wrapper { color: #244F31; }
  .ma-nav-item.active .ma-nav-icon-wrapper svg { width: 25px; height: 25px; stroke-width: 2.25; }
  .ma-nav-label { color: inherit; font-size: 10.5px; line-height: 1.1; font-weight: 900; letter-spacing: -.1px; }
  .ma-nav-item.active .ma-nav-label { display: inline; }
  .ma-nav-badge { top: -5px; left: -7px; min-width: 18px; height: 18px; border: 2px solid #FFFFFF; background: #E47768; box-shadow: 0 2px 6px rgba(70,55,50,.14); }
  .ma-nav-item:focus-visible { outline: 3px solid rgba(68,139,177,.28); outline-offset: 2px; }

  @media (max-width: 380px) {
    .ma-sheet--student-actions,
    .ma-sheet--profile-edit { padding-inline: 13px; }
    .ma-student-action-profile { padding: 12px 10px; gap: 7px; }
    .ma-student-action-profile-main { gap: 9px; }
    .ma-student-action-avatar { width: 49px; height: 49px; flex-basis: 49px; border-radius: 16px; }
    .ma-student-action-identity strong { font-size: 11px; }
    .ma-student-action-status { padding: 6px 7px; font-size: 7.5px; }
    .ma-student-action-meta { gap: 6px; }
    .ma-student-action-meta span { min-height: 36px; padding-inline: 8px; font-size: 8px; }
    .ma-student-action-item { min-height: 62px; padding-inline: 9px; gap: 9px; }
    .ma-student-action-icon { width: 40px; height: 40px; flex-basis: 40px; }
    .ma-student-action-copy strong { font-size: 10px; }
    .ma-student-action-copy small { font-size: 8px; }
    .ma-profile-edit-content { gap: 11px; }
    .ma-profile-edit-section,
    .ma-profile-edit-password-section { padding: 12px; gap: 10px; }
    .ma-profile-edit-intro { padding: 11px; gap: 8px; }
    .ma-profile-edit-intro-icon { width: 41px; height: 41px; flex-basis: 41px; }
    .ma-profile-edit-intro-copy strong { font-size: 10px; }
    .ma-profile-edit-intro-copy span { font-size: 7.5px; }
    .ma-profile-edit-footer { gap: 8px; }
    .ma-profile-edit-footer button { min-height: 47px; padding-inline: 8px; font-size: 9px; }
    .ma-bottom-nav { width: calc(100% - 24px); min-height: 70px; padding: 7px; gap: 3px; }
    .ma-nav-item { height: 54px; gap: 6px; padding-inline: 5px; }
    .ma-nav-item.active { flex: 1.5 1 0; padding-inline: 7px; }
    .ma-nav-label { font-size: 9.5px; }
  }



  /* ============================================================
     ADMIN DASHBOARD REFINEMENT — live test monitoring, circular
     identity/icon language, and clearer action/edit sheets.
  ============================================================ */
  .ma-dashboard-section-heading h2 { margin: 0; }
  .ma-active-tests-heading { align-items: flex-end; }
  .ma-active-tests-heading > div { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .ma-active-tests-subtitle { color: #8B9BA3; font-size: 10px; line-height: 1.45; font-weight: 600; }
  .ma-active-tests-list { display: flex; flex-direction: column; gap: 13px; }
  .ma-active-test-card {
    min-width: 0;
    padding: 16px 15px 0;
    overflow: hidden;
    border: 1px solid #DEE8ED;
    border-radius: 23px;
    background: linear-gradient(180deg,#FFFFFF 0%,#FCFDFD 100%);
    box-shadow: 0 7px 22px rgba(39,70,86,.055), inset 0 1px 0 rgba(255,255,255,.95);
    animation: ma-card-in .3s ease both;
  }
  .ma-active-test-card-top,
  .ma-active-test-title-wrap,
  .ma-active-test-overview,
  .ma-active-test-stat-label,
  .ma-active-test-manage { display: flex; align-items: center; }
  .ma-active-test-card-top { justify-content: space-between; gap: 9px; }
  .ma-active-test-title-wrap { min-width: 0; gap: 10px; }
  .ma-active-test-grade-art {
    width: 56px;
    height: 52px;
    flex: 0 0 56px;
    display: grid;
    place-items: center;
    overflow: visible;
  }
  .ma-active-test-grade-art .ma-grade-card-art {
    display: block;
    width: 100%;
    height: 100%;
  }
  .ma-active-test-title-copy { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
  .ma-active-test-title-copy strong { color: #203E51; font-size: 13px; line-height: 1.45; font-weight: 900; overflow-wrap: anywhere; }
  .ma-active-test-title-copy > span { display: flex; align-items: center; gap: 6px; color: #81939D; font-size: 9px; line-height: 1.35; font-weight: 700; }
  .ma-active-test-title-copy i { width: 3px; height: 3px; border-radius: 50%; background: #A9BBC4; }
  .ma-active-test-live { display: inline-flex; align-items: center; gap: 6px; flex: 0 0 auto; padding: 6px 8px; border: 1px solid #D9EEE2; border-radius: 20px; color: #388360; background: #F0FAF4; font-size: 8.5px; font-weight: 900; white-space: nowrap; }
  .ma-active-test-live .ma-live-dot { width: 7px; height: 7px; }
  .ma-active-test-overview { justify-content: space-between; gap: 8px; margin: 14px 1px 8px; color: #718691; font-size: 9px; line-height: 1.35; font-weight: 700; }
  .ma-active-test-overview > span { display: inline-flex; align-items: center; gap: 6px; min-width: 0; }
  .ma-active-test-overview svg { color: #7C9EAF; }
  .ma-active-test-progress { height: 8px; width: 100%; overflow: hidden; border-radius: 20px; background: #E8EEF1; }
  .ma-active-test-progress > span { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg,#75B9D5 0%,#3989AE 100%); transition: width .35s ease; }
  .ma-active-test-stats { display: grid; grid-template-columns: repeat(3,minmax(0,1fr)); gap: 0; margin-top: 13px; padding: 0 0 13px; }
  .ma-active-test-stats > div { min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 5px; padding: 0 5px; }
  .ma-active-test-stats > div + div { border-inline-start: 1px solid #E9EEF0; }
  .ma-active-test-stat-label { justify-content: center; gap: 4px; color: #8798A1; font-size: 8.5px; line-height: 1.35; font-weight: 800; white-space: nowrap; }
  .ma-active-test-stat-label svg { width: 13px; height: 13px; }
  .ma-active-test-stats strong { color: #23465B; font-size: 17px; line-height: 1.2; font-weight: 900; font-variant-numeric: tabular-nums; }
  .ma-active-test-stats strong small { color: #8D9BA2; font-size: 8px; font-weight: 700; }
  .ma-active-test-stats .is-completed .ma-active-test-stat-label,
  .ma-active-test-stats .is-completed strong { color: #3D936D; }
  .ma-active-test-stats .is-progress .ma-active-test-stat-label,
  .ma-active-test-stats .is-progress strong { color: #397FA0; }
  .ma-active-test-stats .is-pending .ma-active-test-stat-label,
  .ma-active-test-stats .is-pending strong { color: #89959B; }
  .ma-active-test-manage { width: calc(100% + 30px); min-height: 50px; justify-content: space-between; gap: 9px; margin-inline: -15px; padding: 0 16px; border: 0; border-top: 1px solid #EAF0F2; color: #315E77; background: #FAFCFD; font-family: inherit; font-size: 10px; font-weight: 900; text-align: right; cursor: pointer; }
  .ma-active-test-manage:active:not(:disabled) { background: #EEF6F9; }
  .ma-active-test-manage:disabled { opacity: .62; cursor: wait; }
  .ma-active-tests-empty { align-items: center; }
  .ma-active-tests-empty button { margin-top: 8px; min-height: 38px; padding: 0 14px; border: 1px solid #D8E8EF; border-radius: 12px; color: #2E7194; background: #F0F8FB; font-family: inherit; font-size: 10px; font-weight: 900; }

  .ma-test-context-picker { display: flex; flex-direction: column; gap: 10px; padding: 13px; border: 1px solid #DDE9EE; border-radius: 20px; background: linear-gradient(145deg,#F9FCFD,#FFFFFF); box-shadow: 0 4px 15px rgba(40,75,91,.04); }
  .ma-test-context-picker-heading { display: flex; flex-direction: column; gap: 2px; }
  .ma-test-context-picker-heading strong { color: #24465B; font-size: 11px; font-weight: 900; }
  .ma-test-context-picker-heading span { color: #91A0A7; font-size: 8.5px; font-weight: 600; }
  .ma-test-context-options { display: flex; flex-direction: column; gap: 7px; }
  .ma-test-context-option { width: 100%; min-width: 0; min-height: 58px; display: flex; align-items: center; gap: 10px; padding: 8px 10px; border: 1px solid #E4ECEF; border-radius: 15px; color: #506A78; background: #FFFFFF; text-align: right; font-family: inherit; transition: background .16s ease,border-color .16s ease,transform .16s ease; }
  .ma-test-context-option:active { transform: scale(.99); }
  .ma-test-context-option.is-selected { border-color: #9CC9DC; color: #245C79; background: #EDF7FB; box-shadow: inset 0 0 0 1px rgba(110,172,199,.12); }
  .ma-test-context-option-icon { width: 37px; height: 37px; flex: 0 0 37px; display: grid; place-items: center; border-radius: 50%; color: #4F8CAA; background: #EAF4F8; }
  .ma-test-context-option-copy { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; }
  .ma-test-context-option-copy strong { color: #29495D; font-size: 10px; line-height: 1.4; font-weight: 900; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .ma-test-context-option-copy small { color: #8799A2; font-size: 8px; font-weight: 700; }
  .ma-test-context-selected-icon { flex: 0 0 18px; color: #3D9A78; }
  .ma-activation-context-label { display: flex; align-items: flex-start; gap: 7px; padding: 0 2px; color: #6D8794; font-size: 9px; line-height: 1.45; font-weight: 700; }
  .ma-activation-context-label .ma-live-dot { width: 7px; height: 7px; margin-top: 3px; flex: 0 0 7px; }
  .ma-action-btn.is-activate-all { border-color: #CFE8D7; color: #397B51; background: linear-gradient(135deg,#F2FAF0,#E8F6E4); }
  .ma-action-btn.is-activate-all > svg { color: #4A9A67; }
  .ma-student-inline-action { min-height: 34px; border-radius: 18px; box-shadow: none; font-size: 9px; font-weight: 900; }
  .ma-student-inline-action.is-primary { border: 1px solid #CFE8D8; color: #347B51; background: #EFF9F0; }
  .ma-student-inline-action.is-danger { border: 1px solid #F0D6D4; color: #B44E49; background: #FFF4F2; }
  .ma-student-inline-action.is-secondary { border: 1px solid #D8E7EF; color: #3B7795; background: #F1F8FB; }
  .ma-student-inline-action:disabled { opacity: .55; }

  /* Circular language: all identity portraits and icon wells share one shape. */
  .ma-topbar-avatar,
  .ma-student-avatar,
  .ma-latest-avatar,
  .ma-student-action-avatar,
  .ma-profile-avatar,
  .ma-edit-hero-avatar,
  .ma-latest-skeleton-avatar,
  .ma-skeleton-circle { border-radius: 50% !important; overflow: hidden; }
  .ma-dashboard-empty-icon,
  .ma-empty-icon,
  .ma-page-intro-icon,
  .ma-settings-group-icon,
  .ma-settings-action-icon,
  .ma-toggle-icon,
  .ma-profile-edit-intro-icon,
  .ma-profile-edit-control-icon,
  .ma-profile-edit-password-heading-icon,
  .ma-student-action-icon,
  .ma-student-action-delete-icon,
  .ma-edit-current-icon,
  .ma-edit-input-icon,
  .ma-sheet-item-icon,
  .ma-activate-icon,
  .ma-delete-icon,
  .ma-nav-icon-wrapper,
  .ma-edit-arrow-icon,
  .ma-student-action-test-icon { border-radius: 50% !important; }
  .ma-student-menu-button,
  .ma-profile-edit-btn,
  .ma-search-clear,
  .ma-sheet-close,
  .ma-student-action-arrow,
  .ma-latest-chevron,
  .ma-stats-hero-icon { border-radius: 50% !important; }
  .ma-edit-input-icon {
    width: 30px; height: 30px; display: grid; place-items: center;
    border-radius: 50% !important; color: #5F8BA3; background: #EDF5F8;
  }
  .ma-edit-input-wrap .ma-edit-input { padding-right: 49px; }

  /* Student action sheet — clearer hierarchy and larger, consistent targets. */
  .ma-sheet--student-actions { background: #F7FAFC; }
  .ma-sheet--student-actions .ma-sheet-body { overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; }
  .ma-student-action-profile { background: linear-gradient(130deg,#EAF6FB 0%,#F7FBFD 63%,#FFFFFF 100%); }
  .ma-student-action-avatar { border-radius: 50% !important; }
  .ma-student-action-test-context { display: flex; align-items: center; gap: 9px; min-width: 0; padding: 10px 12px; border: 1px solid #DCEAF0; border-radius: 15px; background: #F1F8FB; }
  .ma-student-action-test-icon { width: 34px; height: 34px; flex: 0 0 34px; display: grid; place-items: center; color: #397C9D; background: #DDEFF6; }
  .ma-student-action-test-context > span:last-child { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; }
  .ma-student-action-test-context small { color: #8299A5; font-size: 8px; font-weight: 700; }
  .ma-student-action-test-context strong { color: #2A5066; font-size: 10px; line-height: 1.4; font-weight: 900; overflow-wrap: anywhere; }
  .ma-student-action-grid { gap: 8px; }
  .ma-student-action-item { min-height: 66px; border-radius: 17px; box-shadow: 0 3px 12px rgba(34,71,91,.04); }
  .ma-student-action-icon { border-radius: 50% !important; }
  .ma-student-action-arrow { border-radius: 50% !important; }
  .ma-student-action-delete { border-radius: 16px; }

  /* Edit student sheet — dedicated compact editor with consistent alignment. */
  .ma-sheet--edit-student { width: min(100%,520px); max-width: 520px; max-height: min(88dvh,760px); padding: 8px 18px calc(17px + var(--ma-safe-bottom)); border: 1px solid rgba(255,255,255,.96); border-radius: 28px 28px 0 0; background: #F7FAFC; box-shadow: 0 -18px 52px rgba(24,58,79,.18); }
  .ma-sheet--edit-student .ma-sheet-header { padding: 7px 1px 13px; border-bottom: 1px solid #E5EDF1; }
  .ma-sheet--edit-student .ma-sheet-title { color: #1F4055; font-size: 15px; font-weight: 900; }
  .ma-sheet--edit-student .ma-sheet-body { padding-top: 15px; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; }
  .ma-sheet--edit-student .ma-edit-sheet { gap: 14px; }
  .ma-sheet--edit-student .ma-edit-hero { padding: 13px; border: 1px solid #DCEAF1; border-radius: 19px; background: linear-gradient(125deg,#EAF6FB,#FFFFFF); }
  .ma-sheet--edit-student .ma-edit-hero-avatar { width: 48px; height: 48px; flex: 0 0 48px; border: 2px solid #FFFFFF; border-radius: 50% !important; box-shadow: 0 3px 10px rgba(45,112,146,.12); }
  .ma-sheet--edit-student .ma-edit-field { gap: 8px; }
  .ma-sheet--edit-student .ma-edit-field-label { color: #5F7E90; font-size: 10px; font-weight: 900; }
  .ma-sheet--edit-student .ma-edit-current-card { min-height: 51px; display: flex; align-items: center; gap: 10px; padding: 9px 12px; border: 1px solid #E0EAF0; border-radius: 15px; background: #FFFFFF; }
  .ma-sheet--edit-student .ma-edit-current-icon { width: 32px; height: 32px; flex: 0 0 32px; display: grid; place-items: center; border-radius: 50% !important; color: #477F9D; background: #EAF4F9; }
  .ma-sheet--edit-student .ma-edit-input-wrap { min-height: 54px; border: 1px solid #D9E6EC; border-radius: 16px; background: #FFFFFF; box-shadow: 0 2px 8px rgba(31,72,93,.025); }
  .ma-sheet--edit-student .ma-edit-input-wrap:focus-within { border-color: #8CBFD6; box-shadow: 0 0 0 3px rgba(75,146,179,.12); }
  .ma-sheet--edit-student .ma-edit-input { min-height: 52px; border: 0; border-radius: inherit; color: #24485D; background: transparent; font-family: inherit; font-size: 13px; font-weight: 800; }
  .ma-sheet--edit-student .ma-edit-actions { position: sticky; bottom: 0; padding-top: 11px; background: #F7FAFC; }
  .ma-sheet--edit-student .ma-edit-btn { min-height: 49px; border-radius: 15px; font-family: inherit; font-size: 10px; font-weight: 900; }

  /* Profile editor — readable on short Android screens and with the keyboard open. */
  .ma-sheet--profile-edit { max-height: min(92dvh,850px); }
  .ma-sheet--profile-edit .ma-sheet-body { overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; }
  .ma-profile-edit-content { gap: 13px; }
  .ma-profile-edit-intro { padding: 14px; border-radius: 19px; }
  .ma-profile-edit-section,
  .ma-profile-edit-password-section { padding: 16px; border-radius: 19px; }
  .ma-profile-edit-field > label { font-size: 10px; }
  .ma-profile-edit-control { min-height: 53px; border-radius: 15px; background: #FAFCFD; }
  .ma-profile-edit-control-icon { border-radius: 50% !important; }
  .ma-profile-edit-control input { min-height: 50px; font-size: 13px; }
  .ma-profile-edit-footer { position: sticky; bottom: 0; z-index: 2; padding-bottom: max(3px,var(--ma-safe-bottom)); background: #F7FAFC; }
  .ma-profile-edit-footer button { min-height: 52px; border-radius: 16px; font-size: 11px; }

  /* Settings page: distinct groups, better touch targets, calmer surfaces. */
  .ma-settings-tab { gap: 16px; }
  .ma-profile-card { padding: 17px; border: 1px solid #E1EBEF; border-radius: 22px; background: linear-gradient(125deg,#FFFFFF,#F7FBFC); box-shadow: 0 6px 20px rgba(37,70,87,.045); }
  .ma-settings-group { padding: 17px; border: 1px solid #E2EBEF; border-radius: 22px; background: #FFFFFF; box-shadow: 0 5px 18px rgba(37,70,87,.035); }
  .ma-settings-group-heading { margin-bottom: 15px; }
  .ma-settings-group-icon,
  .ma-settings-action-icon,
  .ma-toggle-icon { width: 38px; height: 38px; flex: 0 0 38px; display: grid; place-items: center; border-radius: 50% !important; }
  .ma-settings-group-icon { color: #397B9C; background: #EAF4F8; }
  .ma-settings-action { min-height: 62px; border-radius: 14px; }
  .ma-settings-action-icon { color: #4A86A2; background: #EFF6F9; }
  .ma-toggle-row { min-height: 67px; padding: 9px 0; }
  .ma-toggle-icon { color: #578AA3; background: #F0F7FA; }
  .ma-switch { width: 45px; height: 27px; border-radius: 20px; }
  .ma-switch > span { width: 21px; height: 21px; border-radius: 50%; }
  .ma-toggle-row.is-on .ma-switch > span { transform: translateX(-18px); }
  .ma-settings-item-title { font-size: 11px; }
  .ma-settings-item-sub { font-size: 9px; }
  .ma-segmented-control button,
  .ma-page-size-options button { min-height: 39px; border-radius: 12px; }
  .ma-logout-btn { min-height: 54px; border-radius: 16px; }

  @media (max-width: 380px) {
    .ma-active-test-card { padding: 13px 11px 0; border-radius: 19px; }
    .ma-active-test-title-copy strong { font-size: 11px; }
    .ma-active-test-live { padding: 5px 6px; font-size: 7.5px; }
    .ma-active-test-manage { width: calc(100% + 22px); margin-inline: -11px; padding-inline: 12px; }
    .ma-test-context-picker { padding: 11px; }
    .ma-test-context-option { min-height: 55px; padding-inline: 8px; }
    .ma-sheet--edit-student { padding-inline: 13px; }
    .ma-profile-edit-section,
    .ma-profile-edit-password-section { padding: 13px; }
  }


  /* ============================================================
     ELITE PREMIUM ADMIN FINISH — RTL-first student sheets
  ============================================================ */
  .ma-sheet--premium-student,
  .ma-sheet--premium-edit-student,
  .ma-sheet--activation-confirm {
    width: min(100%, 540px);
    max-width: 540px;
    max-height: min(91dvh, 820px);
    padding: 8px 20px calc(16px + var(--ma-safe-bottom));
    border: 1px solid rgba(255,255,255,.96);
    border-radius: 30px 30px 0 0;
    background: #F6F9FB;
    box-shadow: 0 -20px 58px rgba(21,55,75,.20);
  }
  .ma-sheet--premium-student .ma-sheet-header,
  .ma-sheet--premium-edit-student .ma-sheet-header,
  .ma-sheet--activation-confirm .ma-sheet-header {
    padding: 8px 1px 15px;
    border-bottom: 1px solid #E3EBF0;
  }
  .ma-sheet--premium-student .ma-sheet-title,
  .ma-sheet--premium-edit-student .ma-sheet-title,
  .ma-sheet--activation-confirm .ma-sheet-title {
    color: #183B53;
    font-size: 16px;
    font-weight: 900;
    text-align: right;
  }
  .ma-sheet--premium-student .ma-sheet-title-badge,
  .ma-sheet--premium-edit-student .ma-sheet-title-badge,
  .ma-sheet--activation-confirm .ma-sheet-title-badge {
    width: 42px; height: 42px; flex: 0 0 42px;
    display: grid; place-items: center;
    border: 1px solid #DCEAF1; border-radius: 50%;
    color: #34779B; background: #EAF4F9;
  }
  .ma-sheet--premium-student .ma-sheet-close,
  .ma-sheet--premium-edit-student .ma-sheet-close,
  .ma-sheet--activation-confirm .ma-sheet-close {
    width: 39px; height: 39px; border-radius: 50%;
    border: 1px solid #E2EBF0; color: #6C8798; background: #FFFFFF;
  }
  .ma-sheet--premium-student .ma-sheet-body,
  .ma-sheet--premium-edit-student .ma-sheet-body,
  .ma-sheet--activation-confirm .ma-sheet-body {
    min-height: 0; overflow-y: auto; overscroll-behavior: contain;
    padding: 16px 1px 4px; -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
  }
  .ma-sheet--premium-student .ma-sheet-body::-webkit-scrollbar,
  .ma-sheet--premium-edit-student .ma-sheet-body::-webkit-scrollbar,
  .ma-sheet--activation-confirm .ma-sheet-body::-webkit-scrollbar { display: none; }

  .ma-student-action-premium,
  .ma-student-edit-premium,
  .ma-activation-confirm-layout {
    display: flex; flex-direction: column; gap: 15px;
    width: 100%; min-width: 0; color: #193B52; text-align: right;
    direction: rtl;
  }
  .ma-student-profile-hero {
    display: flex; align-items: center; gap: 13px; min-width: 0;
    padding: 17px 16px;
    border: 1px solid #D8E8F0; border-radius: 23px;
    background: linear-gradient(125deg,#E4F2F9 0%,#F1F8FB 58%,#FFFFFF 100%);
    box-shadow: 0 7px 20px rgba(34,91,121,.055), inset 0 1px 0 rgba(255,255,255,.9);
  }
  .ma-student-profile-avatar {
    width: 66px; height: 66px; flex: 0 0 66px;
    display: grid; place-items: center; border-radius: 50%;
    border: 3px solid #FFFFFF; color: #FFFFFF;
    background: linear-gradient(145deg,#6EAED0,#286B93);
    box-shadow: 0 5px 14px rgba(41,105,143,.20);
    font-size: 25px; font-weight: 900;
  }
  .ma-student-profile-copy { display: flex; flex: 1 1 auto; min-width: 0; flex-direction: column; gap: 3px; text-align: right; }
  .ma-student-profile-eyebrow { color: #7796A8; font-size: 9.5px; line-height: 1.4; font-weight: 800; }
  .ma-student-profile-copy strong { color: #173A51; font-size: 15px; line-height: 1.55; font-weight: 900; overflow-wrap: anywhere; }
  .ma-student-profile-copy small { width: fit-content; max-width: 100%; color: #78909E; font-size: 10px; line-height: 1.45; font-weight: 700; }
  .ma-student-profile-status {
    display: inline-flex; flex: 0 0 auto; align-items: center; gap: 6px;
    padding: 7px 10px; border: 1px solid transparent; border-radius: 99px;
    font-size: 9px; line-height: 1.2; font-weight: 900; white-space: nowrap;
  }
  .ma-student-profile-status i { width: 7px; height: 7px; border-radius: 50%; background: currentColor; box-shadow: 0 0 0 3px currentColor; opacity: .85; }
  .ma-student-profile-status.is-active { color: #26805F; border-color: #CDE8DB; background: #EAF7F0; }
  .ma-student-profile-status.is-completed { color: #347C9F; border-color: #D4E7F0; background: #EDF6FA; }
  .ma-student-profile-status.is-neutral { color: #82939C; border-color: #E2E9ED; background: #F4F7F8; }

  .ma-student-profile-details { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 9px; }
  .ma-student-detail-item {
    display: flex; align-items: center; gap: 10px; min-width: 0; min-height: 70px;
    padding: 11px 12px; border: 1px solid #E2EBF0; border-radius: 17px;
    background: #FFFFFF; box-shadow: 0 3px 11px rgba(24,62,83,.025);
  }
  .ma-student-detail-item.is-wide { grid-column: 1 / -1; }
  .ma-student-detail-icon { width: 38px; height: 38px; flex: 0 0 38px; display: grid; place-items: center; border-radius: 50%; color: #4C87A5; background: #EDF5F9; }
  .ma-student-detail-copy { display: flex; flex: 1 1 auto; min-width: 0; flex-direction: column; gap: 3px; text-align: right; }
  .ma-student-detail-copy small { color: #90A1AA; font-size: 9.5px; line-height: 1.4; font-weight: 700; }
  .ma-student-detail-copy strong { color: #36566A; font-size: 11.5px; line-height: 1.5; font-weight: 900; overflow-wrap: anywhere; }
  .ma-student-selected-test {
    display: flex; align-items: center; gap: 10px; min-width: 0;
    padding: 11px 13px; border: 1px solid #D9E9F0; border-radius: 17px;
    background: linear-gradient(120deg,#EFF7FA,#FFFFFF);
  }
  .ma-student-selected-test-icon { width: 36px; height: 36px; flex: 0 0 36px; display: grid; place-items: center; border-radius: 50%; color: #3D7F9E; background: #E0EFF5; }
  .ma-student-selected-test > span:nth-child(2) { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 2px; text-align: right; }
  .ma-student-selected-test small { color: #8199A6; font-size: 8px; font-weight: 700; }
  .ma-student-selected-test strong { color: #28516A; font-size: 10px; line-height: 1.45; font-weight: 900; overflow-wrap: anywhere; }
  .ma-student-selected-test-arrow { color: #8AA1AD; }

  .ma-student-actions-section { display: flex; flex-direction: column; gap: 11px; }
  .ma-student-actions-section-heading { display: flex; align-items: end; justify-content: space-between; gap: 12px; padding: 1px 2px 0; }
  .ma-student-actions-section-heading > div { display: flex; flex-direction: column; gap: 3px; }
  .ma-student-actions-section-heading small { color: #83A0AF; font-size: 8.5px; line-height: 1.3; font-weight: 800; }
  .ma-student-actions-section-heading strong { color: #1D4057; font-size: 13px; line-height: 1.4; font-weight: 900; }
  .ma-student-actions-section-heading > span { padding: 5px 9px; border: 1px solid #E0EAF0; border-radius: 99px; color: #7691A1; background: #FFFFFF; font-size: 8px; font-weight: 800; }
  .ma-student-action-premium-list { display: flex; flex-direction: column; gap: 9px; }
  .ma-student-action-premium-item {
    display: flex; align-items: center; gap: 12px; width: 100%; min-width: 0; min-height: 76px;
    padding: 12px 13px; border: 1px solid #E1EAF0; border-radius: 19px;
    color: #24475D; background: #FFFFFF; text-align: right; font-family: inherit;
    box-shadow: 0 4px 13px rgba(26,66,88,.035);
    transition: transform .16s ease,border-color .16s ease,background .16s ease,box-shadow .16s ease;
  }
  .ma-student-action-premium-item:active { transform: scale(.99); border-color: #B9D6E4; background: #F9FCFD; box-shadow: none; }
  .ma-student-action-premium-icon { width: 46px; height: 46px; flex: 0 0 46px; display: grid; place-items: center; border-radius: 50%; }
  .ma-student-action-premium-icon.is-blue { color: #367EA4; background: #EAF4F9; }
  .ma-student-action-premium-icon.is-violet { color: #766FB0; background: #F0EFF9; }
  .ma-student-action-premium-icon.is-mint { color: #3C9176; background: #EAF6F0; }
  .ma-student-action-premium-copy { display: flex; flex: 1 1 auto; min-width: 0; flex-direction: column; gap: 4px; text-align: right; }
  .ma-student-action-premium-copy strong { color: #26485E; font-size: 12.5px; line-height: 1.5; font-weight: 900; }
  .ma-student-action-premium-copy small { color: #8C9DA7; font-size: 10px; line-height: 1.5; font-weight: 600; }
  .ma-student-action-premium-arrow { width: 31px; height: 31px; flex: 0 0 31px; display: grid; place-items: center; border: 1px solid #E7EEF2; border-radius: 50%; color: #829BA9; background: #F8FAFB; }
  .ma-student-delete-premium {
    display: flex; align-items: center; gap: 11px; width: 100%; min-height: 65px;
    padding: 10px 13px; border: 1px solid #F0DCD9; border-radius: 18px;
    color: #A95049; background: #FFF8F7; text-align: right; font-family: inherit;
  }
  .ma-student-delete-premium-icon { width: 40px; height: 40px; flex: 0 0 40px; display: grid; place-items: center; border-radius: 50%; color: #B65C55; background: #FCEAE7; }
  .ma-student-delete-premium > span:nth-child(2) { display: flex; flex: 1; min-width: 0; flex-direction: column; gap: 3px; }
  .ma-student-delete-premium strong { color: #A74F48; font-size: 10.5px; font-weight: 900; }
  .ma-student-delete-premium small { color: #B58A84; font-size: 8.5px; line-height: 1.4; font-weight: 600; }
  .ma-student-delete-premium > svg { color: #C58F89; }

  .ma-student-edit-premium { gap: 15px; }
  .ma-student-edit-summary {
    display: flex; align-items: center; gap: 12px; min-width: 0;
    padding: 14px; border: 1px solid #DDEAF0; border-radius: 20px;
    background: linear-gradient(125deg,#EAF5FA,#FFFFFF);
  }
  .ma-student-edit-avatar { width: 54px; height: 54px; flex: 0 0 54px; display: grid; place-items: center; border: 2px solid #FFFFFF; border-radius: 50%; color: #FFFFFF; background: linear-gradient(145deg,#75B6D6,#2D7098); box-shadow: 0 4px 12px rgba(41,105,143,.16); font-size: 20px; font-weight: 900; }
  .ma-student-edit-summary-copy { display: flex; flex: 1; min-width: 0; flex-direction: column; gap: 3px; text-align: right; }
  .ma-student-edit-summary-copy small { color: #7C9AAA; font-size: 9.5px; font-weight: 800; }
  .ma-student-edit-summary-copy strong { color: #1E4259; font-size: 13px; line-height: 1.5; font-weight: 900; overflow-wrap: anywhere; }
  .ma-student-edit-summary-copy span { color: #879BA6; font-size: 9.5px; line-height: 1.5; font-weight: 600; }
  .ma-student-edit-field-card { display: flex; flex-direction: column; gap: 15px; padding: 16px; border: 1px solid #E0EAF0; border-radius: 21px; background: #FFFFFF; box-shadow: 0 5px 16px rgba(26,65,87,.035); }
  .ma-student-edit-field-heading { display: flex; align-items: center; gap: 10px; }
  .ma-student-edit-field-icon { width: 39px; height: 39px; flex: 0 0 39px; display: grid; place-items: center; border-radius: 50%; color: #3E7F9F; background: #EAF4F8; }
  .ma-student-edit-field-heading > span:last-child { display: flex; flex-direction: column; gap: 3px; text-align: right; }
  .ma-student-edit-field-heading small { color: #8A9EA9; font-size: 8.5px; font-weight: 700; }
  .ma-student-edit-field-heading strong { color: #2B5067; font-size: 12px; font-weight: 900; }
  .ma-student-edit-current { display: flex; flex-direction: column; gap: 6px; padding: 11px 12px; border: 1px dashed #DCE7ED; border-radius: 14px; background: #F8FAFB; }
  .ma-student-edit-current small { color: #8A9DA7; font-size: 9.5px; font-weight: 800; }
  .ma-student-edit-current strong { color: #526F80; font-size: 12px; line-height: 1.5; font-weight: 800; text-align: right; overflow-wrap: anywhere; }
  .ma-student-edit-input-group { display: flex; flex-direction: column; gap: 8px; }
  .ma-student-edit-input-group label { color: #47697D; font-size: 10px; font-weight: 900; }
  .ma-student-edit-control {
    display: flex; align-items: center; gap: 10px; min-width: 0; min-height: 57px;
    padding: 0 13px; border: 1px solid #D7E4EB; border-radius: 16px;
    color: #6891A7; background: #FBFDFE;
    transition: border-color .18s ease,box-shadow .18s ease,background .18s ease;
  }
  .ma-student-edit-control:focus-within { border-color: #86B8D0; background: #FFFFFF; box-shadow: 0 0 0 3px rgba(69,139,174,.12); }
  .ma-student-edit-control > svg { flex: 0 0 19px; }
  .ma-student-edit-control input,
  .ma-student-edit-control select {
    flex: 1 1 auto; width: 100%; min-width: 0; height: 54px; padding: 0;
    border: 0; outline: 0; appearance: none; color: #24475D;
    background: transparent; font-family: inherit; font-size: 12px; font-weight: 800;
    direction: rtl; text-align: right;
  }
  .ma-student-edit-control input::placeholder { color: #9BAAB2; opacity: 1; direction: rtl; text-align: right; font-weight: 600; }
  .ma-student-edit-hint { display: flex; align-items: flex-start; gap: 7px; margin: 0; color: #8398A4; font-size: 9.5px; line-height: 1.65; font-weight: 600; text-align: right; }
  .ma-student-edit-hint svg { flex: 0 0 15px; margin-top: 1px; color: #7D9FB2; }
  .ma-student-edit-actions { display: grid; grid-template-columns: .78fr 1.22fr; gap: 10px; padding-top: 1px; }
  .ma-student-edit-actions button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-width: 0; min-height: 52px; padding: 0 12px; border-radius: 16px; font-family: inherit; font-size: 11.5px; font-weight: 900; }
  .ma-student-edit-cancel { border: 1px solid #DFE8ED; color: #718794; background: #FFFFFF; }
  .ma-student-edit-save { border: 1px solid #2C6D93; color: #FFFFFF; background: linear-gradient(135deg,#4B91B6,#245F83); box-shadow: 0 6px 15px rgba(36,95,131,.17); }
  .ma-student-edit-actions button:disabled { opacity: .55; }

  /* Bulk confirmation: informative, balanced and consistent with Elite branding. */
  .ma-activation-confirm-layout { gap: 14px; }
  .ma-activation-confirm-hero { display: flex; align-items: center; gap: 12px; padding: 14px; border: 1px solid #D9E8EF; border-radius: 20px; background: linear-gradient(125deg,#E8F5FA,#FFFFFF); }
  .ma-activation-confirm-icon { width: 52px; height: 52px; flex: 0 0 52px; display: grid; place-items: center; border: 2px solid #FFFFFF; border-radius: 50%; color: #347B9F; background: #D8EDF6; box-shadow: 0 4px 12px rgba(53,121,157,.10); }
  .ma-activation-confirm-copy { display: flex; flex: 1; min-width: 0; flex-direction: column; gap: 3px; }
  .ma-activation-confirm-eyebrow { color: #7F9BAA; font-size: 8.5px; font-weight: 800; }
  .ma-activation-confirm-copy strong { color: #20445B; font-size: 13px; line-height: 1.45; font-weight: 900; }
  .ma-activation-confirm-copy small { color: #8198A5; font-size: 8.5px; line-height: 1.5; font-weight: 600; }
  .ma-activation-confirm-test { display: flex; align-items: center; gap: 10px; padding: 11px 13px; border: 1px solid #E3EBF0; border-radius: 16px; background: #FFFFFF; }
  .ma-activation-confirm-test-icon { width: 38px; height: 38px; flex: 0 0 38px; display: grid; place-items: center; border-radius: 50%; color: #4D87A3; background: #EDF5F8; }
  .ma-activation-confirm-test > span:last-child { display: flex; flex: 1; min-width: 0; flex-direction: column; gap: 3px; }
  .ma-activation-confirm-test small { color: #8B9EA8; font-size: 8px; font-weight: 700; }
  .ma-activation-confirm-test strong { color: #2E536A; font-size: 10px; line-height: 1.5; font-weight: 900; overflow-wrap: anywhere; }
  .ma-activation-confirm-total { display: flex; align-items: baseline; justify-content: center; gap: 9px; padding: 15px 12px; border: 1px solid #D7E8EF; border-radius: 17px; color: #285D78; background: #F0F8FB; }
  .ma-activation-confirm-total strong { color: #245E7D; font-size: 27px; line-height: 1; font-weight: 900; font-variant-numeric: tabular-nums; }
  .ma-activation-confirm-total span { color: #69899A; font-size: 9px; font-weight: 800; }
  .ma-activation-confirm-breakdown { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 9px; }
  .ma-activation-confirm-breakdown > div { display: flex; align-items: center; gap: 9px; min-width: 0; padding: 11px; border: 1px solid #E3EBEF; border-radius: 15px; background: #FFFFFF; }
  .ma-activation-confirm-breakdown-icon { width: 35px; height: 35px; flex: 0 0 35px; display: grid; place-items: center; border-radius: 50%; }
  .ma-activation-confirm-breakdown .is-new .ma-activation-confirm-breakdown-icon { color: #3E8C69; background: #EAF6EF; }
  .ma-activation-confirm-breakdown .is-returning .ma-activation-confirm-breakdown-icon { color: #477F9B; background: #EAF3F8; }
  .ma-activation-confirm-breakdown > div > span:last-child { display: flex; min-width: 0; flex-direction: column; gap: 3px; }
  .ma-activation-confirm-breakdown small { color: #8A9BA4; font-size: 7.5px; font-weight: 700; }
  .ma-activation-confirm-breakdown strong { color: #35576B; font-size: 9px; line-height: 1.4; font-weight: 900; }
  .ma-activation-confirm-note { display: flex; align-items: flex-start; gap: 8px; padding: 11px 12px; border: 1px solid #E5EAF0; border-radius: 14px; color: #7D909B; background: #F8FAFB; font-size: 9.5px; line-height: 1.65; font-weight: 600; text-align: right; }
  .ma-activation-confirm-note svg { flex: 0 0 16px; margin-top: 1px; color: #6F9AB1; }
  .ma-activation-confirm-actions { display: grid; grid-template-columns: .88fr 1.12fr; gap: 10px; padding-top: 3px; }
  .ma-activation-confirm-actions button { min-width: 0; min-height: 52px; display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 0 11px; border-radius: 16px; font-family: inherit; font-size: 10px; font-weight: 900; }
  .ma-activation-confirm-cancel { border: 1px solid #DFE8ED; color: #728894; background: #FFFFFF; }
  .ma-activation-confirm-submit { border: 1px solid #2B6F94; color: #FFFFFF; background: linear-gradient(135deg,#4B91B6,#245F83); box-shadow: 0 6px 15px rgba(36,95,131,.17); }
  .ma-activation-confirm-actions button:disabled { opacity: .55; }

  /* Useful student scope selector on the Students tab. */
  .ma-student-scope-switch { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; padding: 5px; border: 1px solid #E0E9EE; border-radius: 16px; background: #EAF0F3; }
  .ma-student-scope-switch button { min-width: 0; min-height: 41px; display: flex; align-items: center; justify-content: center; gap: 7px; padding: 0 9px; border: 1px solid transparent; border-radius: 12px; color: #77909E; background: transparent; font-family: inherit; font-size: 9px; font-weight: 900; white-space: nowrap; }
  .ma-student-scope-switch button.is-active { border-color: #DCE8ED; color: #285B77; background: #FFFFFF; box-shadow: 0 2px 8px rgba(35,73,91,.07); }
  .ma-student-scope-switch button span { min-width: 20px; height: 20px; display: inline-grid; place-items: center; padding: 0 5px; border-radius: 99px; color: #397B9A; background: #EAF4F8; font-size: 8px; font-variant-numeric: tabular-nums; }
  .ma-list-heading { margin-top: 5px; margin-bottom: 2px; }
  .ma-list-heading-title { color: #1D3D53; font-size: 13px; font-weight: 900; }
  .ma-list-heading-sub { color: #8496A0; font-size: 9px; font-weight: 700; }
  .ma-load-more {
    width: 100%; min-height: 52px; display: flex; align-items: center; justify-content: center; gap: 9px;
    margin: 5px 0 3px; padding: 0 16px; border: 1px solid #D8E6ED; border-radius: 17px;
    color: #2E6F94; background: linear-gradient(180deg,#FFFFFF,#F6FAFC);
    box-shadow: 0 4px 13px rgba(38,84,107,.045); font-family: inherit; font-size: 10.5px; font-weight: 900;
    transition: transform .16s ease,box-shadow .16s ease,border-color .16s ease;
  }
  .ma-load-more:active { transform: scale(.99); border-color: #AFCFDE; box-shadow: none; }
  .ma-load-more svg { width: 17px; height: 17px; color: #4B8BAC; }

  /* Result entries intentionally share the exact student list-card rhythm. */
  .ma-result-student-card { padding: 13px 14px 12px; gap: 0; }
  .ma-result-student-identity { display: flex; align-items: center; gap: 11px; flex: 1 1 auto; min-width: 0; text-align: right; }
  .ma-result-percentage { flex: 0 0 auto; min-width: 54px; min-height: 34px; display: inline-flex; align-items: center; justify-content: center; padding: 0 9px; border: 1px solid transparent; border-radius: 99px; font-size: 10px; font-weight: 900; font-variant-numeric: tabular-nums; }
  .ma-result-percentage.pass { color: #357D58; border-color: #D0E8D9; background: #EDF8F0; }
  .ma-result-percentage.fail { color: #B65B53; border-color: #F0DAD7; background: #FFF3F1; }
  .ma-result-student-footer { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 31px; }
  .ma-result-student-score { display: inline-flex; align-items: center; gap: 6px; color: #6E8491; font-size: 9px; font-weight: 800; }
  .ma-result-student-score svg { color: #6997AE; }
  .ma-result-student-score strong { color: #294D63; font-size: 12px; font-weight: 900; }
  .ma-result-grade { min-height: 27px; display: inline-flex; align-items: center; justify-content: center; padding: 0 10px; border-radius: 99px; font-size: 8.5px; font-weight: 900; }
  .ma-result-student-progress { height: 5px; margin-top: 7px; overflow: hidden; border-radius: 99px; background: #EAF0F3; }
  .ma-result-student-progress > span { display: block; height: 100%; border-radius: inherit; transition: width .25s ease; }
  .ma-result-student-progress > span.pass { background: linear-gradient(90deg,#9CCFAD,#4C9A73); }
  .ma-result-student-progress > span.fail { background: linear-gradient(90deg,#E9B2AB,#C96D65); }

  /* Brand-blue logout action with clear white foreground. */
  .ma-logout-btn {
    border: 1px solid #3F70A8 !important;
    color: #FFFFFF !important;
    background: linear-gradient(135deg,#5D86BD 0%,#3D68A2 100%) !important;
    box-shadow: 0 7px 17px rgba(61,104,162,.19) !important;
  }
  .ma-logout-btn svg { color: #FFFFFF !important; stroke: #FFFFFF !important; }
  .ma-logout-btn span { color: #FFFFFF !important; }
  .ma-logout-btn:active { transform: scale(.99); filter: brightness(.97); }

  /* Arabic profile placeholders align to the right, independently of input direction. */
  .ma-profile-edit-control input::placeholder { direction: rtl !important; text-align: right !important; }
  .ma-profile-edit-control input[dir="ltr"]::placeholder { direction: rtl !important; text-align: right !important; }

  /* Align all Arabic-facing student cards and controls consistently. */
  .ma-student-list-card,
  .ma-latest-student-card,
  .ma-result-student-card { text-align: right; }
  .ma-latest-student-copy,
  .ma-latest-student-name,
  .ma-latest-student-subtitle { text-align: right; }
  .ma-latest-student-footer { direction: rtl; }

  @media (max-width: 420px) {
    .ma-sheet--premium-student,
    .ma-sheet--premium-edit-student,
    .ma-sheet--activation-confirm { padding-inline: 14px; }
    .ma-student-profile-hero { gap: 9px; padding: 13px 11px; flex-wrap: wrap; }
    .ma-student-profile-avatar { width: 56px; height: 56px; flex-basis: 56px; }
    .ma-student-profile-copy strong { font-size: 12px; }
    .ma-student-profile-status { margin-inline-start: auto; font-size: 8px; }
    .ma-student-detail-item { gap: 7px; padding: 9px; }
    .ma-student-detail-icon { width: 33px; height: 33px; flex-basis: 33px; }
    .ma-student-detail-copy strong { font-size: 10.5px; }
    .ma-student-action-premium-item { min-height: 69px; gap: 9px; padding: 10px; }
    .ma-student-action-premium-icon { width: 41px; height: 41px; flex-basis: 41px; }
    .ma-student-action-premium-copy strong { font-size: 11.5px; }
    .ma-student-action-premium-copy small { font-size: 9px; }
    .ma-student-action-premium-arrow { width: 28px; height: 28px; flex-basis: 28px; }
    .ma-student-edit-field-card { padding: 13px; }
    .ma-activation-confirm-breakdown { gap: 6px; }
    .ma-activation-confirm-breakdown > div { gap: 6px; padding: 8px; }
    .ma-activation-confirm-breakdown-icon { width: 30px; height: 30px; flex-basis: 30px; }
    .ma-student-scope-switch button { font-size: 8px; padding-inline: 5px; }
    .ma-result-student-card { padding-inline: 11px; }
  }


  /* Final Arabic-first refinements for the student sheets and profile form. */
  .ma-sheet--premium-student,
  .ma-sheet--premium-edit-student,
  .ma-sheet--activation-confirm { direction: rtl; max-height: min(90dvh, 820px); }
  .ma-sheet--premium-student .ma-sheet-header,
  .ma-sheet--premium-edit-student .ma-sheet-header,
  .ma-sheet--activation-confirm .ma-sheet-header { direction: rtl; }
  .ma-sheet--premium-student .ma-sheet-header-left,
  .ma-sheet--premium-edit-student .ma-sheet-header-left,
  .ma-sheet--activation-confirm .ma-sheet-header-left { direction: rtl; }
  .ma-sheet--premium-student .ma-sheet-header-text,
  .ma-sheet--premium-edit-student .ma-sheet-header-text,
  .ma-sheet--activation-confirm .ma-sheet-header-text { text-align: right; align-items: flex-start; }
  .ma-student-profile-copy,
  .ma-student-detail-copy,
  .ma-student-selected-test > span:nth-child(2),
  .ma-student-actions-section-heading,
  .ma-student-action-premium-copy,
  .ma-student-edit-summary-copy,
  .ma-student-edit-field-heading,
  .ma-student-edit-current,
  .ma-student-edit-input-group { text-align: right; }
  .ma-student-profile-status.is-progress { color: #367EA4; border-color: #D5E7F0; background: #EEF6FA; }
  .ma-student-profile-hero { direction: rtl; }
  .ma-student-profile-details { direction: rtl; }
  .ma-student-action-premium-item { direction: rtl; text-align: right; }
  .ma-student-delete-premium { direction: rtl; text-align: right; }
  .ma-student-edit-summary { direction: rtl; }
  .ma-student-edit-control { direction: rtl; }
  .ma-student-edit-control input,
  .ma-student-edit-control select { direction: rtl; text-align: right; }
  .ma-student-edit-control input::placeholder { direction: rtl !important; text-align: right !important; }
  .ma-profile-edit-control input::placeholder { direction: rtl !important; text-align: right !important; }
  .ma-profile-edit-control input { text-align: right; }
  .ma-profile-edit-control input[dir="ltr"] { text-align: left; }
  .ma-profile-edit-control input[dir="ltr"]::placeholder { text-align: right !important; }

  .ma-load-more { width: 100%; min-height: 58px; justify-content: flex-start; direction: rtl; padding: 7px 12px; }
  .ma-load-more-icon { width: 38px; height: 38px; flex: 0 0 38px; display: grid; place-items: center; border-radius: 50%; color: #3F7FA2; background: #EAF4F8; }
  .ma-load-more-copy { display: flex; min-width: 0; flex: 1 1 auto; flex-direction: column; align-items: flex-start; gap: 2px; text-align: right; }
  .ma-load-more-copy strong { color: #2D5870; font-size: 10px; line-height: 1.4; font-weight: 900; }
  .ma-load-more-copy small { color: #8BA0AB; font-size: 8px; line-height: 1.4; font-weight: 700; }

  .ma-result-student-card { direction: rtl; text-align: right; }
  .ma-result-student-identity { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1 1 auto; padding: 0; border: 0; background: transparent; text-align: right; cursor: default; }
  .ma-result-student-footer { direction: rtl; justify-content: space-between; }
  .ma-result-student-footer .ma-latest-date { display: inline-flex; align-items: center; gap: 6px; }
  .ma-result-student-footer .ma-latest-date strong { color: #244E67; font-size: 12px; font-weight: 900; }
  .ma-result-percentage { min-width: 51px; min-height: 27px; display: inline-flex; align-items: center; justify-content: center; padding: 0 9px; border: 1px solid transparent; border-radius: 99px; font-size: 9px; font-weight: 900; font-variant-numeric: tabular-nums; }
  .ma-result-percentage.pass { color: #357D58; border-color: #D0E8D9; background: #EDF8F0; }
  .ma-result-percentage.fail { color: #B65B53; border-color: #F0DAD7; background: #FFF3F1; }

  @media (max-width: 380px) {
    .ma-student-profile-hero { align-items: flex-start; }
    .ma-student-profile-status { margin-inline-start: 0; }
    .ma-student-profile-details { grid-template-columns: minmax(0,1fr); }
    .ma-student-detail-item.is-wide { grid-column: auto; }
    .ma-student-action-premium-item { min-height: 66px; }
    .ma-activation-confirm-actions button { min-height: 48px; font-size: 9px; }
  }


  /* Keep every Arabic management surface RTL-first, including the account editor header. */
  .ma-sheet--profile-edit,
  .ma-sheet--profile-edit .ma-sheet-header,
  .ma-sheet--profile-edit .ma-sheet-header-left { direction: rtl; }
  .ma-sheet--profile-edit .ma-sheet-header-text,
  .ma-profile-edit-intro-copy,
  .ma-profile-edit-section-heading,
  .ma-profile-edit-field,
  .ma-profile-edit-password-section { text-align: right; }
  .ma-profile-edit-section-heading { align-items: flex-start; }
  .ma-profile-edit-intro { direction: rtl; }
  .ma-profile-edit-control { direction: rtl; }
  .ma-profile-edit-control input { text-align: right; }
  .ma-profile-edit-control input[dir="ltr"] { text-align: left; }
  .ma-profile-edit-control input::placeholder { direction: rtl !important; text-align: right !important; }
  .ma-profile-edit-control input[dir="ltr"]::placeholder { direction: rtl !important; text-align: right !important; }

  /* Icon containers follow the round avatar language used across the app. */
  .ma-sheet-title-badge,
  .ma-sheet-item-icon,
  .ma-settings-group-icon,
  .ma-settings-action-icon,
  .ma-profile-edit-intro-icon,
  .ma-profile-edit-control-icon,
  .ma-toggle-icon,
  .ma-page-intro-icon,
  .ma-activation-icon,
  .ma-activate-icon,
  .ma-delete-icon,
  .ma-dashboard-empty-icon,
  .ma-student-selected-test-icon,
  .ma-student-detail-icon,
  .ma-activation-confirm-icon,
  .ma-activation-confirm-test-icon,
  .ma-activation-confirm-breakdown-icon,
  .ma-student-delete-premium-icon,
  .ma-student-action-premium-icon,
  .ma-student-action-premium-arrow { border-radius: 50% !important; }
  .ma-sheet--profile-edit .ma-sheet-title-badge { border-radius: 50% !important; }


  /* ============================================================
     ELITE MATERIAL COLOR SYSTEM — Color.kt parity
     Light/dark palettes are scoped to the complete admin surface.
  ============================================================ */
  .ma-app.ma-theme-light {
    color-scheme: light;
    --md-primary: #4A77C7;
    --md-on-primary: #FFFFFF;
    --md-primary-container: #DBE6F8;
    --md-on-primary-container: #123066;
    --md-secondary: #2A9D8F;
    --md-on-secondary: #FFFFFF;
    --md-secondary-container: #D4F0EC;
    --md-on-secondary-container: #0B3D37;
    --md-tertiary: #F4A261;
    --md-on-tertiary: #472500;
    --md-background: #F8FAFC;
    --md-on-background: #0F172A;
    --md-surface: #FFFFFF;
    --md-on-surface: #0F172A;
    --md-surface-variant: #EEF2F6;
    --md-on-surface-variant: #64748B;
    --md-outline: #CBD5E1;
    --md-success: #10B981;
    --md-error: #EF4444;
    --md-warning: #F59E0B;
    --ma-primary: var(--md-primary);
    --ma-primary-dark: var(--md-on-primary-container);
    --ma-primary-light: var(--md-primary-container);
    --ma-primary-subtle: var(--md-surface-variant);
    --ma-bg: var(--md-background);
    --ma-surface: var(--md-surface);
    --ma-text: var(--md-on-surface);
    --ma-text-secondary: var(--md-on-surface-variant);
    --ma-text-muted: #94A3B8;
    --ma-border: var(--md-outline);
    background: var(--md-background);
    color: var(--md-on-background);
  }

.ma-app.ma-theme-dark {
  color-scheme: dark;

  /* Brand & Accents (مريحة للعين مع الحفاظ على هوية #2563eb) */
  --md-primary: #60a5fa;
  --md-on-primary: #091933;
  --md-primary-container: #172b4d;
  --md-on-primary-container: #dbeafe;

  --md-secondary: #34d399;
  --md-on-secondary: #06281e;
  --md-secondary-container: #10352b;
  --md-on-secondary-container: #bbf7d0;

  --md-tertiary: #fbbf24;
  --md-on-tertiary: #2c1a03;

  /* Surfaces & Elevation (تدرج عمقي واضح بدون تباين قاسٍ) */
  --md-background: #0b111d;
  --md-on-background: #e6edf5;
  --md-surface: #121b2b;
  --md-on-surface: #e6edf5;
  --md-surface-variant: #19253a;
  --md-on-surface-variant: #9fb0c3;
  --md-outline: #26354d;

  /* Semantic States */
  --md-success: #34d399;
  --md-error: #f87171;
  --md-warning: #fbbf24;

  /* Mapping إلى متغيرات --ma-* */
  --ma-primary: #60a5fa;
  --ma-primary-dark: #3b82f6;
  --ma-primary-light: #152844;
  --ma-primary-subtle: #1d3557;

  --ma-success: #34d399;
  --ma-success-dark: #10b981;
  --ma-success-light: #103329;

  --ma-danger: #f87171;
  --ma-danger-dark: #ef4444;
  --ma-danger-light: #38191d;

  --ma-warning: #fbbf24;
  --ma-warning-light: #382a12;

  --ma-purple: #a78bfa;
  --ma-purple-light: #261e44;

  --ma-bg: #0b111d;
  --ma-surface: #121b2b;
  --ma-text: #e6edf5;
  --ma-text-secondary: #9fb0c3;
  --ma-text-muted: #6f8297;
  --ma-border: #26354d;
  --ma-border-light: #1b283d;

  --ma-shadow-sm: 0 2px 6px rgba(2, 6, 14, 0.35);
  --ma-shadow-md: 0 8px 20px rgba(2, 6, 14, 0.45);
  --ma-shadow-lg: 0 16px 36px rgba(2, 6, 14, 0.58);
}

.ma-app.ma-theme-dark .ma-topbar.ma-topbar-modern {
  background: rgba(11, 17, 29, 0.92);
  border-bottom-color: rgba(38, 53, 77, 0.85);
}

.ma-app.ma-theme-dark .ma-active-banner,
.ma-app.ma-theme-dark .ma-active-banner.ma-dashboard-hero {
  background: linear-gradient(125deg, #162944 0%, #1d385c 58%, #15273f 100%);
  border-color: rgba(96, 165, 250, 0.22);
  box-shadow: 0 10px 26px rgba(2, 6, 14, 0.48);
}

.ma-app.ma-theme-dark .ma-active-title,
.ma-app.ma-theme-dark .ma-dashboard-hero .ma-active-title {
  color: #f1f5f9;
}

.ma-app.ma-theme-dark .ma-active-description,
.ma-app.ma-theme-dark .ma-dashboard-hero .ma-active-description {
  color: #b8c7d9;
}

.ma-app.ma-theme-dark .ma-active-label,
.ma-app.ma-theme-dark .ma-active-meta span {
  background: rgba(11, 17, 29, 0.48);
  border-color: rgba(148, 163, 184, 0.2);
  color: #dbeafe;
}

.ma-app.ma-theme-dark .ma-latest-student-card,
.ma-app.ma-theme-dark .ma-student-card,
.ma-app.ma-theme-dark .ma-test-card,
.ma-app.ma-theme-dark .ma-stats-card,
.ma-app.ma-theme-dark .ma-settings-group,
.ma-app.ma-theme-dark .ma-profile-card,
.ma-app.ma-theme-dark .ma-active-test-card,
.ma-app.ma-theme-dark .ma-search-input,
.ma-app.ma-theme-dark .ma-sf-btn,
.ma-app.ma-theme-dark .ma-action-btn {
  background: #121b2b;
  border-color: #26354d;
  color: #e6edf5;
}

.ma-app.ma-theme-dark .ma-dashboard-record-card.is-blue {
  background: linear-gradient(145deg, #13253d 0%, #19314f 100%);
  border-color: #29466a;
}

.ma-app.ma-theme-dark .ma-dashboard-record-card.is-green {
  background: linear-gradient(145deg, #112824 0%, #163630 100%);
  border-color: #245047;
}

.ma-app.ma-theme-dark .ma-bottom-nav {
  background: rgba(18, 27, 43, 0.96);
  border-color: #26354d;
  box-shadow: 0 12px 32px rgba(2, 6, 14, 0.6);
}

.ma-app.ma-theme-dark .ma-nav-item.active {
  background: #1d3557;
  color: #dbeafe;
  border-color: rgba(96, 165, 250, 0.35);
}

.ma-app.ma-theme-dark .ma-sheet,
.ma-app.ma-theme-dark .ma-profile-edit-footer,
.ma-app.ma-theme-dark .ma-sheet--edit-student .ma-edit-actions {
  background: #121b2b;
  border-color: #26354d;
}

.ma-app.ma-theme-dark .ma-student-detail-item,
.ma-app.ma-theme-dark .ma-student-action-premium-item,
.ma-app.ma-theme-dark .ma-student-edit-field-card,
.ma-app.ma-theme-dark .ma-profile-edit-section,
.ma-app.ma-theme-dark .ma-profile-edit-password-section,
.ma-app.ma-theme-dark .ma-student-edit-control,
.ma-app.ma-theme-dark .ma-profile-edit-control {
  background: #172236;
  border-color: #283852;
  color: #e6edf5;
}
.ma-app.ma-theme-dark .ma-bulk-activate-btn,
.ma-app.ma-theme-dark [class*="activate-all"] {
  background: #2563eb;
  color: #eff6ff;
  border-color: #3b82f6;
}


  body:has(.ma-app.ma-theme-dark) { background: #0B1120 !important; }
  body:has(.ma-app.ma-theme-light) { background: #F8FAFC !important; }


  /* AUTO LIGHT PALETTE ADAPTATION — legacy components now use the Color.kt light tones. */
  .ma-theme-light .ma-skeleton-circle { background: var(--md-primary-container); }
  .ma-theme-light .ma-skeleton-line { background: var(--md-primary-container); }
  .ma-theme-light .ma-skeleton-btn { background: var(--md-primary-container); }
  .ma-theme-light .ma-topbar-avatar { background: var(--md-primary-container); }
  .ma-theme-light .ma-topbar-user-role { color: var(--md-on-surface); }
  .ma-theme-light .ma-topbar-user-name { color: var(--md-on-surface); }
  .ma-theme-light .ma-topbar-refresh { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-light .ma-active-banner { background: var(--md-primary-container); }
  .ma-theme-light .ma-active-label { color: var(--md-primary); }
  .ma-theme-light .ma-live-dot.is-idle { background: var(--md-primary-container); }
  .ma-theme-light .ma-active-title { color: var(--md-primary); }
  .ma-theme-light .ma-active-meta { color: var(--md-primary); }
  .ma-theme-light .ma-hero-cta { background: var(--md-primary); }
  .ma-theme-light .ma-active-banner-empty { background: var(--md-primary-container); }
  .ma-theme-light .ma-active-banner-empty .ma-active-label { color: var(--md-on-surface); }
  .ma-theme-light .ma-active-banner-empty .ma-active-title { color: var(--md-primary); }
  .ma-theme-light .ma-active-banner-empty .ma-active-description { color: var(--md-on-surface); }
  .ma-theme-light .ma-stats-hero-item { background: var(--md-surface); }
  .ma-theme-light .ma-stats-hero-value { color: var(--md-on-surface); }
  .ma-theme-light .ma-stats-hero-label { color: var(--md-on-surface); }
  .ma-theme-light .ma-section-kicker { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-section-title { color: var(--md-on-surface); }
  .ma-theme-light .ma-section-subtitle { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-page-intro-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-search-icon { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-search-input { color: var(--md-on-surface); background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-light .ma-search-input::placeholder { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-search-clear { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-light .ma-sf-btn { color: var(--md-on-surface); background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-light .ma-sf-btn.active { color: var(--md-on-surface); }
  .ma-theme-light .ma-sf-value { color: var(--md-primary); }
  .ma-theme-light .ma-sf-badge { color: var(--md-on-surface); }
  .ma-theme-light .ma-action-btn { color: var(--md-on-surface); background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-light .ma-action-btn.full { background: var(--md-primary); }
  .ma-theme-light .ma-list-heading-title { color: var(--md-on-surface); }
  .ma-theme-light .ma-list-heading-sub { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-list-count { color: var(--md-on-surface); }
  .ma-theme-light .ma-student-card { background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-light .ma-student-avatar { color: var(--md-primary); background: var(--md-primary-container); border: var(--md-outline); }
  .ma-theme-light .ma-student-name { color: var(--md-on-surface); }
  .ma-theme-light .ma-meta-item { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-meta-branch { color: var(--md-on-surface); }
  .ma-theme-light .ma-meta-school { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-more { color: var(--md-on-surface-variant); background: var(--md-surface); }
  .ma-theme-light .ma-student-actions { border-top: var(--md-outline); }
  .ma-theme-light .ma-activate-btn { color: var(--md-on-surface); }
  .ma-theme-light .ma-deactivate-btn { color: var(--md-on-surface); }
  .ma-theme-light .ma-reactivate-btn { color: var(--md-on-surface); }
  .ma-theme-light .ma-reactivate-btn { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-load-more { color: var(--md-on-surface); background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-light .ma-empty { border: var(--md-outline); }
  .ma-theme-light .ma-empty-icon { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-empty-title { color: var(--md-on-surface); }
  .ma-theme-light .ma-empty-sub { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-nav-item { color: var(--md-on-surface); }
  .ma-theme-light .ma-nav-item.active { color: var(--md-on-surface); }
  .ma-theme-light .ma-nav-item.active .ma-nav-icon-wrapper { color: var(--md-on-surface); }
  .ma-theme-light .ma-nav-badge { border: var(--md-outline); }
  .ma-theme-light .ma-test-card { background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-light .ma-result-card { background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-light .ma-stats-card { background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-light .ma-profile-card { background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-light .ma-settings-group { background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-light .ma-test-number { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-status-open { color: var(--md-on-surface); }
  .ma-theme-light .ma-status-closed { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-light .ma-test-title { color: var(--md-on-surface); }
  .ma-theme-light .ma-test-stats { color: var(--md-on-surface); }
  .ma-theme-light .ma-test-date { color: var(--md-on-surface-variant); border-top: var(--md-outline); }
  .ma-theme-light .ma-back-btn { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-light .ma-delete-btn { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-light .ma-detail-title-card { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-detail-title { color: var(--md-primary); }
  .ma-theme-light .ma-detail-meta { color: var(--md-on-surface); }
  .ma-theme-light .ma-chip { color: var(--md-on-surface); background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-light .ma-chip.active { color: var(--md-on-surface); }
  .ma-theme-light .ma-result-name { color: var(--md-on-surface); }
  .ma-theme-light .ma-result-score { color: var(--md-on-surface); }
  .ma-theme-light .ma-result-meta { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-branch-tag { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-school-text { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-progress-bar { background: var(--md-surface); }
  .ma-theme-light .ma-result-grade { color: var(--md-on-surface); }
  .ma-theme-light .ma-stats-card-title { color: var(--md-on-surface); }
  .ma-theme-light .ma-stats-big-item { color: var(--md-on-surface-variant); background: var(--md-background); }
  .ma-theme-light .ma-stats-big-value { color: var(--md-on-surface); }
  .ma-theme-light .ma-stats-big-label { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-bar-label { color: var(--md-on-surface); }
  .ma-theme-light .ma-bar-track { background: var(--md-surface); }
  .ma-theme-light .ma-bar-fill.bar-blue { background: var(--md-primary-container); }
  .ma-theme-light .ma-bar-fill.bar-purple { background: var(--md-primary-container); }
  .ma-theme-light .ma-bar-fill.bar-gray { background: var(--md-background); }
  .ma-theme-light .ma-profile-avatar { background: var(--md-primary-container); border: var(--md-outline); }
  .ma-theme-light .ma-profile-name { color: var(--md-on-surface); }
  .ma-theme-light .ma-profile-edit-btn { color: var(--md-on-surface); border: var(--md-outline); }
  .ma-theme-light .ma-settings-group-icon { color: var(--md-on-surface); }
  .ma-theme-light .ma-settings-group-title { color: var(--md-on-surface); }
  .ma-theme-light .ma-settings-group-sub { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-settings-item-title { color: var(--md-on-surface); }
  .ma-theme-light .ma-settings-item-sub { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-segmented-control { background: var(--md-surface); }
  .ma-theme-light .ma-page-size-options { background: var(--md-surface); }
  .ma-theme-light .ma-segmented-control button { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-page-size-options button { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-segmented-control button.active { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-light .ma-page-size-options button.active { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-light .ma-settings-divider { background: var(--md-surface); }
  .ma-theme-light .ma-toggle-row { border-bottom: var(--md-outline); }
  .ma-theme-light .ma-toggle-icon { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-toggle-title { color: var(--md-on-surface); }
  .ma-theme-light .ma-toggle-description { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-switch { background: var(--md-background); }
  .ma-theme-light .ma-switch span { background: var(--md-surface); }
  .ma-theme-light .ma-settings-action { color: var(--md-on-surface-variant); border-bottom: var(--md-outline); }
  .ma-theme-light .ma-settings-action-icon { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-settings-footer { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-sheet { background: var(--md-surface); }
  .ma-theme-light .ma-sheet-handle { background: var(--md-background); }
  .ma-theme-light .ma-sheet-header { border-bottom: var(--md-outline); }
  .ma-theme-light .ma-sheet-title-badge { color: var(--md-on-surface); }
  .ma-theme-light .ma-sheet-title { color: var(--md-on-surface); }
  .ma-theme-light .ma-sheet-subtitle { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-sheet-close { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-light .ma-sheet-list-item { color: var(--md-on-surface); background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-light .ma-sheet-list-item.active { color: var(--md-on-surface); }
  .ma-theme-light .ma-sheet-item-icon { color: var(--md-on-surface); }
  .ma-theme-light .ma-sort-dir-label { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-sheet-hint { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-filter-label { color: var(--md-on-surface); }
  .ma-theme-light .ma-filter-section-hint { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-filter-switch-list { background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-light .ma-btn-primary { background: var(--md-primary); }
  .ma-theme-light .ma-btn-secondary { color: var(--md-on-surface); background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-light .ma-delete-title { color: var(--md-on-surface); }
  .ma-theme-light .ma-delete-msg { color: var(--md-on-surface); }
  .ma-theme-light .ma-activate-icon { color: var(--md-on-surface); }
  .ma-theme-light .ma-activate-count { color: var(--md-on-surface); }
  .ma-theme-light .ma-activate-count strong { color: var(--md-on-surface); }
  .ma-theme-light .ma-activate-sub { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-activate-test-name { color: var(--md-on-surface); background: var(--md-background); border: var(--md-outline); }
  .ma-theme-light .ma-activate-meta { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-edit-label { color: var(--md-on-surface); }
  .ma-theme-light .ma-edit-field-label { color: var(--md-on-surface); }
  .ma-theme-light .ma-edit-hint { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-edit-input { color: var(--md-on-surface); background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-light .ma-edit-input-plain { background: var(--md-surface); }
  .ma-theme-light .ma-edit-hero { background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-light .ma-edit-hero-avatar { background: var(--md-primary-container); }
  .ma-theme-light .ma-edit-current-card { background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-light .ma-edit-arrow-icon { color: var(--md-on-surface); }
  .ma-theme-light .ma-edit-btn.ghost { color: var(--md-on-surface); background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-light .ma-edit-btn.primary { background: var(--md-primary); }
  .ma-theme-light .ma-topbar-avatar { background: var(--md-primary); border: var(--md-outline); }
  .ma-theme-light .ma-topbar-user-role { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-topbar-refresh::after { border: var(--md-outline); }
  .ma-theme-light .ma-topbar-refresh:active:not(:disabled) { background: var(--md-primary-container); }
  .ma-theme-light .ma-active-banner.ma-dashboard-hero { background: var(--md-primary-container); }
  .ma-theme-light .ma-dashboard-hero .ma-active-label { color: var(--md-primary); }
  .ma-theme-light .ma-dashboard-hero .ma-live-dot { background: var(--md-primary); }
  .ma-theme-light .ma-dashboard-hero .ma-active-title { color: var(--md-primary); }
  .ma-theme-light .ma-dashboard-hero .ma-active-meta { color: var(--md-primary); }
  .ma-theme-light .ma-dashboard-hero .ma-hero-cta { background: var(--md-primary); }
  .ma-theme-light .ma-dashboard-hero .ma-hero-cta:active { background: var(--md-primary); }
  .ma-theme-light .ma-dashboard-active-test { color: var(--md-primary); }
  .ma-theme-light .ma-dashboard-section-heading h2 { color: var(--md-primary); }
  .ma-theme-light .ma-view-all { color: var(--md-on-surface); }
  .ma-theme-light .ma-view-all:active { color: var(--md-primary); }
  .ma-theme-light .ma-latest-student-card { background: var(--md-surface); }
  .ma-theme-light .ma-latest-avatar { color: var(--md-primary); background: var(--md-primary-container); border: var(--md-outline); }
  .ma-theme-light .ma-latest-student-name { color: var(--md-primary); }
  .ma-theme-light .ma-latest-student-subtitle { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-latest-status.is-active { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-latest-status.is-completed { color: var(--md-on-surface); background: var(--md-primary-container); }
  .ma-theme-light .ma-latest-status.is-neutral { color: var(--md-on-surface); background: var(--md-primary-container); }
  .ma-theme-light .ma-latest-date { color: var(--md-on-surface); }
  .ma-theme-light .ma-latest-time { color: var(--md-on-surface); }
  .ma-theme-light .ma-latest-date svg { color: var(--md-on-surface); }
  .ma-theme-light .ma-latest-time svg { color: var(--md-on-surface); }
  .ma-theme-light .ma-latest-chevron { color: var(--md-on-surface); }
  .ma-theme-light .ma-dashboard-empty { background: var(--md-surface); }
  .ma-theme-light .ma-dashboard-empty-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-dashboard-empty strong { color: var(--md-primary); }
  .ma-theme-light .ma-dashboard-empty span { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-latest-skeleton-avatar { background: var(--md-primary-container); }
  .ma-theme-light .ma-latest-skeleton-copy span { background: var(--md-primary-container); }
  .ma-theme-light .ma-dashboard-record-card { background: var(--md-surface); }
  .ma-theme-light .ma-dashboard-record-icon.is-blue { background: var(--md-primary-container); }
  .ma-theme-light .ma-dashboard-record-icon.is-navy { background: var(--md-primary); }
  .ma-theme-light .ma-dashboard-record-arrow { color: var(--md-on-surface); }
  .ma-theme-light .ma-dashboard-record-title { color: var(--md-primary); }
  .ma-theme-light .ma-dashboard-record-subtitle { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-nav-item { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-nav-item.active { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-nav-item.active .ma-nav-icon-wrapper { color: var(--md-primary); }
  .ma-theme-light .ma-nav-badge { background: var(--md-primary); border: var(--md-outline); }
  .ma-theme-light .ma-stats-return { color: var(--md-on-surface); }
  .ma-theme-light .ma-load-more { color: var(--md-primary); }
  .ma-theme-light .ma-empty-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-settings-action-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-settings-group-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-sheet-title-badge { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-sheet-list-item.active { background: var(--md-primary-container); }
  .ma-theme-light .ma-sheet-item-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-toggle-row.is-on { background: var(--md-primary-container); }
  .ma-theme-light .ma-toggle-row.is-on .ma-toggle-icon { background: var(--md-primary); }
  .ma-theme-light .ma-activate-btn { background: var(--md-primary); }
  .ma-theme-light .ma-latest-status.is-completed { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-latest-date svg { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-latest-time svg { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-latest-chevron { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-inline-action.is-primary { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-student-inline-action.is-danger { color: var(--md-on-surface); }
  .ma-theme-light .ma-student-inline-action.is-secondary { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-student-menu-button { color: var(--md-on-surface-variant); background: var(--md-primary-container); }
  .ma-theme-light .ma-topbar-user-name { color: var(--md-primary); }
  .ma-theme-light .ma-topbar-refresh { color: var(--md-primary); background: var(--md-surface); }
  .ma-theme-light .ma-dashboard-hero .ma-active-description { color: var(--md-on-surface); }
  .ma-theme-light .ma-dashboard-hero .ma-dashboard-active-test { color: var(--md-primary); }
  .ma-theme-light .ma-dashboard-record-card { background: var(--md-primary-container); }
  .ma-theme-light .ma-dashboard-record-icon.is-blue { background: var(--md-primary); }
  .ma-theme-light .ma-dashboard-record-arrow { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-light .ma-dashboard-record-value { color: var(--md-primary); }
  .ma-theme-light .ma-stats-hero-icon.blue { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-stats-hero-value { color: var(--md-primary); }
  .ma-theme-light .ma-stats-hero-label { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-section-title { color: var(--md-primary); }
  .ma-theme-light .ma-search-input { color: var(--md-primary); background: var(--md-surface); }
  .ma-theme-light .ma-search-clear { color: var(--md-on-surface); background: var(--md-primary-container); }
  .ma-theme-light .ma-sf-btn { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-light .ma-sf-btn.active { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-action-btn { color: var(--md-primary); background: var(--md-surface); }
  .ma-theme-light .ma-list-heading-title { color: var(--md-primary); }
  .ma-theme-light .ma-app { background: var(--md-primary-container); }
  .ma-theme-light .ma-dashboard-hero .ma-active-meta span { color: var(--md-primary); }
  .ma-theme-light .ma-dashboard-record-card.is-blue { background: var(--md-primary-container); }
  .ma-theme-light .ma-dashboard-record-icon.is-blue { color: var(--md-primary); }
  .ma-theme-light .ma-dashboard-record-subtitle { color: var(--md-on-surface); }
  .ma-theme-light .ma-sf-btn { color: var(--md-primary); background: var(--md-surface); }
  .ma-theme-light .ma-sf-value { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-action-btn:active:not(:disabled) { background: var(--md-primary-container); }
  .ma-theme-light .ma-sf-btn:active { background: var(--md-primary-container); }
  .ma-theme-light .ma-student-menu-button { color: var(--md-on-surface); background: var(--md-primary-container); }
  .ma-theme-light .ma-student-menu-button:active { background: var(--md-primary-container); }
  .ma-theme-light .ma-student-action-profile { background: var(--md-primary-container); }
  .ma-theme-light .ma-student-action-avatar { color: var(--md-primary); background: var(--md-primary-container); border: var(--md-outline); }
  .ma-theme-light .ma-student-action-identity strong { color: var(--md-primary); }
  .ma-theme-light .ma-student-action-identity small { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-action-status.is-completed { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-student-action-status.is-neutral { color: var(--md-on-surface); background: var(--md-primary-container); }
  .ma-theme-light .ma-student-action-meta span { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-light .ma-student-action-meta svg { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-action-item { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-light .ma-student-action-item:active { background: var(--md-primary-container); }
  .ma-theme-light .ma-student-action-icon.is-blue { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-student-action-icon.is-violet { color: var(--md-on-surface); background: var(--md-primary-container); }
  .ma-theme-light .ma-student-action-icon.is-mint { color: var(--md-on-surface); }
  .ma-theme-light .ma-student-action-copy strong { color: var(--md-primary); }
  .ma-theme-light .ma-student-action-copy small { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-action-item > svg { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-action-delete { color: var(--md-on-surface); }
  .ma-theme-light .ma-student-action-delete small { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-action-delete > svg { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-settings-tab .ma-page-intro-icon { color: var(--md-primary); background: var(--md-surface); }
  .ma-theme-light .ma-profile-card { background: var(--md-primary-container); }
  .ma-theme-light .ma-profile-avatar { background: var(--md-primary); border: var(--md-outline); }
  .ma-theme-light .ma-profile-name { color: var(--md-primary); }
  .ma-theme-light .ma-profile-role { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-profile-edit-btn { color: var(--md-primary); background: var(--md-surface); }
  .ma-theme-light .ma-settings-group { background: var(--md-surface); }
  .ma-theme-light .ma-settings-group-title { color: var(--md-primary); }
  .ma-theme-light .ma-settings-item-title { color: var(--md-primary); }
  .ma-theme-light .ma-segmented-control { background: var(--md-primary-container); }
  .ma-theme-light .ma-page-size-options { background: var(--md-primary-container); }
  .ma-theme-light .ma-segmented-control button.active { color: var(--md-primary); background: var(--md-surface); }
  .ma-theme-light .ma-page-size-options button.active { color: var(--md-primary); background: var(--md-surface); }
  .ma-theme-light .ma-settings-divider { background: var(--md-primary-container); }
  .ma-theme-light .ma-toggle-icon { color: var(--md-on-surface); background: var(--md-primary-container); }
  .ma-theme-light .ma-switch { background: var(--md-primary-container); }
  .ma-theme-light .ma-settings-action > svg { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-logout-btn { color: var(--md-on-surface); }
  .ma-theme-light .ma-nav-badge { background: var(--md-primary); border-color: var(--md-outline); }
  .ma-theme-light .ma-sheet { background: var(--md-primary-container); }
  .ma-theme-light .ma-sheet-handle { background: var(--md-primary-container); }
  .ma-theme-light .ma-sheet-title { color: var(--md-primary); }
  .ma-theme-light .ma-sheet-close { color: var(--md-on-surface); background: var(--md-primary-container); }
  .ma-theme-light .ma-sheet--student-actions { background: var(--md-primary-container); }
  .ma-theme-light .ma-sheet--profile-edit { background: var(--md-primary-container); }
  .ma-theme-light .ma-sheet--student-actions .ma-sheet-title { color: var(--md-primary); }
  .ma-theme-light .ma-sheet--profile-edit .ma-sheet-title { color: var(--md-primary); }
  .ma-theme-light .ma-sheet--student-actions .ma-sheet-title-badge { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-sheet--profile-edit .ma-sheet-title-badge { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-sheet--student-actions .ma-sheet-close { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-light .ma-sheet--profile-edit .ma-sheet-close { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-light .ma-student-action-avatar { background: var(--md-primary); }
  .ma-theme-light .ma-student-action-eyebrow { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-action-username { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-action-status.is-neutral { color: var(--md-on-surface-variant); background: var(--md-primary-container); }
  .ma-theme-light .ma-student-actions-heading strong { color: var(--md-primary); }
  .ma-theme-light .ma-student-actions-heading span { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-actions-count { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-light .ma-student-action-item { background: var(--md-surface); }
  .ma-theme-light .ma-student-action-arrow { color: var(--md-on-surface-variant); background: var(--md-primary-container); }
  .ma-theme-light .ma-student-action-delete-icon { color: var(--md-on-surface); }
  .ma-theme-light .ma-student-action-delete-copy strong { color: var(--md-on-surface); }
  .ma-theme-light .ma-student-action-delete-copy small { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-profile-edit-intro { background: var(--md-primary-container); }
  .ma-theme-light .ma-profile-edit-intro-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-profile-edit-intro-copy strong { color: var(--md-primary); }
  .ma-theme-light .ma-profile-edit-intro-copy span { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-profile-edit-tag { color: var(--md-on-surface); }
  .ma-theme-light .ma-profile-edit-section { background: var(--md-surface); }
  .ma-theme-light .ma-profile-edit-password-section { background: var(--md-surface); }
  .ma-theme-light .ma-profile-edit-section-heading strong { color: var(--md-primary); }
  .ma-theme-light .ma-profile-edit-section-heading > span { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-profile-edit-section-heading div > span { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-profile-edit-field > label { color: var(--md-on-surface); }
  .ma-theme-light .ma-profile-edit-control { background: var(--md-primary-container); }
  .ma-theme-light .ma-profile-edit-control:focus-within { background: var(--md-surface); }
  .ma-theme-light .ma-profile-edit-control-icon { color: var(--md-on-surface-variant); background: var(--md-primary-container); }
  .ma-theme-light .ma-profile-edit-control input { color: var(--md-primary); }
  .ma-theme-light .ma-profile-edit-control input::placeholder { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-profile-edit-field-hint { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-profile-edit-field-hint svg { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-profile-edit-password-section { background: var(--md-primary-container); }
  .ma-theme-light .ma-profile-edit-password-heading-icon { color: var(--md-on-surface); background: var(--md-primary-container); }
  .ma-theme-light .ma-profile-edit-footer { background: var(--md-primary-container); }
  .ma-theme-light .ma-profile-edit-cancel { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-light .ma-profile-edit-save { background: var(--md-primary); }
  .ma-theme-light .ma-active-tests-subtitle { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-active-test-card { background: var(--md-surface); }
  .ma-theme-light .ma-active-test-title-copy strong { color: var(--md-primary); }
  .ma-theme-light .ma-active-test-title-copy > span { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-active-test-title-copy i { background: var(--md-primary-container); }
  .ma-theme-light .ma-active-test-live { color: var(--md-on-surface); }
  .ma-theme-light .ma-active-test-overview { color: var(--md-on-surface); }
  .ma-theme-light .ma-active-test-overview svg { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-active-test-progress { background: var(--md-primary-container); }
  .ma-theme-light .ma-active-test-progress > span { background: var(--md-primary); }
  .ma-theme-light .ma-active-test-stat-label { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-active-test-stats strong { color: var(--md-primary); }
  .ma-theme-light .ma-active-test-stats strong small { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-active-test-stats .is-completed .ma-active-test-stat-label { color: var(--md-on-surface); }
  .ma-theme-light .ma-active-test-stats .is-completed strong { color: var(--md-on-surface); }
  .ma-theme-light .ma-active-test-stats .is-progress .ma-active-test-stat-label { color: var(--md-primary); }
  .ma-theme-light .ma-active-test-stats .is-progress strong { color: var(--md-primary); }
  .ma-theme-light .ma-active-test-stats .is-pending .ma-active-test-stat-label { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-active-test-stats .is-pending strong { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-active-test-manage { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-active-test-manage:active { background: var(--md-primary-container); }
  .ma-theme-light .ma-active-tests-empty button { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-test-context-picker { background: var(--md-primary-container); }
  .ma-theme-light .ma-test-context-picker-heading strong { color: var(--md-primary); }
  .ma-theme-light .ma-test-context-picker-heading span { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-test-context-option { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-light .ma-test-context-option.is-selected { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-test-context-option-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-test-context-option-copy strong { color: var(--md-primary); }
  .ma-theme-light .ma-test-context-option-copy small { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-activation-context-label { color: var(--md-on-surface); }
  .ma-theme-light .ma-action-btn.is-activate-all { color: var(--md-on-surface); }
  .ma-theme-light .ma-action-btn.is-activate-all > svg { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-inline-action.is-primary { color: var(--md-on-surface); }
  .ma-theme-light .ma-edit-input-icon { color: var(--md-on-surface); background: var(--md-primary-container); }
  .ma-theme-light .ma-student-action-test-context { background: var(--md-primary-container); }
  .ma-theme-light .ma-student-action-test-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-student-action-test-context small { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-action-test-context strong { color: var(--md-primary); }
  .ma-theme-light .ma-sheet--edit-student { background: var(--md-primary-container); }
  .ma-theme-light .ma-sheet--edit-student .ma-sheet-title { color: var(--md-primary); }
  .ma-theme-light .ma-sheet--edit-student .ma-edit-hero { background: var(--md-primary-container); }
  .ma-theme-light .ma-sheet--edit-student .ma-edit-hero-avatar { border: var(--md-outline); }
  .ma-theme-light .ma-sheet--edit-student .ma-edit-field-label { color: var(--md-on-surface); }
  .ma-theme-light .ma-sheet--edit-student .ma-edit-current-card { background: var(--md-surface); }
  .ma-theme-light .ma-sheet--edit-student .ma-edit-current-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-sheet--edit-student .ma-edit-input-wrap { background: var(--md-surface); }
  .ma-theme-light .ma-sheet--edit-student .ma-edit-input { color: var(--md-primary); }
  .ma-theme-light .ma-sheet--edit-student .ma-edit-actions { background: var(--md-primary-container); }
  .ma-theme-light .ma-sheet--premium-student { background: var(--md-primary-container); }
  .ma-theme-light .ma-sheet--premium-edit-student { background: var(--md-primary-container); }
  .ma-theme-light .ma-sheet--activation-confirm { background: var(--md-primary-container); }
  .ma-theme-light .ma-sheet--premium-student .ma-sheet-title { color: var(--md-primary); }
  .ma-theme-light .ma-sheet--premium-edit-student .ma-sheet-title { color: var(--md-primary); }
  .ma-theme-light .ma-sheet--activation-confirm .ma-sheet-title { color: var(--md-primary); }
  .ma-theme-light .ma-sheet--premium-student .ma-sheet-title-badge { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-sheet--premium-edit-student .ma-sheet-title-badge { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-sheet--activation-confirm .ma-sheet-title-badge { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-sheet--premium-student .ma-sheet-close { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-light .ma-sheet--premium-edit-student .ma-sheet-close { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-light .ma-sheet--activation-confirm .ma-sheet-close { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-light .ma-student-action-premium { color: var(--md-primary); }
  .ma-theme-light .ma-student-edit-premium { color: var(--md-primary); }
  .ma-theme-light .ma-activation-confirm-layout { color: var(--md-primary); }
  .ma-theme-light .ma-student-profile-hero { background: var(--md-primary-container); }
  .ma-theme-light .ma-student-profile-avatar { background: var(--md-primary); border: var(--md-outline); }
  .ma-theme-light .ma-student-profile-eyebrow { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-profile-copy strong { color: var(--md-primary); }
  .ma-theme-light .ma-student-profile-copy small { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-profile-status.is-completed { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-student-profile-status.is-neutral { color: var(--md-on-surface-variant); background: var(--md-primary-container); }
  .ma-theme-light .ma-student-detail-item { background: var(--md-surface); }
  .ma-theme-light .ma-student-detail-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-student-detail-copy small { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-detail-copy strong { color: var(--md-on-surface); }
  .ma-theme-light .ma-student-selected-test { background: var(--md-primary-container); }
  .ma-theme-light .ma-student-selected-test-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-student-selected-test small { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-selected-test strong { color: var(--md-primary); }
  .ma-theme-light .ma-student-selected-test-arrow { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-actions-section-heading small { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-actions-section-heading strong { color: var(--md-primary); }
  .ma-theme-light .ma-student-actions-section-heading > span { color: var(--md-on-surface-variant); background: var(--md-surface); }
  .ma-theme-light .ma-student-action-premium-item { color: var(--md-primary); background: var(--md-surface); }
  .ma-theme-light .ma-student-action-premium-item:active { background: var(--md-primary-container); }
  .ma-theme-light .ma-student-action-premium-icon.is-blue { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-student-action-premium-icon.is-violet { color: var(--md-on-surface); background: var(--md-primary-container); }
  .ma-theme-light .ma-student-action-premium-icon.is-mint { color: var(--md-on-surface); }
  .ma-theme-light .ma-student-action-premium-copy strong { color: var(--md-primary); }
  .ma-theme-light .ma-student-action-premium-copy small { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-action-premium-arrow { color: var(--md-on-surface-variant); background: var(--md-primary-container); }
  .ma-theme-light .ma-student-delete-premium { color: var(--md-on-surface); }
  .ma-theme-light .ma-student-delete-premium-icon { color: var(--md-on-surface); }
  .ma-theme-light .ma-student-delete-premium strong { color: var(--md-on-surface); }
  .ma-theme-light .ma-student-delete-premium small { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-delete-premium > svg { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-edit-summary { background: var(--md-primary-container); }
  .ma-theme-light .ma-student-edit-avatar { background: var(--md-primary); border: var(--md-outline); }
  .ma-theme-light .ma-student-edit-summary-copy small { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-edit-summary-copy strong { color: var(--md-primary); }
  .ma-theme-light .ma-student-edit-summary-copy span { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-edit-field-card { background: var(--md-surface); }
  .ma-theme-light .ma-student-edit-field-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-student-edit-field-heading small { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-edit-field-heading strong { color: var(--md-primary); }
  .ma-theme-light .ma-student-edit-current { background: var(--md-primary-container); }
  .ma-theme-light .ma-student-edit-current small { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-edit-current strong { color: var(--md-on-surface); }
  .ma-theme-light .ma-student-edit-input-group label { color: var(--md-on-surface); }
  .ma-theme-light .ma-student-edit-control { color: var(--md-on-surface-variant); background: var(--md-primary-container); }
  .ma-theme-light .ma-student-edit-control:focus-within { background: var(--md-surface); }
  .ma-theme-light .ma-student-edit-control input { color: var(--md-primary); }
  .ma-theme-light .ma-student-edit-control select { color: var(--md-primary); }
  .ma-theme-light .ma-student-edit-control input::placeholder { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-edit-hint { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-edit-hint svg { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-edit-cancel { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-light .ma-student-edit-save { background: var(--md-primary); }
  .ma-theme-light .ma-activation-confirm-hero { background: var(--md-primary-container); }
  .ma-theme-light .ma-activation-confirm-icon { color: var(--md-primary); background: var(--md-primary-container); border: var(--md-outline); }
  .ma-theme-light .ma-activation-confirm-eyebrow { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-activation-confirm-copy strong { color: var(--md-primary); }
  .ma-theme-light .ma-activation-confirm-copy small { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-activation-confirm-test { background: var(--md-surface); }
  .ma-theme-light .ma-activation-confirm-test-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-activation-confirm-test small { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-activation-confirm-test strong { color: var(--md-primary); }
  .ma-theme-light .ma-activation-confirm-total { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-activation-confirm-total strong { color: var(--md-primary); }
  .ma-theme-light .ma-activation-confirm-total span { color: var(--md-on-surface); }
  .ma-theme-light .ma-activation-confirm-breakdown > div { background: var(--md-surface); }
  .ma-theme-light .ma-activation-confirm-breakdown .is-new .ma-activation-confirm-breakdown-icon { color: var(--md-on-surface); }
  .ma-theme-light .ma-activation-confirm-breakdown .is-returning .ma-activation-confirm-breakdown-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-activation-confirm-breakdown small { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-activation-confirm-breakdown strong { color: var(--md-on-surface); }
  .ma-theme-light .ma-activation-confirm-note { color: var(--md-on-surface-variant); background: var(--md-primary-container); }
  .ma-theme-light .ma-activation-confirm-note svg { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-activation-confirm-cancel { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-light .ma-activation-confirm-submit { background: var(--md-primary); }
  .ma-theme-light .ma-student-scope-switch { background: var(--md-primary-container); }
  .ma-theme-light .ma-student-scope-switch button { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-student-scope-switch button.is-active { color: var(--md-primary); background: var(--md-surface); }
  .ma-theme-light .ma-student-scope-switch button span { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-load-more { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-load-more svg { color: var(--md-primary); }
  .ma-theme-light .ma-result-percentage.pass { color: var(--md-on-surface); }
  .ma-theme-light .ma-result-percentage.fail { color: var(--md-on-surface); }
  .ma-theme-light .ma-result-student-score { color: var(--md-on-surface); }
  .ma-theme-light .ma-result-student-score svg { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-result-student-score strong { color: var(--md-primary); }
  .ma-theme-light .ma-result-student-progress { background: var(--md-primary-container); }
  .ma-theme-light .ma-logout-btn { background: var(--md-primary); }
  .ma-theme-light .ma-student-profile-status.is-progress { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-load-more-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-light .ma-load-more-copy strong { color: var(--md-primary); }
  .ma-theme-light .ma-load-more-copy small { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-result-student-footer .ma-latest-date strong { color: var(--md-primary); }

  /* AUTO DARK PALETTE ADAPTATION — legacy components now use the Color.kt dark tones. */
  .ma-theme-dark .ma-skeleton-circle { background: var(--md-primary-container); }
  .ma-theme-dark .ma-skeleton-line { background: var(--md-primary-container); }
  .ma-theme-dark .ma-skeleton-btn { background: var(--md-primary-container); }
  .ma-theme-dark .ma-topbar-avatar { background: var(--md-primary-container); }
  .ma-theme-dark .ma-topbar-user-role { color: var(--md-on-surface); }
  .ma-theme-dark .ma-topbar-user-name { color: var(--md-on-surface); }
  .ma-theme-dark .ma-topbar-refresh { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-dark .ma-active-banner { background: var(--md-primary-container); }
  .ma-theme-dark .ma-active-label { color: var(--md-primary); }
  .ma-theme-dark .ma-live-dot.is-idle { background: var(--md-primary-container); }
  .ma-theme-dark .ma-active-title { color: var(--md-primary); }
  .ma-theme-dark .ma-active-meta { color: var(--md-primary); }
  .ma-theme-dark .ma-hero-cta { background: var(--md-primary-container); }
  .ma-theme-dark .ma-active-banner-empty { background: var(--md-primary-container); }
  .ma-theme-dark .ma-active-banner-empty .ma-active-label { color: var(--md-on-surface); }
  .ma-theme-dark .ma-active-banner-empty .ma-active-title { color: var(--md-primary); }
  .ma-theme-dark .ma-active-banner-empty .ma-active-description { color: var(--md-on-surface); }
  .ma-theme-dark .ma-stats-hero-item { background: var(--md-surface); }
  .ma-theme-dark .ma-stats-hero-value { color: var(--md-on-surface); }
  .ma-theme-dark .ma-stats-hero-label { color: var(--md-on-surface); }
  .ma-theme-dark .ma-section-kicker { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-section-title { color: var(--md-on-surface); }
  .ma-theme-dark .ma-section-subtitle { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-page-intro-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-search-icon { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-search-input { color: var(--md-on-surface); background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-dark .ma-search-input::placeholder { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-search-clear { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-dark .ma-sf-btn { color: var(--md-on-surface); background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-dark .ma-sf-btn.active { color: var(--md-on-surface); }
  .ma-theme-dark .ma-sf-value { color: var(--md-primary); }
  .ma-theme-dark .ma-sf-badge { color: var(--md-on-surface); }
  .ma-theme-dark .ma-action-btn { color: var(--md-on-surface); background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-dark .ma-action-btn.full { background: var(--md-primary-container); }
  .ma-theme-dark .ma-list-heading-title { color: var(--md-on-surface); }
  .ma-theme-dark .ma-list-heading-sub { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-list-count { color: var(--md-on-surface); }
  .ma-theme-dark .ma-student-card { background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-dark .ma-student-avatar { color: var(--md-primary); background: var(--md-primary-container); border: var(--md-outline); }
  .ma-theme-dark .ma-student-name { color: var(--md-on-surface); }
  .ma-theme-dark .ma-meta-item { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-meta-branch { color: var(--md-on-surface); }
  .ma-theme-dark .ma-meta-school { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-more { color: var(--md-on-surface-variant); background: var(--md-surface); }
  .ma-theme-dark .ma-student-actions { border-top: var(--md-outline); }
  .ma-theme-dark .ma-activate-btn { color: var(--md-on-surface); }
  .ma-theme-dark .ma-deactivate-btn { color: var(--md-on-surface); }
  .ma-theme-dark .ma-reactivate-btn { color: var(--md-on-surface); }
  .ma-theme-dark .ma-reactivate-btn { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-load-more { color: var(--md-on-surface); background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-dark .ma-empty { border: var(--md-outline); }
  .ma-theme-dark .ma-empty-icon { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-empty-title { color: var(--md-on-surface); }
  .ma-theme-dark .ma-empty-sub { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-nav-item { color: var(--md-on-surface); }
  .ma-theme-dark .ma-nav-item.active { color: var(--md-on-surface); }
  .ma-theme-dark .ma-nav-item.active .ma-nav-icon-wrapper { color: var(--md-on-surface); }
  .ma-theme-dark .ma-nav-badge { border: var(--md-outline); }
  .ma-theme-dark .ma-test-card { background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-dark .ma-result-card { background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-dark .ma-stats-card { background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-dark .ma-profile-card { background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-dark .ma-settings-group { background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-dark .ma-test-number { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-status-open { color: var(--md-on-surface); }
  .ma-theme-dark .ma-status-closed { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-dark .ma-test-title { color: var(--md-on-surface); }
  .ma-theme-dark .ma-test-stats { color: var(--md-on-surface); }
  .ma-theme-dark .ma-test-date { color: var(--md-on-surface-variant); border-top: var(--md-outline); }
  .ma-theme-dark .ma-back-btn { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-dark .ma-delete-btn { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-dark .ma-detail-title-card { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-detail-title { color: var(--md-primary); }
  .ma-theme-dark .ma-detail-meta { color: var(--md-on-surface); }
  .ma-theme-dark .ma-chip { color: var(--md-on-surface); background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-dark .ma-chip.active { color: var(--md-on-surface); }
  .ma-theme-dark .ma-result-name { color: var(--md-on-surface); }
  .ma-theme-dark .ma-result-score { color: var(--md-on-surface); }
  .ma-theme-dark .ma-result-meta { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-branch-tag { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-school-text { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-progress-bar { background: var(--md-surface); }
  .ma-theme-dark .ma-result-grade { color: var(--md-on-surface); }
  .ma-theme-dark .ma-stats-card-title { color: var(--md-on-surface); }
  .ma-theme-dark .ma-stats-big-item { color: var(--md-on-surface-variant); background: var(--md-surface-variant); }
  .ma-theme-dark .ma-stats-big-value { color: var(--md-on-surface); }
  .ma-theme-dark .ma-stats-big-label { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-bar-label { color: var(--md-on-surface); }
  .ma-theme-dark .ma-bar-track { background: var(--md-surface); }
  .ma-theme-dark .ma-bar-fill.bar-blue { background: var(--md-primary-container); }
  .ma-theme-dark .ma-bar-fill.bar-purple { background: var(--md-primary-container); }
  .ma-theme-dark .ma-bar-fill.bar-gray { background: var(--md-surface-variant); }
  .ma-theme-dark .ma-profile-avatar { background: var(--md-primary-container); border: var(--md-outline); }
  .ma-theme-dark .ma-profile-name { color: var(--md-on-surface); }
  .ma-theme-dark .ma-profile-edit-btn { color: var(--md-on-surface); border: var(--md-outline); }
  .ma-theme-dark .ma-settings-group-icon { color: var(--md-on-surface); }
  .ma-theme-dark .ma-settings-group-title { color: var(--md-on-surface); }
  .ma-theme-dark .ma-settings-group-sub { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-settings-item-title { color: var(--md-on-surface); }
  .ma-theme-dark .ma-settings-item-sub { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-segmented-control { background: var(--md-surface); }
  .ma-theme-dark .ma-page-size-options { background: var(--md-surface); }
  .ma-theme-dark .ma-segmented-control button { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-page-size-options button { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-segmented-control button.active { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-dark .ma-page-size-options button.active { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-dark .ma-settings-divider { background: var(--md-surface); }
  .ma-theme-dark .ma-toggle-row { border-bottom: var(--md-outline); }
  .ma-theme-dark .ma-toggle-icon { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-toggle-title { color: var(--md-on-surface); }
  .ma-theme-dark .ma-toggle-description { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-switch { background: var(--md-surface-variant); }
  .ma-theme-dark .ma-switch span { background: var(--md-surface); }
  .ma-theme-dark .ma-settings-action { color: var(--md-on-surface-variant); border-bottom: var(--md-outline); }
  .ma-theme-dark .ma-settings-action-icon { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-settings-footer { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-sheet { background: var(--md-surface); }
  .ma-theme-dark .ma-sheet-handle { background: var(--md-surface-variant); }
  .ma-theme-dark .ma-sheet-header { border-bottom: var(--md-outline); }
  .ma-theme-dark .ma-sheet-title-badge { color: var(--md-on-surface); }
  .ma-theme-dark .ma-sheet-title { color: var(--md-on-surface); }
  .ma-theme-dark .ma-sheet-subtitle { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-sheet-close { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-dark .ma-sheet-list-item { color: var(--md-on-surface); background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-dark .ma-sheet-list-item.active { color: var(--md-on-surface); }
  .ma-theme-dark .ma-sheet-item-icon { color: var(--md-on-surface); }
  .ma-theme-dark .ma-sort-dir-label { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-sheet-hint { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-filter-label { color: var(--md-on-surface); }
  .ma-theme-dark .ma-filter-section-hint { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-filter-switch-list { background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-dark .ma-btn-primary { background: var(--md-primary-container); }
  .ma-theme-dark .ma-btn-secondary { color: var(--md-on-surface); background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-dark .ma-delete-title { color: var(--md-on-surface); }
  .ma-theme-dark .ma-delete-msg { color: var(--md-on-surface); }
  .ma-theme-dark .ma-activate-icon { color: var(--md-on-surface); }
  .ma-theme-dark .ma-activate-count { color: var(--md-on-surface); }
  .ma-theme-dark .ma-activate-count strong { color: var(--md-on-surface); }
  .ma-theme-dark .ma-activate-sub { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-activate-test-name { color: var(--md-on-surface); background: var(--md-surface-variant); border: var(--md-outline); }
  .ma-theme-dark .ma-activate-meta { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-edit-label { color: var(--md-on-surface); }
  .ma-theme-dark .ma-edit-field-label { color: var(--md-on-surface); }
  .ma-theme-dark .ma-edit-hint { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-edit-input { color: var(--md-on-surface); background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-dark .ma-edit-input-plain { background: var(--md-surface); }
  .ma-theme-dark .ma-edit-hero { background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-dark .ma-edit-hero-avatar { background: var(--md-primary-container); }
  .ma-theme-dark .ma-edit-current-card { background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-dark .ma-edit-arrow-icon { color: var(--md-on-surface); }
  .ma-theme-dark .ma-edit-btn.ghost { color: var(--md-on-surface); background: var(--md-surface); border: var(--md-outline); }
  .ma-theme-dark .ma-edit-btn.primary { background: var(--md-primary-container); }
  .ma-theme-dark .ma-topbar-avatar { background: var(--md-primary-container); border: var(--md-outline); }
  .ma-theme-dark .ma-topbar-user-role { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-topbar-refresh::after { border: var(--md-outline); }
  .ma-theme-dark .ma-topbar-refresh:active:not(:disabled) { background: var(--md-primary-container); }
  .ma-theme-dark .ma-active-banner.ma-dashboard-hero { background: var(--md-primary-container); }
  .ma-theme-dark .ma-dashboard-hero .ma-active-label { color: var(--md-primary); }
  .ma-theme-dark .ma-dashboard-hero .ma-live-dot { background: var(--md-primary-container); }
  .ma-theme-dark .ma-dashboard-hero .ma-active-title { color: var(--md-primary); }
  .ma-theme-dark .ma-dashboard-hero .ma-active-meta { color: var(--md-primary); }
  .ma-theme-dark .ma-dashboard-hero .ma-hero-cta { background: var(--md-primary-container); }
  .ma-theme-dark .ma-dashboard-hero .ma-hero-cta:active { background: var(--md-primary-container); }
  .ma-theme-dark .ma-dashboard-active-test { color: var(--md-primary); }
  .ma-theme-dark .ma-dashboard-section-heading h2 { color: var(--md-primary); }
  .ma-theme-dark .ma-view-all { color: var(--md-on-surface); }
  .ma-theme-dark .ma-view-all:active { color: var(--md-primary); }
  .ma-theme-dark .ma-latest-student-card { background: var(--md-surface); }
  .ma-theme-dark .ma-latest-avatar { color: var(--md-primary); background: var(--md-primary-container); border: var(--md-outline); }
  .ma-theme-dark .ma-latest-student-name { color: var(--md-primary); }
  .ma-theme-dark .ma-latest-student-subtitle { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-latest-status.is-active { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-latest-status.is-completed { color: var(--md-on-surface); background: var(--md-primary-container); }
  .ma-theme-dark .ma-latest-status.is-neutral { color: var(--md-on-surface); background: var(--md-primary-container); }
  .ma-theme-dark .ma-latest-date { color: var(--md-on-surface); }
  .ma-theme-dark .ma-latest-time { color: var(--md-on-surface); }
  .ma-theme-dark .ma-latest-date svg { color: var(--md-on-surface); }
  .ma-theme-dark .ma-latest-time svg { color: var(--md-on-surface); }
  .ma-theme-dark .ma-latest-chevron { color: var(--md-on-surface); }
  .ma-theme-dark .ma-dashboard-empty { background: var(--md-surface); }
  .ma-theme-dark .ma-dashboard-empty-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-dashboard-empty strong { color: var(--md-primary); }
  .ma-theme-dark .ma-dashboard-empty span { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-latest-skeleton-avatar { background: var(--md-primary-container); }
  .ma-theme-dark .ma-latest-skeleton-copy span { background: var(--md-primary-container); }
  .ma-theme-dark .ma-dashboard-record-card { background: var(--md-surface); }
  .ma-theme-dark .ma-dashboard-record-icon.is-blue { background: var(--md-primary-container); }
  .ma-theme-dark .ma-dashboard-record-icon.is-navy { background: var(--md-primary-container); }
  .ma-theme-dark .ma-dashboard-record-arrow { color: var(--md-on-surface); }
  .ma-theme-dark .ma-dashboard-record-title { color: var(--md-primary); }
  .ma-theme-dark .ma-dashboard-record-subtitle { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-nav-item { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-nav-item.active { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-nav-item.active .ma-nav-icon-wrapper { color: var(--md-primary); }
  .ma-theme-dark .ma-nav-badge { background: var(--md-primary-container); border: var(--md-outline); }
  .ma-theme-dark .ma-stats-return { color: var(--md-on-surface); }
  .ma-theme-dark .ma-load-more { color: var(--md-primary); }
  .ma-theme-dark .ma-empty-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-settings-action-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-settings-group-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-sheet-title-badge { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-sheet-list-item.active { background: var(--md-primary-container); }
  .ma-theme-dark .ma-sheet-item-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-toggle-row.is-on { background: var(--md-primary-container); }
  .ma-theme-dark .ma-toggle-row.is-on .ma-toggle-icon { background: var(--md-primary-container); }
  .ma-theme-dark .ma-activate-btn { background: var(--md-primary-container); }
  .ma-theme-dark .ma-latest-status.is-completed { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-latest-date svg { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-latest-time svg { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-latest-chevron { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-inline-action.is-primary { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-inline-action.is-danger { color: var(--md-on-surface); }
  .ma-theme-dark .ma-student-inline-action.is-secondary { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-menu-button { color: var(--md-on-surface-variant); background: var(--md-primary-container); }
  .ma-theme-dark .ma-topbar-user-name { color: var(--md-primary); }
  .ma-theme-dark .ma-topbar-refresh { color: var(--md-primary); background: var(--md-surface); }
  .ma-theme-dark .ma-dashboard-hero .ma-active-description { color: var(--md-on-surface); }
  .ma-theme-dark .ma-dashboard-hero .ma-dashboard-active-test { color: var(--md-primary); }
  .ma-theme-dark .ma-dashboard-record-card { background: var(--md-primary-container); }
  .ma-theme-dark .ma-dashboard-record-arrow { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-dark .ma-dashboard-record-value { color: var(--md-primary); }
  .ma-theme-dark .ma-stats-hero-icon.blue { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-stats-hero-value { color: var(--md-primary); }
  .ma-theme-dark .ma-stats-hero-label { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-section-title { color: var(--md-primary); }
  .ma-theme-dark .ma-search-input { color: var(--md-primary); background: var(--md-surface); }
  .ma-theme-dark .ma-search-clear { color: var(--md-on-surface); background: var(--md-primary-container); }
  .ma-theme-dark .ma-sf-btn { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-dark .ma-sf-btn.active { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-action-btn { color: var(--md-primary); background: var(--md-surface); }
  .ma-theme-dark .ma-list-heading-title { color: var(--md-primary); }
  .ma-theme-dark .ma-app { background: var(--md-primary-container); }
  .ma-theme-dark .ma-dashboard-hero .ma-active-meta span { color: var(--md-primary); }
  .ma-theme-dark .ma-dashboard-record-card.is-blue { background: var(--md-primary-container); }
  .ma-theme-dark .ma-dashboard-record-icon.is-blue { color: var(--md-primary); }
  .ma-theme-dark .ma-dashboard-record-subtitle { color: var(--md-on-surface); }
  .ma-theme-dark .ma-sf-btn { color: var(--md-primary); background: var(--md-surface); }
  .ma-theme-dark .ma-sf-value { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-action-btn:active:not(:disabled) { background: var(--md-primary-container); }
  .ma-theme-dark .ma-sf-btn:active { background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-menu-button { color: var(--md-on-surface); background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-menu-button:active { background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-action-profile { background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-action-avatar { color: var(--md-primary); background: var(--md-primary-container); border: var(--md-outline); }
  .ma-theme-dark .ma-student-action-identity strong { color: var(--md-primary); }
  .ma-theme-dark .ma-student-action-identity small { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-action-status.is-completed { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-action-status.is-neutral { color: var(--md-on-surface); background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-action-meta span { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-dark .ma-student-action-meta svg { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-action-item { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-dark .ma-student-action-item:active { background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-action-icon.is-blue { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-action-icon.is-violet { color: var(--md-on-surface); background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-action-icon.is-mint { color: var(--md-on-surface); }
  .ma-theme-dark .ma-student-action-copy strong { color: var(--md-primary); }
  .ma-theme-dark .ma-student-action-copy small { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-action-item > svg { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-action-delete { color: var(--md-on-surface); }
  .ma-theme-dark .ma-student-action-delete small { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-action-delete > svg { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-settings-tab .ma-page-intro-icon { color: var(--md-primary); background: var(--md-surface); }
  .ma-theme-dark .ma-profile-card { background: var(--md-primary-container); }
  .ma-theme-dark .ma-profile-name { color: var(--md-primary); }
  .ma-theme-dark .ma-profile-role { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-profile-edit-btn { color: var(--md-primary); background: var(--md-surface); }
  .ma-theme-dark .ma-settings-group { background: var(--md-surface); }
  .ma-theme-dark .ma-settings-group-title { color: var(--md-primary); }
  .ma-theme-dark .ma-settings-item-title { color: var(--md-primary); }
  .ma-theme-dark .ma-segmented-control { background: var(--md-primary-container); }
  .ma-theme-dark .ma-page-size-options { background: var(--md-primary-container); }
  .ma-theme-dark .ma-segmented-control button.active { color: var(--md-primary); background: var(--md-surface); }
  .ma-theme-dark .ma-page-size-options button.active { color: var(--md-primary); background: var(--md-surface); }
  .ma-theme-dark .ma-settings-divider { background: var(--md-primary-container); }
  .ma-theme-dark .ma-toggle-icon { color: var(--md-on-surface); background: var(--md-primary-container); }
  .ma-theme-dark .ma-switch { background: var(--md-primary-container); }
  .ma-theme-dark .ma-settings-action > svg { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-logout-btn { color: var(--md-on-surface); }
  .ma-theme-dark .ma-nav-badge { background: var(--md-primary-container); border-color: var(--md-outline); }
  .ma-theme-dark .ma-sheet { background: var(--md-primary-container); }
  .ma-theme-dark .ma-sheet-handle { background: var(--md-primary-container); }
  .ma-theme-dark .ma-sheet-title { color: var(--md-primary); }
  .ma-theme-dark .ma-sheet-close { color: var(--md-on-surface); background: var(--md-primary-container); }
  .ma-theme-dark .ma-sheet--student-actions { background: var(--md-primary-container); }
  .ma-theme-dark .ma-sheet--profile-edit { background: var(--md-primary-container); }
  .ma-theme-dark .ma-sheet--student-actions .ma-sheet-title { color: var(--md-primary); }
  .ma-theme-dark .ma-sheet--profile-edit .ma-sheet-title { color: var(--md-primary); }
  .ma-theme-dark .ma-sheet--student-actions .ma-sheet-title-badge { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-sheet--profile-edit .ma-sheet-title-badge { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-sheet--student-actions .ma-sheet-close { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-dark .ma-sheet--profile-edit .ma-sheet-close { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-dark .ma-student-action-avatar { background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-action-eyebrow { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-action-username { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-action-status.is-neutral { color: var(--md-on-surface-variant); background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-actions-heading strong { color: var(--md-primary); }
  .ma-theme-dark .ma-student-actions-heading span { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-actions-count { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-dark .ma-student-action-item { background: var(--md-surface); }
  .ma-theme-dark .ma-student-action-arrow { color: var(--md-on-surface-variant); background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-action-delete-icon { color: var(--md-on-surface); }
  .ma-theme-dark .ma-student-action-delete-copy strong { color: var(--md-on-surface); }
  .ma-theme-dark .ma-student-action-delete-copy small { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-profile-edit-intro { background: var(--md-primary-container); }
  .ma-theme-dark .ma-profile-edit-intro-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-profile-edit-intro-copy strong { color: var(--md-primary); }
  .ma-theme-dark .ma-profile-edit-intro-copy span { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-profile-edit-tag { color: var(--md-on-surface); }
  .ma-theme-dark .ma-profile-edit-section { background: var(--md-surface); }
  .ma-theme-dark .ma-profile-edit-password-section { background: var(--md-surface); }
  .ma-theme-dark .ma-profile-edit-section-heading strong { color: var(--md-primary); }
  .ma-theme-dark .ma-profile-edit-section-heading > span { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-profile-edit-section-heading div > span { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-profile-edit-field > label { color: var(--md-on-surface); }
  .ma-theme-dark .ma-profile-edit-control { background: var(--md-primary-container); }
  .ma-theme-dark .ma-profile-edit-control:focus-within { background: var(--md-surface); }
  .ma-theme-dark .ma-profile-edit-control-icon { color: var(--md-on-surface-variant); background: var(--md-primary-container); }
  .ma-theme-dark .ma-profile-edit-control input { color: var(--md-primary); }
  .ma-theme-dark .ma-profile-edit-control input::placeholder { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-profile-edit-field-hint { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-profile-edit-field-hint svg { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-profile-edit-password-section { background: var(--md-primary-container); }
  .ma-theme-dark .ma-profile-edit-password-heading-icon { color: var(--md-on-surface); background: var(--md-primary-container); }
  .ma-theme-dark .ma-profile-edit-footer { background: var(--md-primary-container); }
  .ma-theme-dark .ma-profile-edit-cancel { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-dark .ma-profile-edit-save { background: var(--md-primary-container); }
  .ma-theme-dark .ma-active-tests-subtitle { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-active-test-card { background: var(--md-surface); }
  .ma-theme-dark .ma-active-test-title-copy strong { color: var(--md-primary); }
  .ma-theme-dark .ma-active-test-title-copy > span { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-active-test-title-copy i { background: var(--md-primary-container); }
  .ma-theme-dark .ma-active-test-live { color: var(--md-on-surface); }
  .ma-theme-dark .ma-active-test-overview { color: var(--md-on-surface); }
  .ma-theme-dark .ma-active-test-overview svg { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-active-test-progress { background: var(--md-primary-container); }
  .ma-theme-dark .ma-active-test-progress > span { background: var(--md-primary-container); }
  .ma-theme-dark .ma-active-test-stat-label { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-active-test-stats strong { color: var(--md-primary); }
  .ma-theme-dark .ma-active-test-stats strong small { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-active-test-stats .is-completed .ma-active-test-stat-label { color: var(--md-on-surface); }
  .ma-theme-dark .ma-active-test-stats .is-completed strong { color: var(--md-on-surface); }
  .ma-theme-dark .ma-active-test-stats .is-progress .ma-active-test-stat-label { color: var(--md-primary); }
  .ma-theme-dark .ma-active-test-stats .is-progress strong { color: var(--md-primary); }
  .ma-theme-dark .ma-active-test-stats .is-pending .ma-active-test-stat-label { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-active-test-stats .is-pending strong { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-active-test-manage { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-active-test-manage:active { background: var(--md-primary-container); }
  .ma-theme-dark .ma-active-tests-empty button { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-test-context-picker { background: var(--md-primary-container); }
  .ma-theme-dark .ma-test-context-picker-heading strong { color: var(--md-primary); }
  .ma-theme-dark .ma-test-context-picker-heading span { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-test-context-option { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-dark .ma-test-context-option.is-selected { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-test-context-option-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-test-context-option-copy strong { color: var(--md-primary); }
  .ma-theme-dark .ma-test-context-option-copy small { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-activation-context-label { color: var(--md-on-surface); }
  .ma-theme-dark .ma-action-btn.is-activate-all { color: var(--md-on-surface); }
  .ma-theme-dark .ma-action-btn.is-activate-all > svg { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-inline-action.is-primary { color: var(--md-on-surface); }
  .ma-theme-dark .ma-edit-input-icon { color: var(--md-on-surface); background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-action-test-context { background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-action-test-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-action-test-context small { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-action-test-context strong { color: var(--md-primary); }
  .ma-theme-dark .ma-sheet--edit-student { background: var(--md-primary-container); }
  .ma-theme-dark .ma-sheet--edit-student .ma-sheet-title { color: var(--md-primary); }
  .ma-theme-dark .ma-sheet--edit-student .ma-edit-hero { background: var(--md-primary-container); }
  .ma-theme-dark .ma-sheet--edit-student .ma-edit-hero-avatar { border: var(--md-outline); }
  .ma-theme-dark .ma-sheet--edit-student .ma-edit-field-label { color: var(--md-on-surface); }
  .ma-theme-dark .ma-sheet--edit-student .ma-edit-current-card { background: var(--md-surface); }
  .ma-theme-dark .ma-sheet--edit-student .ma-edit-current-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-sheet--edit-student .ma-edit-input-wrap { background: var(--md-surface); }
  .ma-theme-dark .ma-sheet--edit-student .ma-edit-input { color: var(--md-primary); }
  .ma-theme-dark .ma-sheet--edit-student .ma-edit-actions { background: var(--md-primary-container); }
  .ma-theme-dark .ma-sheet--premium-student { background: var(--md-primary-container); }
  .ma-theme-dark .ma-sheet--premium-edit-student { background: var(--md-primary-container); }
  .ma-theme-dark .ma-sheet--activation-confirm { background: var(--md-primary-container); }
  .ma-theme-dark .ma-sheet--premium-student .ma-sheet-title { color: var(--md-primary); }
  .ma-theme-dark .ma-sheet--premium-edit-student .ma-sheet-title { color: var(--md-primary); }
  .ma-theme-dark .ma-sheet--activation-confirm .ma-sheet-title { color: var(--md-primary); }
  .ma-theme-dark .ma-sheet--premium-student .ma-sheet-title-badge { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-sheet--premium-edit-student .ma-sheet-title-badge { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-sheet--activation-confirm .ma-sheet-title-badge { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-sheet--premium-student .ma-sheet-close { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-dark .ma-sheet--premium-edit-student .ma-sheet-close { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-dark .ma-sheet--activation-confirm .ma-sheet-close { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-dark .ma-student-action-premium { color: var(--md-primary); }
  .ma-theme-dark .ma-student-edit-premium { color: var(--md-primary); }
  .ma-theme-dark .ma-activation-confirm-layout { color: var(--md-primary); }
  .ma-theme-dark .ma-student-profile-hero { background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-profile-avatar { background: var(--md-primary-container); border: var(--md-outline); }
  .ma-theme-dark .ma-student-profile-eyebrow { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-profile-copy strong { color: var(--md-primary); }
  .ma-theme-dark .ma-student-profile-copy small { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-profile-status.is-completed { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-profile-status.is-neutral { color: var(--md-on-surface-variant); background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-detail-item { background: var(--md-surface); }
  .ma-theme-dark .ma-student-detail-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-detail-copy small { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-detail-copy strong { color: var(--md-on-surface); }
  .ma-theme-dark .ma-student-selected-test { background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-selected-test-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-selected-test small { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-selected-test strong { color: var(--md-primary); }
  .ma-theme-dark .ma-student-selected-test-arrow { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-actions-section-heading small { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-actions-section-heading strong { color: var(--md-primary); }
  .ma-theme-dark .ma-student-actions-section-heading > span { color: var(--md-on-surface-variant); background: var(--md-surface); }
  .ma-theme-dark .ma-student-action-premium-item { color: var(--md-primary); background: var(--md-surface); }
  .ma-theme-dark .ma-student-action-premium-item:active { background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-action-premium-icon.is-blue { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-action-premium-icon.is-violet { color: var(--md-on-surface); background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-action-premium-icon.is-mint { color: var(--md-on-surface); }
  .ma-theme-dark .ma-student-action-premium-copy strong { color: var(--md-primary); }
  .ma-theme-dark .ma-student-action-premium-copy small { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-action-premium-arrow { color: var(--md-on-surface-variant); background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-delete-premium { color: var(--md-on-surface); }
  .ma-theme-dark .ma-student-delete-premium-icon { color: var(--md-on-surface); }
  .ma-theme-dark .ma-student-delete-premium strong { color: var(--md-on-surface); }
  .ma-theme-dark .ma-student-delete-premium small { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-delete-premium > svg { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-edit-summary { background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-edit-avatar { background: var(--md-primary-container); border: var(--md-outline); }
  .ma-theme-dark .ma-student-edit-summary-copy small { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-edit-summary-copy strong { color: var(--md-primary); }
  .ma-theme-dark .ma-student-edit-summary-copy span { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-edit-field-card { background: var(--md-surface); }
  .ma-theme-dark .ma-student-edit-field-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-edit-field-heading small { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-edit-field-heading strong { color: var(--md-primary); }
  .ma-theme-dark .ma-student-edit-current { background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-edit-current small { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-edit-current strong { color: var(--md-on-surface); }
  .ma-theme-dark .ma-student-edit-input-group label { color: var(--md-on-surface); }
  .ma-theme-dark .ma-student-edit-control { color: var(--md-on-surface-variant); background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-edit-control:focus-within { background: var(--md-surface); }
  .ma-theme-dark .ma-student-edit-control input { color: var(--md-primary); }
  .ma-theme-dark .ma-student-edit-control select { color: var(--md-primary); }
  .ma-theme-dark .ma-student-edit-control input::placeholder { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-edit-hint { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-edit-hint svg { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-edit-cancel { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-dark .ma-student-edit-save { background: var(--md-primary-container); }
  .ma-theme-dark .ma-activation-confirm-hero { background: var(--md-primary-container); }
  .ma-theme-dark .ma-activation-confirm-icon { color: var(--md-primary); background: var(--md-primary-container); border: var(--md-outline); }
  .ma-theme-dark .ma-activation-confirm-eyebrow { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-activation-confirm-copy strong { color: var(--md-primary); }
  .ma-theme-dark .ma-activation-confirm-copy small { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-activation-confirm-test { background: var(--md-surface); }
  .ma-theme-dark .ma-activation-confirm-test-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-activation-confirm-test small { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-activation-confirm-test strong { color: var(--md-primary); }
  .ma-theme-dark .ma-activation-confirm-total { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-activation-confirm-total strong { color: var(--md-primary); }
  .ma-theme-dark .ma-activation-confirm-total span { color: var(--md-on-surface); }
  .ma-theme-dark .ma-activation-confirm-breakdown > div { background: var(--md-surface); }
  .ma-theme-dark .ma-activation-confirm-breakdown .is-new .ma-activation-confirm-breakdown-icon { color: var(--md-on-surface); }
  .ma-theme-dark .ma-activation-confirm-breakdown .is-returning .ma-activation-confirm-breakdown-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-activation-confirm-breakdown small { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-activation-confirm-breakdown strong { color: var(--md-on-surface); }
  .ma-theme-dark .ma-activation-confirm-note { color: var(--md-on-surface-variant); background: var(--md-primary-container); }
  .ma-theme-dark .ma-activation-confirm-note svg { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-activation-confirm-cancel { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-dark .ma-activation-confirm-submit { background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-scope-switch { background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-scope-switch button { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-student-scope-switch button.is-active { color: var(--md-primary); background: var(--md-surface); }
  .ma-theme-dark .ma-student-scope-switch button span { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-load-more { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-load-more svg { color: var(--md-primary); }
  .ma-theme-dark .ma-result-percentage.pass { color: var(--md-on-surface); }
  .ma-theme-dark .ma-result-percentage.fail { color: var(--md-on-surface); }
  .ma-theme-dark .ma-result-student-score { color: var(--md-on-surface); }
  .ma-theme-dark .ma-result-student-score svg { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-result-student-score strong { color: var(--md-primary); }
  .ma-theme-dark .ma-result-student-progress { background: var(--md-primary-container); }
  .ma-theme-dark .ma-logout-btn { background: var(--md-primary-container); }
  .ma-theme-dark .ma-student-profile-status.is-progress { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-load-more-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-load-more-copy strong { color: var(--md-primary); }
  .ma-theme-dark .ma-load-more-copy small { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-result-student-footer .ma-latest-date strong { color: var(--md-primary); }

  /* Light theme surfaces now use the supplied Material palette rather than the legacy green/teal tints. */
  .ma-theme-light .ma-topbar { background: rgba(248,250,252,.94); }
  .ma-theme-light .ma-main { background: transparent; }
  .ma-theme-light .ma-student-card,
  .ma-theme-light .ma-student-list-card,
  .ma-theme-light .ma-test-card,
  .ma-theme-light .ma-result-card,
  .ma-theme-light .ma-result-student-card,
  .ma-theme-light .ma-stats-card,
  .ma-theme-light .ma-profile-card,
  .ma-theme-light .ma-settings-group,
  .ma-theme-light .ma-dashboard-record-card,
  .ma-theme-light .ma-latest-student-card,
  .ma-theme-light .ma-active-test-card,
  .ma-theme-light .ma-student-profile-hero,
  .ma-theme-light .ma-student-selected-test,
  .ma-theme-light .ma-student-edit-field-card {
    background-color: var(--md-surface);
    border-color: var(--md-outline);
  }
  .ma-theme-light .ma-section-title,
  .ma-theme-light .ma-list-heading-title,
  .ma-theme-light .ma-student-name,
  .ma-theme-light .ma-test-title,
  .ma-theme-light .ma-result-name,
  .ma-theme-light .ma-profile-name,
  .ma-theme-light .ma-settings-group-title,
  .ma-theme-light .ma-settings-item-title { color: var(--md-on-surface); }
  .ma-theme-light .ma-section-subtitle,
  .ma-theme-light .ma-list-heading-sub,
  .ma-theme-light .ma-student-meta,
  .ma-theme-light .ma-settings-item-sub,
  .ma-theme-light .ma-settings-group-sub { color: var(--md-on-surface-variant); }
  .ma-theme-light .ma-profile-edit-save,
  .ma-theme-light .ma-btn-primary,
  .ma-theme-light .ma-hero-cta { background: var(--md-primary); border-color: var(--md-primary); color: var(--md-on-primary); }
  .ma-theme-light .ma-nav-item.active { color: var(--md-on-primary-container); background: var(--md-primary-container); border-color: transparent; }
  .ma-theme-light .ma-nav-item.active .ma-nav-icon-wrapper { color: var(--md-on-primary-container); }
  .ma-theme-light .ma-toggle-row.is-on .ma-switch { background: var(--md-secondary); }
  .ma-theme-light .ma-logout-btn { color: var(--md-on-primary); background: var(--md-primary); border-color: var(--md-primary); }

  /* Dark canvas, cards, text, form controls and sheets. */
  .ma-theme-dark .ma-topbar { background: rgba(11,17,32,.92); border-color: rgba(51,65,85,.72); }
  .ma-theme-dark .ma-topbar-user-name,
  .ma-theme-dark .ma-topbar-user-role { color: var(--md-on-surface); }
  .ma-theme-dark .ma-topbar-refresh { color: var(--md-primary); background: var(--md-surface); border-color: var(--md-outline); }
  .ma-theme-dark .ma-main { background: transparent; }
  .ma-theme-dark .ma-student-card,
  .ma-theme-dark .ma-student-list-card,
  .ma-theme-dark .ma-test-card,
  .ma-theme-dark .ma-result-card,
  .ma-theme-dark .ma-result-student-card,
  .ma-theme-dark .ma-stats-card,
  .ma-theme-dark .ma-profile-card,
  .ma-theme-dark .ma-settings-group,
  .ma-theme-dark .ma-dashboard-record-card,
  .ma-theme-dark .ma-latest-student-card,
  .ma-theme-dark .ma-active-test-card,
  .ma-theme-dark .ma-student-profile-hero,
  .ma-theme-dark .ma-student-selected-test,
  .ma-theme-dark .ma-student-edit-field-card,
  .ma-theme-dark .ma-test-context-picker,
  .ma-theme-dark .ma-test-context-option,
  .ma-theme-dark .ma-dashboard-empty,
  .ma-theme-dark .ma-empty,
  .ma-theme-dark .ma-load-more,
  .ma-theme-dark .ma-settings-action,
  .ma-theme-dark .ma-sort-filter-bar,
  .ma-theme-dark .ma-student-scope-switch,
  .ma-theme-dark .ma-segmented-control,
  .ma-theme-dark .ma-page-size-options {
    color: var(--md-on-surface);
    background: var(--md-surface);
    border-color: var(--md-outline);
    box-shadow: 0 5px 20px rgba(0,0,0,.16);
  }
  .ma-theme-dark .ma-dashboard-hero,
  .ma-theme-dark .ma-active-test-overview,
  .ma-theme-dark .ma-activation-confirm-hero,
  .ma-theme-dark .ma-student-action-premium,
  .ma-theme-dark .ma-student-edit-premium {
    color: var(--md-on-surface);
    background: linear-gradient(145deg,#192943 0%,#162032 100%);
    border-color: var(--md-outline);
  }
  .ma-theme-dark .ma-section-title,
  .ma-theme-dark .ma-list-heading-title,
  .ma-theme-dark .ma-student-name,
  .ma-theme-dark .ma-test-title,
  .ma-theme-dark .ma-result-name,
  .ma-theme-dark .ma-profile-name,
  .ma-theme-dark .ma-settings-group-title,
  .ma-theme-dark .ma-settings-item-title,
  .ma-theme-dark .ma-sheet-title,
  .ma-theme-dark .ma-sheet-header-text,
  .ma-theme-dark .ma-student-profile-copy,
  .ma-theme-dark .ma-student-detail-copy,
  .ma-theme-dark .ma-student-action-premium-copy,
  .ma-theme-dark .ma-student-edit-summary-copy,
  .ma-theme-dark .ma-dashboard-record-title,
  .ma-theme-dark .ma-dashboard-record-value,
  .ma-theme-dark .ma-latest-student-name,
  .ma-theme-dark .ma-active-title,
  .ma-theme-dark .ma-active-test-title-copy,
  .ma-theme-dark .ma-stats-card-title,
  .ma-theme-dark .ma-stats-big-value,
  .ma-theme-dark .ma-student-action-copy strong,
  .ma-theme-dark .ma-profile-edit-intro-copy strong,
  .ma-theme-dark .ma-profile-edit-section-heading strong,
  .ma-theme-dark .ma-profile-edit-field label { color: var(--md-on-surface) !important; }
  .ma-theme-dark .ma-section-kicker,
  .ma-theme-dark .ma-section-subtitle,
  .ma-theme-dark .ma-list-heading-sub,
  .ma-theme-dark .ma-student-meta,
  .ma-theme-dark .ma-settings-item-sub,
  .ma-theme-dark .ma-settings-group-sub,
  .ma-theme-dark .ma-profile-role,
  .ma-theme-dark .ma-student-action-copy small,
  .ma-theme-dark .ma-student-profile-eyebrow,
  .ma-theme-dark .ma-profile-edit-field-hint,
  .ma-theme-dark .ma-profile-edit-intro-copy span,
  .ma-theme-dark .ma-dashboard-record-subtitle,
  .ma-theme-dark .ma-latest-student-subtitle,
  .ma-theme-dark .ma-active-test-stat-label,
  .ma-theme-dark .ma-sheet-subtitle,
  .ma-theme-dark .ma-settings-footer { color: var(--md-on-surface-variant) !important; }
  .ma-theme-dark .ma-sheet,
  .ma-theme-dark .ma-sheet--premium-student,
  .ma-theme-dark .ma-sheet--premium-edit-student,
  .ma-theme-dark .ma-sheet--profile-edit,
  .ma-theme-dark .ma-sheet--activation-confirm,
  .ma-theme-dark .ma-sheet--student-actions {
    color: var(--md-on-surface);
    background: var(--md-surface);
    border-color: var(--md-outline);
  }
  .ma-theme-dark .ma-sheet-header,
  .ma-theme-dark .ma-profile-edit-footer,
  .ma-theme-dark .ma-student-edit-actions { background: var(--md-surface); border-color: var(--md-outline); }
  .ma-theme-dark .ma-sheet-overlay { background: rgba(2,6,15,.72); }
  .ma-theme-dark .ma-sheet-handle { background: #475569; }
  .ma-theme-dark .ma-sheet-close,
  .ma-theme-dark .ma-sheet-list-item,
  .ma-theme-dark .ma-profile-edit-cancel,
  .ma-theme-dark .ma-student-edit-cancel,
  .ma-theme-dark .ma-edit-btn.ghost {
    color: var(--md-on-surface-variant);
    background: var(--md-surface-variant);
    border-color: var(--md-outline);
  }
  .ma-theme-dark .ma-sheet-list-item.active,
  .ma-theme-dark .ma-test-context-option.active,
  .ma-theme-dark .ma-student-scope-switch button.active,
  .ma-theme-dark .ma-segmented-control button.active,
  .ma-theme-dark .ma-page-size-options button.active {
    color: var(--md-on-primary-container);
    background: var(--md-primary-container);
    border-color: transparent;
  }
  .ma-theme-dark input,
  .ma-theme-dark textarea,
  .ma-theme-dark select,
  .ma-theme-dark .ma-profile-edit-control,
  .ma-theme-dark .ma-student-edit-control,
  .ma-theme-dark .ma-edit-input,
  .ma-theme-dark .ma-search-wrapper {
    color: var(--md-on-surface);
    background: var(--md-surface-variant);
    border-color: var(--md-outline);
    caret-color: var(--md-primary);
  }
  .ma-theme-dark input::placeholder,
  .ma-theme-dark textarea::placeholder,
  .ma-theme-dark .ma-search-input::placeholder { color: var(--md-on-surface-variant); opacity: 1; }
  .ma-theme-dark option { color: var(--md-on-surface); background: var(--md-surface); }
  .ma-theme-dark .ma-toggle-row { border-color: var(--md-outline); }
  .ma-theme-dark .ma-toggle-title { color: var(--md-on-surface); }
  .ma-theme-dark .ma-toggle-description { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-toggle-icon,
  .ma-theme-dark .ma-settings-group-icon,
  .ma-theme-dark .ma-settings-action-icon,
  .ma-theme-dark .ma-page-intro-icon,
  .ma-theme-dark .ma-profile-edit-intro-icon,
  .ma-theme-dark .ma-profile-edit-control-icon,
  .ma-theme-dark .ma-student-edit-field-icon,
  .ma-theme-dark .ma-student-detail-icon {
    color: var(--md-primary);
    background: var(--md-primary-container);
    border-color: var(--md-outline);
  }
  .ma-theme-dark .ma-switch { background: #46556B; }
  .ma-theme-dark .ma-toggle-row.is-on .ma-switch { background: var(--md-secondary); }
  .ma-theme-dark .ma-settings-divider { background: var(--md-outline); }
  .ma-theme-dark .ma-settings-action { border-color: var(--md-outline); }
  .ma-theme-dark .ma-settings-action > svg { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-profile-edit-password-section { background: var(--md-surface-variant); border-color: var(--md-outline); }
  .ma-theme-dark .ma-profile-edit-password-heading-icon { color: var(--md-primary); background: var(--md-primary-container); }
  .ma-theme-dark .ma-profile-edit-save,
  .ma-theme-dark .ma-btn-primary,
  .ma-theme-dark .ma-hero-cta,
  .ma-theme-dark .ma-student-edit-save,
  .ma-theme-dark .ma-activation-confirm-submit { color: var(--md-on-primary); background: var(--md-primary); border-color: var(--md-primary); }
  .ma-theme-dark .ma-logout-btn { color: var(--md-on-primary); background: var(--md-primary); border-color: var(--md-primary); box-shadow: 0 7px 20px rgba(77,119,199,.22); }
  .ma-theme-dark .ma-logout-btn svg { color: var(--md-on-primary); }
  .ma-theme-dark .ma-btn-secondary,
  .ma-theme-dark .ma-back-btn { color: var(--md-on-surface); background: var(--md-surface-variant); border-color: var(--md-outline); }
  .ma-theme-dark .ma-nav-badge { border-color: var(--md-surface); }
  .ma-theme-dark .ma-student-profile-status.is-progress { color: #ADC6F5; background: rgba(74,119,199,.18); border-color: rgba(173,198,245,.28); }
  .ma-theme-dark .ma-student-profile-status.is-active,
  .ma-theme-dark .ma-student-action-status.is-active { color: #6EE7B7; background: rgba(16,185,129,.13); border-color: rgba(16,185,129,.28); }
  .ma-theme-dark .ma-student-action-status.is-completed { color: #A7C5F7; background: rgba(74,119,199,.16); border-color: rgba(173,198,245,.25); }
  .ma-theme-dark .ma-result-percentage.pass { color: #6EE7B7; background: rgba(16,185,129,.13); border-color: rgba(16,185,129,.28); }
  .ma-theme-dark .ma-result-percentage.fail { color: #FCA5A5; background: rgba(239,68,68,.13); border-color: rgba(239,68,68,.28); }
  .ma-theme-dark .ma-empty,
  .ma-theme-dark .ma-dashboard-empty { background: var(--md-surface-variant); border-color: var(--md-outline); }
  .ma-theme-dark .ma-empty-title,
  .ma-theme-dark .ma-empty-sub { color: var(--md-on-surface-variant); }

  /* Apple Music / iOS 26 navigation: four-item translucent capsule + detached search orb. */
  .ma-bottom-nav {
    width: min(calc(100% - 28px), 530px);
    max-width: calc(100% - 28px);
    min-height: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }
  .ma-nav-pill {
    min-width: 0;
    flex: 1 1 auto;
    display: grid;
    grid-template-columns: repeat(4,minmax(0,1fr));
    align-items: center;
    gap: 3px;
    padding: 6px;
    border: 1px solid rgba(203,213,225,.72);
    border-radius: 999px;
    background: rgba(255,255,255,.93);
    box-shadow: 0 10px 30px rgba(15,23,42,.11), inset 0 1px 0 rgba(255,255,255,.92);
    backdrop-filter: blur(24px) saturate(1.4);
    -webkit-backdrop-filter: blur(24px) saturate(1.4);
  }
  .ma-nav-item {
    width: 100%;
    min-width: 0;
    height: 58px;
    flex: initial;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    padding: 5px 2px;
    border: 0;
    border-radius: 999px;
    color: #64748B;
    background: transparent;
    box-shadow: none;
    transition: background .18s ease,color .18s ease,transform .18s ease;
  }
  .ma-nav-item.active {
    width: 100%;
    flex: initial;
    padding: 5px 2px;
    color: #123066;
    background: #DBE6F8;
    box-shadow: inset 0 1px 0 rgba(255,255,255,.75);
  }
  .ma-nav-icon-wrapper { width: 25px; height: 25px; display: grid; place-items: center; }
  .ma-nav-icon-wrapper svg { width: 23px; height: 23px; stroke-width: 1.9; }
  .ma-nav-item.active .ma-nav-icon-wrapper { color: #123066; }
  .ma-nav-item.active .ma-nav-icon-wrapper svg { width: 24px; height: 24px; stroke-width: 2.1; }
  .ma-nav-label,
  .ma-nav-item.active .ma-nav-label {
    display: block;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    color: inherit;
    font-size: 9px;
    line-height: 1.2;
    font-weight: 800;
    white-space: nowrap;
  }
  .ma-nav-badge { top: -3px; left: -7px; min-width: 16px; height: 16px; border: 2px solid #FFFFFF; border-radius: 999px; background: #EF4444; font-size: 8px; }
  .ma-nav-search-button {
    width: 62px;
    height: 62px;
    flex: 0 0 62px;
    display: grid;
    place-items: center;
    border: 1px solid rgba(203,213,225,.72);
    border-radius: 50%;
    color: #0F172A;
    background: rgba(255,255,255,.94);
    box-shadow: 0 10px 30px rgba(15,23,42,.11), inset 0 1px 0 rgba(255,255,255,.92);
    backdrop-filter: blur(24px) saturate(1.4);
    -webkit-backdrop-filter: blur(24px) saturate(1.4);
    transition: transform .18s ease,background .18s ease,color .18s ease;
  }
  .ma-nav-search-button:active { transform: scale(.94); }
  .ma-nav-search-button.is-active { color: #123066; background: #DBE6F8; border-color: #B7CBEA; }
  .ma-theme-dark .ma-nav-pill,
  .ma-theme-dark .ma-nav-search-button {
    color: var(--md-on-surface);
    background: rgba(22,32,50,.94);
    border-color: rgba(51,65,85,.9);
    box-shadow: 0 12px 32px rgba(0,0,0,.32), inset 0 1px 0 rgba(255,255,255,.045);
  }
  .ma-theme-dark .ma-nav-item { color: var(--md-on-surface-variant); }
  .ma-theme-dark .ma-nav-item.active,
  .ma-theme-dark .ma-nav-search-button.is-active { color: var(--md-on-primary-container); background: var(--md-primary-container); border-color: transparent; }
  .ma-theme-dark .ma-nav-item.active .ma-nav-icon-wrapper { color: var(--md-on-primary-container); }
  .ma-theme-dark .ma-nav-badge { border-color: var(--md-surface); }

  @media (max-width: 380px) {
    .ma-bottom-nav { width: calc(100% - 20px); max-width: calc(100% - 20px); gap: 7px; }
    .ma-nav-pill { gap: 1px; padding: 5px; }
    .ma-nav-item { height: 55px; gap: 2px; }
    .ma-nav-icon-wrapper { width: 22px; height: 22px; }
    .ma-nav-icon-wrapper svg { width: 21px; height: 21px; }
    .ma-nav-label,.ma-nav-item.active .ma-nav-label { font-size: 8px; }
    .ma-nav-search-button { width: 56px; height: 56px; flex-basis: 56px; }
  }


  /* ============================================================
     ELITE COLOR SYSTEM V2 — HIGH CONTRAST, CONSISTENT ACTIONS
     This final layer intentionally supersedes legacy component colors.
  ============================================================ */
  .ma-app.ma-theme-light {
    color-scheme: light;
    --md-brand: #4A77C7;
    --md-primary: #315FA8;
    --md-on-primary: #FFFFFF;
    --md-primary-container: #E6EFFD;
    --md-on-primary-container: #163B70;
    --md-secondary: #176F67;
    --md-on-secondary: #FFFFFF;
    --md-secondary-container: #D9F0EC;
    --md-on-secondary-container: #104A43;
    --md-tertiary: #A95A16;
    --md-on-tertiary: #FFFFFF;
    --md-background: #F5F8FD;
    --md-on-background: #14233B;
    --md-surface: #FFFFFF;
    --md-on-surface: #14233B;
    --md-surface-variant: #EDF2F9;
    --md-on-surface-variant: #465A75;
    --md-outline: #C7D3E4;
    --md-success: #157347;
    --md-on-success: #FFFFFF;
    --md-success-container: #E3F4EA;
    --md-on-success-container: #155C3A;
    --md-error: #B42318;
    --md-on-error: #FFFFFF;
    --md-error-container: #FEE4E2;
    --md-on-error-container: #912018;
    --md-warning: #9A5B0B;
    --md-on-warning: #FFFFFF;
    --md-warning-container: #FFF0D2;
    --md-on-warning-container: #713F0A;
    --elite-bg: #F5F8FD;
    --elite-surface: #FFFFFF;
    --elite-surface-raised: #FFFFFF;
    --elite-surface-soft: #EDF2F9;
    --elite-text: #14233B;
    --elite-text-strong: #10213A;
    --elite-text-secondary: #465A75;
    --elite-text-muted: #667892;
    --elite-border: #C7D3E4;
    --elite-border-soft: #E3EAF3;
    --elite-primary: #315FA8;
    --elite-on-primary: #FFFFFF;
    --elite-primary-hover: #264D89;
    --elite-primary-soft: #E6EFFD;
    --elite-on-primary-soft: #163B70;
    --elite-secondary: #176F67;
    --elite-on-secondary: #FFFFFF;
    --elite-secondary-soft: #D9F0EC;
    --elite-on-secondary-soft: #104A43;
    --elite-success: #157347;
    --elite-on-success: #FFFFFF;
    --elite-success-soft: #E3F4EA;
    --elite-on-success-soft: #155C3A;
    --elite-danger: #B42318;
    --elite-on-danger: #FFFFFF;
    --elite-danger-soft: #FEE4E2;
    --elite-on-danger-soft: #912018;
    --elite-warning: #9A5B0B;
    --elite-on-warning: #FFFFFF;
    --elite-warning-soft: #FFF0D2;
    --elite-on-warning-soft: #713F0A;
    --elite-disabled-bg: #E7EDF5;
    --elite-disabled-text: #52647D;
    --elite-focus: rgba(49,95,168,.28);
    background: var(--elite-bg) !important;
    color: var(--elite-text) !important;
  }

  .ma-app.ma-theme-dark {
    color-scheme: dark;
    --md-brand: #ADC6F5;
    --md-primary: #ADC6F5;
    --md-on-primary: #123066;
    --md-primary-container: #254A8A;
    --md-on-primary-container: #F0F5FF;
    --md-secondary: #70D6C7;
    --md-on-secondary: #073B35;
    --md-secondary-container: #164D49;
    --md-on-secondary-container: #CFF7EF;
    --md-tertiary: #FFC18D;
    --md-on-tertiary: #472500;
    --md-background: #0B1120;
    --md-on-background: #F1F5F9;
    --md-surface: #162032;
    --md-on-surface: #F1F5F9;
    --md-surface-variant: #202D43;
    --md-on-surface-variant: #C3CFDE;
    --md-outline: #43536B;
    --md-success: #70D6A0;
    --md-on-success: #083D2A;
    --md-success-container: #174D3B;
    --md-on-success-container: #C5F5D9;
    --md-error: #FF9B91;
    --md-on-error: #541712;
    --md-error-container: #632824;
    --md-on-error-container: #FFDAD5;
    --md-warning: #FFD18A;
    --md-on-warning: #4B2C06;
    --md-warning-container: #604218;
    --md-on-warning-container: #FFE8BD;
    --elite-bg: #0B1120;
    --elite-surface: #162032;
    --elite-surface-raised: #1B2940;
    --elite-surface-soft: #202D43;
    --elite-text: #F1F5F9;
    --elite-text-strong: #FFFFFF;
    --elite-text-secondary: #C3CFDE;
    --elite-text-muted: #A8B6C9;
    --elite-border: #43536B;
    --elite-border-soft: #2D3B52;
    --elite-primary: #ADC6F5;
    --elite-on-primary: #123066;
    --elite-primary-hover: #C2D5F8;
    --elite-primary-soft: #254A8A;
    --elite-on-primary-soft: #F0F5FF;
    --elite-secondary: #70D6C7;
    --elite-on-secondary: #073B35;
    --elite-secondary-soft: #164D49;
    --elite-on-secondary-soft: #CFF7EF;
    --elite-success: #70D6A0;
    --elite-on-success: #083D2A;
    --elite-success-soft: #174D3B;
    --elite-on-success-soft: #C5F5D9;
    --elite-danger: #FF9B91;
    --elite-on-danger: #541712;
    --elite-danger-soft: #632824;
    --elite-on-danger-soft: #FFDAD5;
    --elite-warning: #FFD18A;
    --elite-on-warning: #4B2C06;
    --elite-warning-soft: #604218;
    --elite-on-warning-soft: #FFE8BD;
    --elite-disabled-bg: #2B374A;
    --elite-disabled-text: #B1BDCE;
    --elite-focus: rgba(173,198,245,.36);
    background: var(--elite-bg) !important;
    color: var(--elite-text) !important;
  }

  /* App foundations and high-contrast text roles. */
  .ma-app,
  .ma-app .ma-main {
    background: var(--elite-bg) !important;
    color: var(--elite-text) !important;
  }
  .ma-app button { font-family: inherit; }
  .ma-app .ma-section-title,
  .ma-app .ma-list-heading-title,
  .ma-app .ma-settings-group-title,
  .ma-app .ma-profile-name,
  .ma-app .ma-student-name,
  .ma-app .ma-latest-student-name,
  .ma-app .ma-result-name,
  .ma-app .ma-test-title,
  .ma-app .ma-detail-title,
  .ma-app .ma-active-title,
  .ma-app .ma-student-edit-title {
    color: var(--elite-text-strong) !important;
  }
  .ma-app .ma-section-subtitle,
  .ma-app .ma-list-heading-sub,
  .ma-app .ma-settings-group-sub,
  .ma-app .ma-settings-item-sub,
  .ma-app .ma-latest-student-subtitle,
  .ma-app .ma-meta-item,
  .ma-app .ma-profile-role,
  .ma-app .ma-settings-footer,
  .ma-app .ma-student-edit-hint {
    color: var(--elite-text-secondary) !important;
  }

  /* Surfaces, sheets and cards use the same neutral hierarchy. */
  .ma-app .ma-latest-student-card,
  .ma-app .ma-student-card,
  .ma-app .ma-profile-card,
  .ma-app .ma-settings-group,
  .ma-app .ma-stats-hero-item,
  .ma-app .ma-result-student-card,
  .ma-app .ma-detail-title-card,
  .ma-app .ma-active-test-card,
  .ma-app .ma-student-profile-hero,
  .ma-app .ma-student-selected-test,
  .ma-app .ma-student-edit-field-card,
  .ma-app .ma-student-action-profile,
  .ma-app .ma-activation-confirm-test,
  .ma-app .ma-activation-confirm-breakdown > div,
  .ma-app .ma-edit-current-card {
    color: var(--elite-text) !important;
    background: var(--elite-surface) !important;
    border-color: var(--elite-border-soft) !important;
  }
  .ma-app .ma-sheet,
  .ma-app .ma-sheet--student-actions,
  .ma-app .ma-sheet--profile-edit,
  .ma-app .ma-sheet--premium-student {
    color: var(--elite-text) !important;
    background: var(--elite-surface) !important;
    border-color: var(--elite-border) !important;
  }
  .ma-app .ma-student-action-item,
  .ma-app .ma-student-edit-section,
  .ma-app .ma-profile-edit-section,
  .ma-app .ma-profile-edit-password-section,
  .ma-app .ma-activation-confirm-note,
  .ma-app .ma-edit-current-card {
    color: var(--elite-text) !important;
    background: var(--elite-surface-soft) !important;
    border-color: var(--elite-border-soft) !important;
  }
  .ma-app .ma-student-action-copy strong,
  .ma-app .ma-student-edit-field-heading,
  .ma-app .ma-profile-edit-section-heading strong,
  .ma-app .ma-activation-confirm-test strong,
  .ma-app .ma-activation-confirm-copy strong,
  .ma-app .ma-activation-confirm-breakdown strong,
  .ma-app .ma-edit-current-text {
    color: var(--elite-text-strong) !important;
  }
  .ma-app .ma-student-action-copy small,
  .ma-app .ma-profile-edit-section-heading span,
  .ma-app .ma-activation-confirm-copy small,
  .ma-app .ma-activation-confirm-test small,
  .ma-app .ma-activation-confirm-breakdown small,
  .ma-app .ma-activation-confirm-note {
    color: var(--elite-text-secondary) !important;
  }

  /* PRIMARY ACTIONS — always pair the fill with its correct foreground. */
  .ma-app .ma-btn-primary,
  .ma-app .ma-edit-btn.primary,
  .ma-app .ma-profile-edit-save,
  .ma-app .ma-student-edit-save,
  .ma-app .ma-activation-confirm-submit,
  .ma-app .ma-hero-cta,
  .ma-app .ma-action-btn.is-activate-all,
  .ma-app .ma-action-btn.full,
  .ma-app .ma-activate-btn,
  .ma-app .ma-student-inline-action.is-primary,
  .ma-app .ma-logout-btn {
    color: var(--elite-on-primary) !important;
    -webkit-text-fill-color: var(--elite-on-primary) !important;
    background: var(--elite-primary) !important;
    border: 1px solid var(--elite-primary) !important;
    box-shadow: 0 5px 15px rgba(35,75,130,.16) !important;
  }
  .ma-app .ma-btn-primary svg,
  .ma-app .ma-edit-btn.primary svg,
  .ma-app .ma-profile-edit-save svg,
  .ma-app .ma-student-edit-save svg,
  .ma-app .ma-activation-confirm-submit svg,
  .ma-app .ma-hero-cta svg,
  .ma-app .ma-action-btn.is-activate-all svg,
  .ma-app .ma-action-btn.full svg,
  .ma-app .ma-activate-btn svg,
  .ma-app .ma-student-inline-action.is-primary svg,
  .ma-app .ma-logout-btn svg {
    color: var(--elite-on-primary) !important;
    stroke: currentColor !important;
  }
  .ma-app .ma-logout-btn span { color: var(--elite-on-primary) !important; -webkit-text-fill-color: var(--elite-on-primary) !important; }
  .ma-app .ma-btn-primary *,
  .ma-app .ma-edit-btn.primary *,
  .ma-app .ma-profile-edit-save *,
  .ma-app .ma-student-edit-save *,
  .ma-app .ma-activation-confirm-submit *,
  .ma-app .ma-hero-cta *,
  .ma-app .ma-action-btn.is-activate-all *,
  .ma-app .ma-action-btn.full *,
  .ma-app .ma-activate-btn *,
  .ma-app .ma-student-inline-action.is-primary *,
  .ma-app .ma-logout-btn * {
    color: var(--elite-on-primary) !important;
    -webkit-text-fill-color: var(--elite-on-primary) !important;
  }
  .ma-app .ma-action-btn:not(.is-activate-all):not(.full) > span,
  .ma-app .ma-sf-btn > span,
  .ma-app .ma-sf-value { color: var(--elite-text-secondary) !important; -webkit-text-fill-color: var(--elite-text-secondary) !important; }
  .ma-app .ma-student-inline-action.is-danger > span,
  .ma-app .ma-student-action-delete-copy strong { color: var(--md-on-error-container) !important; -webkit-text-fill-color: var(--md-on-error-container) !important; }
  .ma-app .ma-student-inline-action.is-secondary > span { color: var(--elite-on-secondary-soft) !important; -webkit-text-fill-color: var(--elite-on-secondary-soft) !important; }
  .ma-app .ma-settings-action-copy .ma-settings-item-title { color: var(--elite-text) !important; }
  .ma-app .ma-settings-action-copy .ma-settings-item-sub { color: var(--elite-text-secondary) !important; }
  .ma-app .ma-btn-primary:active:not(:disabled),
  .ma-app .ma-profile-edit-save:active:not(:disabled),
  .ma-app .ma-student-edit-save:active:not(:disabled),
  .ma-app .ma-activation-confirm-submit:active:not(:disabled),
  .ma-app .ma-hero-cta:active:not(:disabled),
  .ma-app .ma-action-btn.is-activate-all:active:not(:disabled),
  .ma-app .ma-action-btn.full:active:not(:disabled),
  .ma-app .ma-logout-btn:active:not(:disabled) {
    filter: brightness(.94);
    transform: translateY(1px);
  }

  /* Secondary / neutral actions — dark readable text, never inherited white. */
  .ma-app .ma-btn-secondary,
  .ma-app .ma-edit-btn.ghost,
  .ma-app .ma-profile-edit-cancel,
  .ma-app .ma-student-edit-cancel,
  .ma-app .ma-activation-confirm-cancel,
  .ma-app .ma-back-btn,
  .ma-app .ma-sf-btn,
  .ma-app .ma-chip,
  .ma-app .ma-load-more,
  .ma-app .ma-settings-action,
  .ma-app .ma-topbar-refresh,
  .ma-app .ma-search-clear,
  .ma-app .ma-student-menu-button,
  .ma-app .ma-profile-edit-btn,
  .ma-app .ma-nav-search-button:not(.is-active) {
    color: var(--elite-text-secondary) !important;
    -webkit-text-fill-color: var(--elite-text-secondary) !important;
    background: var(--elite-surface) !important;
    border-color: var(--elite-border) !important;
  }
  .ma-app .ma-btn-secondary svg,
  .ma-app .ma-edit-btn.ghost svg,
  .ma-app .ma-profile-edit-cancel svg,
  .ma-app .ma-student-edit-cancel svg,
  .ma-app .ma-activation-confirm-cancel svg,
  .ma-app .ma-back-btn svg,
  .ma-app .ma-sf-btn svg,
  .ma-app .ma-chip svg,
  .ma-app .ma-load-more svg,
  .ma-app .ma-settings-action svg,
  .ma-app .ma-topbar-refresh svg,
  .ma-app .ma-search-clear svg,
  .ma-app .ma-student-menu-button svg,
  .ma-app .ma-profile-edit-btn svg {
    color: currentColor !important;
    stroke: currentColor !important;
  }
  .ma-app .ma-load-more { background: var(--elite-primary-soft) !important; color: var(--elite-on-primary-soft) !important; border-color: var(--elite-primary-soft) !important; }
  .ma-app .ma-load-more-copy strong { color: var(--elite-on-primary-soft) !important; }
  .ma-app .ma-load-more-copy small { color: var(--elite-text-secondary) !important; }
  .ma-app .ma-btn-secondary:active:not(:disabled),
  .ma-app .ma-edit-btn.ghost:active:not(:disabled),
  .ma-app .ma-profile-edit-cancel:active:not(:disabled),
  .ma-app .ma-student-edit-cancel:active:not(:disabled),
  .ma-app .ma-activation-confirm-cancel:active:not(:disabled),
  .ma-app .ma-back-btn:active:not(:disabled),
  .ma-app .ma-load-more:active:not(:disabled) { background: var(--elite-surface-soft) !important; }

  /* Destructive actions use a dedicated semantic pair. */
  .ma-app .ma-btn-danger,
  .ma-app .ma-delete-btn {
    color: var(--elite-on-danger) !important;
    -webkit-text-fill-color: var(--elite-on-danger) !important;
    background: var(--elite-danger) !important;
    border-color: var(--elite-danger) !important;
  }
  .ma-app .ma-btn-danger svg,
  .ma-app .ma-delete-btn svg { color: var(--elite-on-danger) !important; stroke: currentColor !important; }
  .ma-app .ma-deactivate-btn,
  .ma-app .ma-student-inline-action.is-danger,
  .ma-app .ma-student-action-delete {
    color: var(--md-on-error-container) !important;
    background: var(--md-error-container) !important;
    border-color: var(--elite-danger-soft) !important;
  }
  .ma-app .ma-deactivate-btn svg,
  .ma-app .ma-student-inline-action.is-danger svg,
  .ma-app .ma-student-action-delete svg { color: currentColor !important; stroke: currentColor !important; }

  /* Secondary accent states: readable teal / blue surfaces. */
  .ma-app .ma-reactivate-btn,
  .ma-app .ma-student-inline-action.is-secondary,
  .ma-app .ma-sheet-list-item.active,
  .ma-app .ma-chip.active,
  .ma-app .ma-sf-btn.active,
  .ma-app .ma-student-scope-switch button.is-active,
  .ma-app .ma-page-size-options button.active,
  .ma-app .ma-segmented-control button.active {
    color: var(--elite-on-primary-soft) !important;
    -webkit-text-fill-color: var(--elite-on-primary-soft) !important;
    background: var(--elite-primary-soft) !important;
    border-color: var(--elite-primary-soft) !important;
  }
  .ma-app .ma-student-inline-action.is-secondary { color: var(--elite-on-secondary-soft) !important; background: var(--elite-secondary-soft) !important; border-color: var(--elite-secondary-soft) !important; }
  .ma-app .ma-reactivate-btn svg,
  .ma-app .ma-student-inline-action.is-secondary svg,
  .ma-app .ma-sheet-list-item.active svg,
  .ma-app .ma-chip.active svg { color: currentColor !important; stroke: currentColor !important; }
  .ma-app .ma-student-scope-switch { background: var(--elite-surface-soft) !important; border-color: var(--elite-border) !important; }
  .ma-app .ma-student-scope-switch button { color: var(--elite-text-secondary) !important; background: transparent !important; }
  .ma-app .ma-student-scope-switch button.is-active { color: var(--elite-on-primary-soft) !important; background: var(--elite-primary-soft) !important; border-color: var(--elite-primary-soft) !important; }
  .ma-app .ma-student-scope-switch button span { color: var(--elite-on-primary-soft) !important; background: var(--elite-surface) !important; }

  /* Inline controls, filters, segmented controls and toggles. */
  .ma-app .ma-action-btn:not(.is-activate-all):not(.full),
  .ma-app .ma-sf-btn,
  .ma-app .ma-chip,
  .ma-app .ma-sheet-list-item,
  .ma-app .ma-segmented-control,
  .ma-app .ma-page-size-options {
    color: var(--elite-text-secondary) !important;
    background: var(--elite-surface) !important;
    border-color: var(--elite-border) !important;
  }
  .ma-app .ma-segmented-control,
  .ma-app .ma-page-size-options { background: var(--elite-surface-soft) !important; border-color: var(--elite-border-soft) !important; }
  .ma-app .ma-segmented-control button,
  .ma-app .ma-page-size-options button { color: var(--elite-text-secondary) !important; background: transparent !important; }
  .ma-app .ma-segmented-control button.active,
  .ma-app .ma-page-size-options button.active { color: var(--elite-on-primary-soft) !important; background: var(--elite-primary-soft) !important; }
  .ma-app .ma-toggle-row { color: var(--elite-text) !important; border-color: var(--elite-border-soft) !important; }
  .ma-app .ma-toggle-title { color: var(--elite-text) !important; }
  .ma-app .ma-toggle-description { color: var(--elite-text-secondary) !important; }
  .ma-app .ma-switch { background: var(--elite-border) !important; }
  .ma-app .ma-switch > span { background: #FFFFFF !important; box-shadow: 0 1px 4px rgba(0,0,0,.2); }
  .ma-app .ma-toggle-row.is-on .ma-switch { background: var(--elite-secondary) !important; }
  .ma-app .ma-toggle-row.is-on .ma-toggle-icon { color: var(--elite-on-secondary) !important; background: var(--elite-secondary) !important; }
  .ma-app .ma-toggle-row.is-on .ma-toggle-icon svg { color: currentColor !important; stroke: currentColor !important; }

  /* Inputs and placeholders retain readable contrast in both schemes. */
  .ma-app input,
  .ma-app textarea,
  .ma-app select,
  .ma-app .ma-profile-edit-control,
  .ma-app .ma-student-edit-control,
  .ma-app .ma-edit-input,
  .ma-app .ma-search-wrapper {
    color: var(--elite-text) !important;
    background: var(--elite-surface) !important;
    border-color: var(--elite-border) !important;
    caret-color: var(--elite-primary) !important;
  }
  .ma-app input::placeholder,
  .ma-app textarea::placeholder,
  .ma-app .ma-search-input::placeholder,
  .ma-app .ma-profile-edit-control input::placeholder,
  .ma-app .ma-student-edit-control input::placeholder {
    color: var(--elite-text-muted) !important;
    opacity: 1 !important;
    text-align: right !important;
  }
  .ma-app .ma-profile-edit-control input { text-align: right; }
  .ma-app .ma-profile-edit-control input[dir="ltr"] { text-align: right !important; }
  .ma-app option { color: var(--elite-text) !important; background: var(--elite-surface) !important; }

  /* Header, bottom dock and active navigation use the Elite blue. */
  .ma-app .ma-topbar-avatar { color: #FFFFFF !important; background: var(--elite-primary) !important; }
  .ma-app .ma-topbar-user-role { color: var(--elite-text-secondary) !important; }
  .ma-app .ma-topbar-user-name { color: var(--elite-text-strong) !important; }
  .ma-app .ma-nav-pill,
  .ma-app .ma-nav-search-button {
    color: var(--elite-text-secondary) !important;
    background: var(--elite-surface) !important;
    border-color: var(--elite-border-soft) !important;
    box-shadow: 0 12px 30px rgba(16,35,60,.12), inset 0 1px 0 rgba(255,255,255,.42) !important;
  }
  .ma-app .ma-nav-item { color: var(--elite-text-muted) !important; background: transparent !important; }
  .ma-app .ma-nav-item.active,
  .ma-app .ma-nav-search-button.is-active {
    color: var(--elite-on-primary-soft) !important;
    -webkit-text-fill-color: var(--elite-on-primary-soft) !important;
    background: var(--elite-primary-soft) !important;
    border-color: transparent !important;
  }
  .ma-app .ma-nav-item.active .ma-nav-icon-wrapper,
  .ma-app .ma-nav-item.active .ma-nav-label,
  .ma-app .ma-nav-search-button.is-active svg { color: var(--elite-on-primary-soft) !important; }
  .ma-app .ma-nav-badge { color: #FFFFFF !important; background: var(--elite-danger) !important; border-color: var(--elite-surface) !important; }

  /* Semantic status pills and numbers. */
  .ma-app .ma-latest-status.is-active,
  .ma-app .ma-student-profile-status.is-active,
  .ma-app .ma-student-action-status.is-active,
  .ma-app .ma-result-percentage.pass {
    color: var(--elite-on-success-soft) !important;
    background: var(--elite-success-soft) !important;
    border-color: var(--elite-success-soft) !important;
  }
  .ma-app .ma-latest-status.is-completed,
  .ma-app .ma-student-profile-status.is-completed,
  .ma-app .ma-student-action-status.is-completed,
  .ma-app .ma-result-percentage.fail {
    color: var(--elite-on-primary-soft) !important;
    background: var(--elite-primary-soft) !important;
    border-color: var(--elite-primary-soft) !important;
  }
  .ma-app .ma-result-percentage.fail { color: var(--elite-on-danger-soft) !important; background: var(--elite-danger-soft) !important; border-color: var(--elite-danger-soft) !important; }
  .ma-app .ma-latest-status.is-pending,
  .ma-app .ma-student-profile-status.is-pending,
  .ma-app .ma-student-action-status.is-neutral {
    color: var(--elite-on-warning-soft) !important;
    background: var(--elite-warning-soft) !important;
    border-color: var(--elite-warning-soft) !important;
  }

  /* Disabled controls stay readable instead of fading to invisibility. */
  .ma-app button:disabled,
  .ma-app button[aria-disabled="true"] {
    color: var(--elite-disabled-text) !important;
    -webkit-text-fill-color: var(--elite-disabled-text) !important;
    background-color: var(--elite-disabled-bg) !important;
    border-color: var(--elite-border) !important;
    box-shadow: none !important;
    opacity: 1 !important;
    cursor: not-allowed !important;
  }
  .ma-app button:disabled svg,
  .ma-app button[aria-disabled="true"] svg { color: var(--elite-disabled-text) !important; stroke: currentColor !important; }
  .ma-app button:focus-visible,
  .ma-app input:focus-visible,
  .ma-app select:focus-visible,
  .ma-app textarea:focus-visible {
    outline: 3px solid var(--elite-focus) !important;
    outline-offset: 2px;
  }
  .ma-app .ma-logout-btn:disabled { color: var(--elite-disabled-text) !important; background: var(--elite-disabled-bg) !important; }
  .ma-app .ma-logout-btn:disabled span,
  .ma-app .ma-logout-btn:disabled svg { color: var(--elite-disabled-text) !important; -webkit-text-fill-color: var(--elite-disabled-text) !important; }

  .ma-theme-dark .ma-empty,
  .ma-theme-dark .ma-dashboard-empty,
  .ma-theme-dark .ma-activation-confirm-note,
  .ma-theme-dark .ma-activation-confirm-total,
  .ma-theme-dark .ma-edit-current-card,
  .ma-theme-dark .ma-student-edit-summary,
  .ma-theme-dark .ma-student-edit-field-card {
    color: var(--elite-text) !important;
    background: var(--elite-surface-soft) !important;
    border-color: var(--elite-border) !important;
  }
  .ma-theme-dark .ma-activation-confirm-total strong,
  .ma-theme-dark .ma-student-edit-summary strong,
  .ma-theme-dark .ma-result-student-score strong,
  .ma-theme-dark .ma-result-name { color: var(--elite-text-strong) !important; }

  @media (prefers-reduced-motion: reduce) {
    .ma-app *, .ma-app *::before, .ma-app *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; scroll-behavior: auto !important; }
  }



  /* ============================================================
     ELITE DARK MODE — FINAL SURFACE & CONTRAST RECONCILIATION
     This layer intentionally wins over the legacy theme fragments above.
  ============================================================ */
  .ma-app.ma-theme-dark {
    --elite-bg: #0B1120;
    --elite-surface: #162032;
    --elite-surface-raised: #1B2940;
    --elite-surface-soft: #202D43;
    --elite-text: #F1F5F9;
    --elite-text-strong: #FFFFFF;
    --elite-text-secondary: #C3CFDE;
    --elite-text-muted: #A8B6C9;
    --elite-border: #43536B;
    --elite-border-soft: #2D3B52;
    --elite-primary: #ADC6F5;
    --elite-on-primary: #123066;
    --elite-primary-hover: #C2D5F8;
    --elite-primary-soft: #254A8A;
    --elite-on-primary-soft: #F0F5FF;
    --elite-secondary: #70D6C7;
    --elite-on-secondary: #073B35;
    --elite-secondary-soft: #164D49;
    --elite-on-secondary-soft: #CFF7EF;
    --elite-success: #70D6A0;
    --elite-on-success: #083D2A;
    --elite-success-soft: #174D3B;
    --elite-on-success-soft: #C5F5D9;
    --elite-danger: #FF9B91;
    --elite-on-danger: #541712;
    --elite-danger-soft: #632824;
    --elite-on-danger-soft: #FFDAD5;
    --elite-warning: #FFD18A;
    --elite-on-warning: #4B2C06;
    --elite-warning-soft: #604218;
    --elite-on-warning-soft: #FFE8BD;
    --elite-disabled-bg: #2B374A;
    --elite-disabled-text: #B1BDCE;
    --elite-focus: rgba(173,198,245,.42);
    --elite-shadow: 0 10px 28px rgba(0,0,0,.25);
    color-scheme: dark;
    background: var(--elite-bg) !important;
    color: var(--elite-text) !important;
  }

  .ma-app.ma-theme-dark,
  .ma-app.ma-theme-dark .ma-main,
  .ma-app.ma-theme-dark .ma-tab {
    background: var(--elite-bg) !important;
    color: var(--elite-text) !important;
  }

  /* Main chrome */
  .ma-app.ma-theme-dark .ma-topbar {
    background: rgba(11,17,32,.94) !important;
    border-color: var(--elite-border-soft) !important;
    box-shadow: 0 1px 0 rgba(255,255,255,.035) !important;
  }
  .ma-app.ma-theme-dark .ma-topbar-user-role,
  .ma-app.ma-theme-dark .ma-nav-label,
  .ma-app.ma-theme-dark .ma-nav-item,
  .ma-app.ma-theme-dark .ma-nav-item:not(.active) .ma-nav-icon-wrapper {
    color: var(--elite-text-secondary) !important;
    -webkit-text-fill-color: var(--elite-text-secondary) !important;
  }
  .ma-app.ma-theme-dark .ma-topbar-user-name { color: var(--elite-text-strong) !important; }
  .ma-app.ma-theme-dark .ma-topbar-avatar { color: var(--elite-on-primary) !important; background: var(--elite-primary) !important; }
  .ma-app.ma-theme-dark .ma-topbar-refresh,
  .ma-app.ma-theme-dark .ma-nav-pill,
  .ma-app.ma-theme-dark .ma-nav-search-button {
    color: var(--elite-text) !important;
    background: rgba(22,32,50,.97) !important;
    border: 1px solid var(--elite-border) !important;
    box-shadow: 0 12px 30px rgba(0,0,0,.28), inset 0 1px 0 rgba(255,255,255,.045) !important;
  }
  .ma-app.ma-theme-dark .ma-nav-item.active,
  .ma-app.ma-theme-dark .ma-nav-search-button.is-active {
    color: var(--elite-on-primary-soft) !important;
    -webkit-text-fill-color: var(--elite-on-primary-soft) !important;
    background: var(--elite-primary-soft) !important;
    border-color: transparent !important;
  }
  .ma-app.ma-theme-dark .ma-nav-item.active .ma-nav-label,
  .ma-app.ma-theme-dark .ma-nav-item.active .ma-nav-icon-wrapper,
  .ma-app.ma-theme-dark .ma-nav-search-button.is-active svg {
    color: var(--elite-on-primary-soft) !important;
    -webkit-text-fill-color: var(--elite-on-primary-soft) !important;
  }
  .ma-app.ma-theme-dark .ma-nav-badge { color: #FFFFFF !important; background: #B42318 !important; border-color: var(--elite-surface) !important; }
  .ma-app.ma-theme-dark .ma-bottom-nav { background: transparent !important; }

  /* Neutral surfaces */
  .ma-app.ma-theme-dark .ma-student-card,
  .ma-app.ma-theme-dark .ma-latest-student-card,
  .ma-app.ma-theme-dark .ma-test-card,
  .ma-app.ma-theme-dark .ma-result-student-card,
  .ma-app.ma-theme-dark .ma-stats-card,
  .ma-app.ma-theme-dark .ma-stats-hero-item,
  .ma-app.ma-theme-dark .ma-settings-group,
  .ma-app.ma-theme-dark .ma-active-test-card,
  .ma-app.ma-theme-dark .ma-dashboard-record-card,
  .ma-app.ma-theme-dark .ma-dashboard-empty,
  .ma-app.ma-theme-dark .ma-empty,
  .ma-app.ma-theme-dark .ma-profile-card,
  .ma-app.ma-theme-dark .ma-student-profile-hero,
  .ma-app.ma-theme-dark .ma-student-selected-test,
  .ma-app.ma-theme-dark .ma-student-edit-summary,
  .ma-app.ma-theme-dark .ma-student-edit-field-card,
  .ma-app.ma-theme-dark .ma-student-action-profile,
  .ma-app.ma-theme-dark .ma-activation-confirm-test,
  .ma-app.ma-theme-dark .ma-activation-confirm-breakdown > div,
  .ma-app.ma-theme-dark .ma-activation-confirm-total,
  .ma-app.ma-theme-dark .ma-edit-current-card,
  .ma-app.ma-theme-dark .ma-test-context-picker,
  .ma-app.ma-theme-dark .ma-active-tests-empty,
  .ma-app.ma-theme-dark .ma-stats-big-item {
    color: var(--elite-text) !important;
    background: var(--elite-surface) !important;
    border: 1px solid var(--elite-border-soft) !important;
    box-shadow: 0 7px 22px rgba(0,0,0,.14) !important;
  }
  .ma-app.ma-theme-dark .ma-student-action-item,
  .ma-app.ma-theme-dark .ma-student-action-premium-item,
  .ma-app.ma-theme-dark .ma-sheet-list-item,
  .ma-app.ma-theme-dark .ma-filter-switch-list,
  .ma-app.ma-theme-dark .ma-profile-edit-section,
  .ma-app.ma-theme-dark .ma-profile-edit-password-section,
  .ma-app.ma-theme-dark .ma-student-edit-control,
  .ma-app.ma-theme-dark .ma-profile-edit-control,
  .ma-app.ma-theme-dark .ma-search-wrapper,
  .ma-app.ma-theme-dark .ma-result-student-progress,
  .ma-app.ma-theme-dark .ma-progress-bar,
  .ma-app.ma-theme-dark .ma-bar-track {
    color: var(--elite-text) !important;
    background: var(--elite-surface-soft) !important;
    border-color: var(--elite-border) !important;
  }
  .ma-app.ma-theme-dark .ma-sheet,
  .ma-app.ma-theme-dark .ma-sheet--student-actions,
  .ma-app.ma-theme-dark .ma-sheet--profile-edit,
  .ma-app.ma-theme-dark .ma-sheet--premium-student,
  .ma-app.ma-theme-dark .ma-sheet--premium-edit-student,
  .ma-app.ma-theme-dark .ma-sheet--activation-confirm {
    color: var(--elite-text) !important;
    background: var(--elite-surface) !important;
    border: 1px solid var(--elite-border) !important;
    box-shadow: 0 -18px 52px rgba(0,0,0,.38) !important;
  }
  .ma-app.ma-theme-dark .ma-sheet-header,
  .ma-app.ma-theme-dark .ma-profile-edit-footer,
  .ma-app.ma-theme-dark .ma-student-edit-actions {
    background: var(--elite-surface) !important;
    border-color: var(--elite-border-soft) !important;
  }
  .ma-app.ma-theme-dark .ma-sheet-overlay { background: rgba(2,6,14,.72) !important; }
  .ma-app.ma-theme-dark .ma-sheet-handle { background: #64748B !important; }

  /* Text hierarchy — headings, data, and supporting copy */
  .ma-app.ma-theme-dark .ma-section-title,
  .ma-app.ma-theme-dark .ma-list-heading-title,
  .ma-app.ma-theme-dark .ma-list-heading-copy,
  .ma-app.ma-theme-dark .ma-settings-group-title,
  .ma-app.ma-theme-dark .ma-settings-item-title,
  .ma-app.ma-theme-dark .ma-profile-name,
  .ma-app.ma-theme-dark .ma-student-name,
  .ma-app.ma-theme-dark .ma-latest-student-name,
  .ma-app.ma-theme-dark .ma-result-name,
  .ma-app.ma-theme-dark .ma-test-title,
  .ma-app.ma-theme-dark .ma-detail-title,
  .ma-app.ma-theme-dark .ma-stats-card-title,
  .ma-app.ma-theme-dark .ma-stats-big-value,
  .ma-app.ma-theme-dark .ma-stats-hero-value,
  .ma-app.ma-theme-dark .ma-active-tests-heading h2,
  .ma-app.ma-theme-dark .ma-dashboard-section-heading h2,
  .ma-app.ma-theme-dark .ma-student-action-copy strong,
  .ma-app.ma-theme-dark .ma-student-action-premium-copy strong,
  .ma-app.ma-theme-dark .ma-student-delete-premium strong,
  .ma-app.ma-theme-dark .ma-student-detail-copy strong,
  .ma-app.ma-theme-dark .ma-student-edit-summary-copy strong,
  .ma-app.ma-theme-dark .ma-student-edit-field-heading strong,
  .ma-app.ma-theme-dark .ma-profile-edit-section-heading strong,
  .ma-app.ma-theme-dark .ma-activation-confirm-copy strong,
  .ma-app.ma-theme-dark .ma-activation-confirm-test strong,
  .ma-app.ma-theme-dark .ma-activation-confirm-total strong,
  .ma-app.ma-theme-dark .ma-activation-confirm-breakdown strong,
  .ma-app.ma-theme-dark .ma-delete-title,
  .ma-app.ma-theme-dark .ma-empty-title,
  .ma-app.ma-theme-dark .ma-dashboard-empty strong,
  .ma-app.ma-theme-dark .ma-active-test-title-copy strong,
  .ma-app.ma-theme-dark .ma-result-student-score strong {
    color: var(--elite-text-strong) !important;
    -webkit-text-fill-color: var(--elite-text-strong) !important;
  }
  .ma-app.ma-theme-dark .ma-section-kicker,
  .ma-app.ma-theme-dark .ma-section-subtitle,
  .ma-app.ma-theme-dark .ma-list-heading-sub,
  .ma-app.ma-theme-dark .ma-settings-group-sub,
  .ma-app.ma-theme-dark .ma-settings-item-sub,
  .ma-app.ma-theme-dark .ma-settings-footer,
  .ma-app.ma-theme-dark .ma-profile-role,
  .ma-app.ma-theme-dark .ma-meta-item,
  .ma-app.ma-theme-dark .ma-meta-school,
  .ma-app.ma-theme-dark .ma-latest-student-subtitle,
  .ma-app.ma-theme-dark .ma-test-date,
  .ma-app.ma-theme-dark .ma-test-number,
  .ma-app.ma-theme-dark .ma-test-stats,
  .ma-app.ma-theme-dark .ma-result-meta,
  .ma-app.ma-theme-dark .ma-school-text,
  .ma-app.ma-theme-dark .ma-student-action-copy small,
  .ma-app.ma-theme-dark .ma-student-action-premium-copy small,
  .ma-app.ma-theme-dark .ma-student-delete-premium small,
  .ma-app.ma-theme-dark .ma-student-detail-copy small,
  .ma-app.ma-theme-dark .ma-student-edit-summary-copy small,
  .ma-app.ma-theme-dark .ma-student-edit-summary-copy span,
  .ma-app.ma-theme-dark .ma-student-edit-hint,
  .ma-app.ma-theme-dark .ma-profile-edit-section-heading span,
  .ma-app.ma-theme-dark .ma-profile-edit-intro-copy span,
  .ma-app.ma-theme-dark .ma-profile-edit-field-hint,
  .ma-app.ma-theme-dark .ma-activation-confirm-copy small,
  .ma-app.ma-theme-dark .ma-activation-confirm-test small,
  .ma-app.ma-theme-dark .ma-activation-confirm-breakdown small,
  .ma-app.ma-theme-dark .ma-activation-confirm-note,
  .ma-app.ma-theme-dark .ma-empty-sub,
  .ma-app.ma-theme-dark .ma-dashboard-empty span,
  .ma-app.ma-theme-dark .ma-active-tests-subtitle,
  .ma-app.ma-theme-dark .ma-active-test-title-copy > span,
  .ma-app.ma-theme-dark .ma-active-test-stat-label,
  .ma-app.ma-theme-dark .ma-active-test-stats strong small,
  .ma-app.ma-theme-dark .ma-result-grade,
  .ma-app.ma-theme-dark .ma-stats-big-label,
  .ma-app.ma-theme-dark .ma-stats-hero-label,
  .ma-app.ma-theme-dark .ma-bar-label,
  .ma-app.ma-theme-dark .ma-bar-value,
  .ma-app.ma-theme-dark .ma-filter-section-hint,
  .ma-app.ma-theme-dark .ma-sheet-hint,
  .ma-app.ma-theme-dark .ma-sort-dir-label {
    color: var(--elite-text-secondary) !important;
    -webkit-text-fill-color: var(--elite-text-secondary) !important;
  }

  /* Test cards, grade cards and status badges */
  .ma-app.ma-theme-dark .ma-status-open,
  .ma-app.ma-theme-dark .ma-latest-status.is-active,
  .ma-app.ma-theme-dark .ma-student-profile-status.is-active,
  .ma-app.ma-theme-dark .ma-student-action-status.is-active,
  .ma-app.ma-theme-dark .ma-result-percentage.pass {
    color: #C5F5D9 !important;
    -webkit-text-fill-color: #C5F5D9 !important;
    background: #174D3B !important;
    border: 1px solid #286B50 !important;
  }
  .ma-app.ma-theme-dark .ma-status-closed,
  .ma-app.ma-theme-dark .ma-latest-status.is-completed,
  .ma-app.ma-theme-dark .ma-student-profile-status.is-completed,
  .ma-app.ma-theme-dark .ma-student-action-status.is-completed,
  .ma-app.ma-theme-dark .ma-chip.active,
  .ma-app.ma-theme-dark .ma-sf-btn.active {
    color: #F0F5FF !important;
    -webkit-text-fill-color: #F0F5FF !important;
    background: #254A8A !important;
    border: 1px solid #3B609B !important;
  }
  .ma-app.ma-theme-dark .ma-latest-status.is-pending,
  .ma-app.ma-theme-dark .ma-student-profile-status.is-neutral,
  .ma-app.ma-theme-dark .ma-student-action-status.is-neutral {
    color: #FFE8BD !important;
    -webkit-text-fill-color: #FFE8BD !important;
    background: #604218 !important;
    border: 1px solid #866127 !important;
  }
  .ma-app.ma-theme-dark .ma-result-percentage.fail,
  .ma-app.ma-theme-dark .ma-deactivate-btn,
  .ma-app.ma-theme-dark .ma-student-inline-action.is-danger,
  .ma-app.ma-theme-dark .ma-student-action-delete,
  .ma-app.ma-theme-dark .ma-delete-btn,
  .ma-app.ma-theme-dark .ma-btn-danger {
    color: #FFDAD5 !important;
    -webkit-text-fill-color: #FFDAD5 !important;
    background: #632824 !important;
    border-color: #91433D !important;
  }
  .ma-app.ma-theme-dark .ma-result-student-progress > span.pass { background: #70D6A0 !important; }
  .ma-app.ma-theme-dark .ma-result-student-progress > span.fail { background: #FF9B91 !important; }
  .ma-app.ma-theme-dark .ma-test-stats svg,
  .ma-app.ma-theme-dark .ma-result-student-score svg,
  .ma-app.ma-theme-dark .ma-latest-date svg,
  .ma-app.ma-theme-dark .ma-latest-time svg { color: var(--elite-text-secondary) !important; }

  /* Primary, secondary, destructive and compact actions */
  .ma-app.ma-theme-dark .ma-btn-primary,
  .ma-app.ma-theme-dark .ma-edit-btn.primary,
  .ma-app.ma-theme-dark .ma-profile-edit-save,
  .ma-app.ma-theme-dark .ma-student-edit-save,
  .ma-app.ma-theme-dark .ma-activation-confirm-submit,
  .ma-app.ma-theme-dark .ma-hero-cta,
  .ma-app.ma-theme-dark .ma-action-btn.is-activate-all,
  .ma-app.ma-theme-dark .ma-action-btn.full,
  .ma-app.ma-theme-dark .ma-activate-btn,
  .ma-app.ma-theme-dark .ma-student-inline-action.is-primary,
  .ma-app.ma-theme-dark .ma-logout-btn {
    color: #123066 !important;
    -webkit-text-fill-color: #123066 !important;
    background: #ADC6F5 !important;
    border: 1px solid #ADC6F5 !important;
    box-shadow: 0 5px 16px rgba(0,0,0,.20) !important;
  }
  .ma-app.ma-theme-dark .ma-btn-primary *,
  .ma-app.ma-theme-dark .ma-edit-btn.primary *,
  .ma-app.ma-theme-dark .ma-profile-edit-save *,
  .ma-app.ma-theme-dark .ma-student-edit-save *,
  .ma-app.ma-theme-dark .ma-activation-confirm-submit *,
  .ma-app.ma-theme-dark .ma-hero-cta *,
  .ma-app.ma-theme-dark .ma-action-btn.is-activate-all *,
  .ma-app.ma-theme-dark .ma-action-btn.full *,
  .ma-app.ma-theme-dark .ma-activate-btn *,
  .ma-app.ma-theme-dark .ma-student-inline-action.is-primary *,
  .ma-app.ma-theme-dark .ma-logout-btn * {
    color: #123066 !important;
    -webkit-text-fill-color: #123066 !important;
    stroke: currentColor !important;
  }
  .ma-app.ma-theme-dark .ma-btn-secondary,
  .ma-app.ma-theme-dark .ma-edit-btn.ghost,
  .ma-app.ma-theme-dark .ma-profile-edit-cancel,
  .ma-app.ma-theme-dark .ma-student-edit-cancel,
  .ma-app.ma-theme-dark .ma-activation-confirm-cancel,
  .ma-app.ma-theme-dark .ma-back-btn,
  .ma-app.ma-theme-dark .ma-sf-btn,
  .ma-app.ma-theme-dark .ma-chip,
  .ma-app.ma-theme-dark .ma-load-more,
  .ma-app.ma-theme-dark .ma-settings-action,
  .ma-app.ma-theme-dark .ma-topbar-refresh,
  .ma-app.ma-theme-dark .ma-search-clear,
  .ma-app.ma-theme-dark .ma-student-menu-button,
  .ma-app.ma-theme-dark .ma-profile-edit-btn {
    color: var(--elite-text) !important;
    -webkit-text-fill-color: var(--elite-text) !important;
    background: var(--elite-surface-soft) !important;
    border: 1px solid var(--elite-border) !important;
  }
  .ma-app.ma-theme-dark .ma-load-more {
    color: var(--elite-on-primary-soft) !important;
    -webkit-text-fill-color: var(--elite-on-primary-soft) !important;
    background: var(--elite-primary-soft) !important;
    border-color: #3B609B !important;
  }
  .ma-app.ma-theme-dark .ma-load-more-copy strong,
  .ma-app.ma-theme-dark .ma-load-more svg { color: var(--elite-on-primary-soft) !important; -webkit-text-fill-color: var(--elite-on-primary-soft) !important; }
  .ma-app.ma-theme-dark .ma-load-more-copy small { color: #D5E2F5 !important; -webkit-text-fill-color: #D5E2F5 !important; }
  .ma-app.ma-theme-dark .ma-reactivate-btn,
  .ma-app.ma-theme-dark .ma-student-inline-action.is-secondary,
  .ma-app.ma-theme-dark .ma-sheet-list-item.active,
  .ma-app.ma-theme-dark .ma-student-scope-switch button.is-active,
  .ma-app.ma-theme-dark .ma-page-size-options button.active,
  .ma-app.ma-theme-dark .ma-segmented-control button.active {
    color: #F0F5FF !important;
    -webkit-text-fill-color: #F0F5FF !important;
    background: #254A8A !important;
    border-color: #3B609B !important;
  }
  .ma-app.ma-theme-dark .ma-student-inline-action.is-secondary { color: #CFF7EF !important; -webkit-text-fill-color: #CFF7EF !important; background: #164D49 !important; border-color: #28776F !important; }
  .ma-app.ma-theme-dark .ma-student-scope-switch,
  .ma-app.ma-theme-dark .ma-segmented-control,
  .ma-app.ma-theme-dark .ma-page-size-options { background: var(--elite-surface-soft) !important; border-color: var(--elite-border) !important; }
  .ma-app.ma-theme-dark .ma-student-scope-switch button,
  .ma-app.ma-theme-dark .ma-segmented-control button,
  .ma-app.ma-theme-dark .ma-page-size-options button { color: var(--elite-text-secondary) !important; -webkit-text-fill-color: var(--elite-text-secondary) !important; background: transparent !important; }
  .ma-app.ma-theme-dark .ma-student-scope-switch button.is-active,
  .ma-app.ma-theme-dark .ma-segmented-control button.active,
  .ma-app.ma-theme-dark .ma-page-size-options button.active { color: #F0F5FF !important; -webkit-text-fill-color: #F0F5FF !important; background: #254A8A !important; }

  /* Inputs, placeholders, select menus and field labels */
  .ma-app.ma-theme-dark input,
  .ma-app.ma-theme-dark textarea,
  .ma-app.ma-theme-dark select,
  .ma-app.ma-theme-dark .ma-edit-input,
  .ma-app.ma-theme-dark .ma-profile-edit-control,
  .ma-app.ma-theme-dark .ma-student-edit-control,
  .ma-app.ma-theme-dark .ma-search-input {
    color: var(--elite-text-strong) !important;
    -webkit-text-fill-color: var(--elite-text-strong) !important;
    background: var(--elite-surface-soft) !important;
    border-color: var(--elite-border) !important;
    caret-color: var(--elite-primary) !important;
  }
  .ma-app.ma-theme-dark input::placeholder,
  .ma-app.ma-theme-dark textarea::placeholder,
  .ma-app.ma-theme-dark .ma-search-input::placeholder,
  .ma-app.ma-theme-dark .ma-profile-edit-control input::placeholder,
  .ma-app.ma-theme-dark .ma-student-edit-control input::placeholder {
    color: var(--elite-text-muted) !important;
    -webkit-text-fill-color: var(--elite-text-muted) !important;
    opacity: 1 !important;
    text-align: right !important;
  }
  .ma-app.ma-theme-dark .ma-edit-label,
  .ma-app.ma-theme-dark .ma-edit-field-label,
  .ma-app.ma-theme-dark .ma-filter-label,
  .ma-app.ma-theme-dark .ma-profile-edit-field > label,
  .ma-app.ma-theme-dark .ma-student-edit-input-group label { color: var(--elite-text) !important; }
  .ma-app.ma-theme-dark option { color: var(--elite-text) !important; background: var(--elite-surface) !important; }
  .ma-app.ma-theme-dark .ma-search-icon,
  .ma-app.ma-theme-dark .ma-edit-input-icon,
  .ma-app.ma-theme-dark .ma-profile-edit-control-icon,
  .ma-app.ma-theme-dark .ma-student-edit-field-icon,
  .ma-app.ma-theme-dark .ma-sheet-close { color: var(--elite-text-secondary) !important; }

  /* Settings and toggles */
  .ma-app.ma-theme-dark .ma-settings-group-heading,
  .ma-app.ma-theme-dark .ma-settings-control-copy,
  .ma-app.ma-theme-dark .ma-toggle-copy { color: var(--elite-text) !important; }
  .ma-app.ma-theme-dark .ma-toggle-row { color: var(--elite-text) !important; background: transparent !important; border-color: var(--elite-border-soft) !important; }
  .ma-app.ma-theme-dark .ma-toggle-row.is-on { background: rgba(37,74,138,.30) !important; }
  .ma-app.ma-theme-dark .ma-toggle-title { color: var(--elite-text-strong) !important; }
  .ma-app.ma-theme-dark .ma-toggle-description { color: var(--elite-text-secondary) !important; }
  .ma-app.ma-theme-dark .ma-toggle-icon { color: var(--elite-text) !important; background: var(--elite-surface-soft) !important; }
  .ma-app.ma-theme-dark .ma-toggle-row.is-on .ma-toggle-icon { color: #CFF7EF !important; background: #164D49 !important; }
  .ma-app.ma-theme-dark .ma-switch { background: #43536B !important; border: 1px solid #66768D !important; }
  .ma-app.ma-theme-dark .ma-switch > span { background: #F8FAFC !important; }
  .ma-app.ma-theme-dark .ma-toggle-row.is-on .ma-switch { background: #176F67 !important; border-color: #70D6C7 !important; }
  .ma-app.ma-theme-dark .ma-settings-action-copy .ma-settings-item-title { color: var(--elite-text-strong) !important; }
  .ma-app.ma-theme-dark .ma-settings-action-copy .ma-settings-item-sub { color: var(--elite-text-secondary) !important; }
  .ma-app.ma-theme-dark .ma-settings-action-icon,
  .ma-app.ma-theme-dark .ma-settings-group-icon,
  .ma-app.ma-theme-dark .ma-page-intro-icon { color: var(--elite-primary) !important; background: var(--elite-primary-soft) !important; }
  .ma-app.ma-theme-dark .ma-logout-btn { color: #123066 !important; background: #ADC6F5 !important; }
  .ma-app.ma-theme-dark .ma-logout-btn span,
  .ma-app.ma-theme-dark .ma-logout-btn svg { color: #123066 !important; -webkit-text-fill-color: #123066 !important; }

  /* Sheets and dedicated edit/action panels */
  .ma-app.ma-theme-dark .ma-sheet-title,
  .ma-app.ma-theme-dark .ma-sheet--student-actions .ma-sheet-title,
  .ma-app.ma-theme-dark .ma-sheet--profile-edit .ma-sheet-title { color: var(--elite-text-strong) !important; }
  .ma-app.ma-theme-dark .ma-sheet-title-badge,
  .ma-app.ma-theme-dark .ma-sheet-item-icon,
  .ma-app.ma-theme-dark .ma-student-detail-icon,
  .ma-app.ma-theme-dark .ma-student-action-premium-icon,
  .ma-app.ma-theme-dark .ma-student-action-icon,
  .ma-app.ma-theme-dark .ma-profile-edit-intro-icon { color: var(--elite-primary) !important; background: var(--elite-primary-soft) !important; }
  .ma-app.ma-theme-dark .ma-student-action-meta span,
  .ma-app.ma-theme-dark .ma-student-detail-item { color: var(--elite-text) !important; background: var(--elite-surface-soft) !important; border-color: var(--elite-border) !important; }
  .ma-app.ma-theme-dark .ma-profile-edit-intro,
  .ma-app.ma-theme-dark .ma-student-edit-summary,
  .ma-app.ma-theme-dark .ma-activation-confirm-hero { background: var(--elite-surface-soft) !important; border-color: var(--elite-border) !important; }
  .ma-app.ma-theme-dark .ma-profile-edit-intro-copy strong,
  .ma-app.ma-theme-dark .ma-student-profile-copy strong,
  .ma-app.ma-theme-dark .ma-student-edit-summary-copy strong,
  .ma-app.ma-theme-dark .ma-activation-confirm-copy strong { color: var(--elite-text-strong) !important; }
  .ma-app.ma-theme-dark .ma-student-action-arrow,
  .ma-app.ma-theme-dark .ma-student-action-premium-arrow,
  .ma-app.ma-theme-dark .ma-student-selected-test-arrow { color: var(--elite-text-secondary) !important; background: var(--elite-surface-soft) !important; }
  .ma-app.ma-theme-dark .ma-student-action-delete-copy strong,
  .ma-app.ma-theme-dark .ma-student-delete-premium strong { color: #FFDAD5 !important; }
  .ma-app.ma-theme-dark .ma-student-action-delete-icon,
  .ma-app.ma-theme-dark .ma-student-delete-premium-icon { color: #FF9B91 !important; background: #632824 !important; }
  .ma-app.ma-theme-dark .ma-activation-confirm-total { color: var(--elite-text-strong) !important; background: var(--elite-primary-soft) !important; border-color: #3B609B !important; }
  .ma-app.ma-theme-dark .ma-activation-confirm-total strong { color: #FFFFFF !important; }
  .ma-app.ma-theme-dark .ma-activation-confirm-total span { color: #DCE8F8 !important; }
  .ma-app.ma-theme-dark .ma-activation-confirm-note { color: var(--elite-text-secondary) !important; background: var(--elite-surface-soft) !important; border-color: var(--elite-border) !important; }
  .ma-app.ma-theme-dark .ma-activation-confirm-icon { color: var(--elite-primary) !important; background: var(--elite-primary-soft) !important; border-color: #3B609B !important; }
  .ma-app.ma-theme-dark .ma-activation-confirm-breakdown-icon { color: var(--elite-primary) !important; background: var(--elite-primary-soft) !important; }
  .ma-app.ma-theme-dark .ma-delete-icon { color: #FF9B91 !important; background: #632824 !important; }

  /* Active test monitoring and dashboard banner */
  .ma-app.ma-theme-dark .ma-active-banner,
  .ma-app.ma-theme-dark .ma-active-banner-empty,
  .ma-app.ma-theme-dark .ma-dashboard-hero {
    background: linear-gradient(118deg,#17345B 0%,#1D4774 54%,#225D83 100%) !important;
    border: 1px solid rgba(173,198,245,.22) !important;
    box-shadow: 0 10px 28px rgba(0,0,0,.22) !important;
  }
  .ma-app.ma-theme-dark .ma-dashboard-hero::before,
  .ma-app.ma-theme-dark .ma-dashboard-hero::after,
  .ma-app.ma-theme-dark .ma-active-banner::before,
  .ma-app.ma-theme-dark .ma-active-banner::after { background: rgba(255,255,255,.075) !important; }
  .ma-app.ma-theme-dark .ma-active-label {
    color: #17345B !important;
    background: rgba(240,245,255,.92) !important;
    border-color: rgba(255,255,255,.7) !important;
  }
  .ma-app.ma-theme-dark .ma-active-title,
  .ma-app.ma-theme-dark .ma-active-banner-empty .ma-active-title { color: #FFFFFF !important; }
  .ma-app.ma-theme-dark .ma-active-description,
  .ma-app.ma-theme-dark .ma-active-banner-empty .ma-active-description,
  .ma-app.ma-theme-dark .ma-dashboard-active-test,
  .ma-app.ma-theme-dark .ma-active-meta,
  .ma-app.ma-theme-dark .ma-dashboard-section-heading h2 { color: #DCE9FA !important; }
  .ma-app.ma-theme-dark .ma-active-meta span { color: #F0F5FF !important; background: rgba(240,245,255,.12) !important; border-color: rgba(240,245,255,.18) !important; }
  .ma-app.ma-theme-dark .ma-hero-cta { color: #123066 !important; background: #ADC6F5 !important; }
  .ma-app.ma-theme-dark .ma-hero-cta svg { color: #123066 !important; }
  .ma-app.ma-theme-dark .ma-active-test-card { background: var(--elite-surface) !important; border-color: var(--elite-border) !important; }
  .ma-app.ma-theme-dark .ma-active-test-title-copy strong { color: var(--elite-text-strong) !important; }
  .ma-app.ma-theme-dark .ma-active-test-title-copy > span,
  .ma-app.ma-theme-dark .ma-active-test-overview { color: var(--elite-text-secondary) !important; }
  .ma-app.ma-theme-dark .ma-active-test-live { color: #C5F5D9 !important; background: #174D3B !important; }
  .ma-app.ma-theme-dark .ma-active-test-progress { background: #2D3B52 !important; }
  .ma-app.ma-theme-dark .ma-active-test-progress > span { background: #70D6A0 !important; }
  .ma-app.ma-theme-dark .ma-active-test-stats .is-completed .ma-active-test-stat-label,
  .ma-app.ma-theme-dark .ma-active-test-stats .is-completed strong { color: #C5F5D9 !important; }
  .ma-app.ma-theme-dark .ma-active-test-stats .is-progress .ma-active-test-stat-label,
  .ma-app.ma-theme-dark .ma-active-test-stats .is-progress strong { color: #ADC6F5 !important; }
  .ma-app.ma-theme-dark .ma-active-test-stats .is-pending .ma-active-test-stat-label,
  .ma-app.ma-theme-dark .ma-active-test-stats .is-pending strong { color: #FFD18A !important; }
  .ma-app.ma-theme-dark .ma-active-test-manage,
  .ma-app.ma-theme-dark .ma-test-context-option.is-selected { color: #F0F5FF !important; background: #254A8A !important; border-color: #3B609B !important; }
  .ma-app.ma-theme-dark .ma-test-context-option { color: var(--elite-text) !important; background: var(--elite-surface) !important; border-color: var(--elite-border) !important; }
  .ma-app.ma-theme-dark .ma-test-context-option-copy strong { color: var(--elite-text-strong) !important; }
  .ma-app.ma-theme-dark .ma-test-context-option-copy small { color: var(--elite-text-secondary) !important; }

  /* Search, filters, empty states, statistics and progress visuals */
  .ma-app.ma-theme-dark .ma-search-input { color: var(--elite-text-strong) !important; background: var(--elite-surface-soft) !important; }
  .ma-app.ma-theme-dark .ma-sf-btn,
  .ma-app.ma-theme-dark .ma-action-btn:not(.is-activate-all):not(.full),
  .ma-app.ma-theme-dark .ma-chip { color: var(--elite-text-secondary) !important; background: var(--elite-surface) !important; border-color: var(--elite-border) !important; }
  .ma-app.ma-theme-dark .ma-sf-btn.active,
  .ma-app.ma-theme-dark .ma-chip.active { color: #F0F5FF !important; background: #254A8A !important; }
  .ma-app.ma-theme-dark .ma-action-btn.full,
  .ma-app.ma-theme-dark .ma-action-btn.is-activate-all { color: #123066 !important; background: #ADC6F5 !important; }
  .ma-app.ma-theme-dark .ma-empty-icon,
  .ma-app.ma-theme-dark .ma-dashboard-empty-icon,
  .ma-app.ma-theme-dark .ma-stats-hero-icon,
  .ma-app.ma-theme-dark .ma-page-intro-icon { color: var(--elite-primary) !important; background: var(--elite-primary-soft) !important; }
  .ma-app.ma-theme-dark .ma-bar-track { background: #2D3B52 !important; }
  .ma-app.ma-theme-dark .ma-bar-fill.bar-blue { background: #8FB4F0 !important; }
  .ma-app.ma-theme-dark .ma-bar-fill.bar-purple { background: #A5A0F0 !important; }
  .ma-app.ma-theme-dark .ma-bar-fill.bar-gray { background: #718096 !important; }
  .ma-app.ma-theme-dark .ma-progress-bar { background: #2D3B52 !important; }
  .ma-app.ma-theme-dark .ma-progress-fill { background: #8FB4F0 !important; }
  .ma-app.ma-theme-dark .ma-stats-return,
  .ma-app.ma-theme-dark .ma-view-all { color: var(--elite-text-secondary) !important; }
  .ma-app.ma-theme-dark .ma-dashboard-record-card.is-blue { background: #254A8A !important; }
  .ma-app.ma-theme-dark .ma-dashboard-record-card.is-navy { background: #1B2940 !important; }
  .ma-app.ma-theme-dark .ma-dashboard-record-title,
  .ma-app.ma-theme-dark .ma-dashboard-record-value { color: #F0F5FF !important; }
  .ma-app.ma-theme-dark .ma-dashboard-record-subtitle { color: #DCE8F8 !important; }

  /* Disabled controls remain visibly disabled, without disappearing text. */
  .ma-app.ma-theme-dark button:disabled,
  .ma-app.ma-theme-dark button[aria-disabled="true"] {
    color: #B1BDCE !important;
    -webkit-text-fill-color: #B1BDCE !important;
    background: #2B374A !important;
    border-color: #43536B !important;
    box-shadow: none !important;
    opacity: 1 !important;
  }
  .ma-app.ma-theme-dark button:disabled svg,
  .ma-app.ma-theme-dark button[aria-disabled="true"] svg { color: #B1BDCE !important; stroke: currentColor !important; }
  .ma-app.ma-theme-dark button:focus-visible,
  .ma-app.ma-theme-dark input:focus-visible,
  .ma-app.ma-theme-dark select:focus-visible,
  .ma-app.ma-theme-dark textarea:focus-visible { outline: 3px solid var(--elite-focus) !important; outline-offset: 2px !important; }

  /* Remaining legacy widgets and micro-surfaces */
  .ma-app.ma-theme-dark .ma-activate-info,
  .ma-app.ma-theme-dark .ma-delete-body,
  .ma-app.ma-theme-dark .ma-student-profile-details,
  .ma-app.ma-theme-dark .ma-settings-about {
    color: var(--elite-text) !important;
    background: var(--elite-surface) !important;
    border-color: var(--elite-border-soft) !important;
  }
  .ma-app.ma-theme-dark .ma-activate-icon,
  .ma-app.ma-theme-dark .ma-delete-icon,
  .ma-app.ma-theme-dark .ma-profile-avatar,
  .ma-app.ma-theme-dark .ma-latest-avatar,
  .ma-app.ma-theme-dark .ma-student-avatar,
  .ma-app.ma-theme-dark .ma-student-profile-avatar,
  .ma-app.ma-theme-dark .ma-student-edit-avatar {
    color: var(--elite-on-primary-soft) !important;
    background: var(--elite-primary-soft) !important;
    border-color: var(--elite-border) !important;
  }
  .ma-app.ma-theme-dark .ma-activate-count,
  .ma-app.ma-theme-dark .ma-activate-count strong,
  .ma-app.ma-theme-dark .ma-activate-test-name,
  .ma-app.ma-theme-dark .ma-activation-context-label,
  .ma-app.ma-theme-dark .ma-delete-title { color: var(--elite-text-strong) !important; }
  .ma-app.ma-theme-dark .ma-activate-sub,
  .ma-app.ma-theme-dark .ma-activate-meta,
  .ma-app.ma-theme-dark .ma-delete-msg,
  .ma-app.ma-theme-dark .ma-detail-meta,
  .ma-app.ma-theme-dark .ma-detail-header,
  .ma-app.ma-theme-dark .ma-sheet-subtitle { color: var(--elite-text-secondary) !important; }
  .ma-app.ma-theme-dark .ma-activate-test-name { background: var(--elite-surface-soft) !important; border-color: var(--elite-border) !important; }
  .ma-app.ma-theme-dark .ma-active-body { color: inherit !important; }
  .ma-app.ma-theme-dark .ma-dashboard-active-test-label { color: #DCE9FA !important; }
  .ma-app.ma-theme-dark .ma-latest-divider,
  .ma-app.ma-theme-dark .ma-settings-divider,
  .ma-app.ma-theme-dark .ma-stats-hero-divider,
  .ma-app.ma-theme-dark .ma-latest-student-footer,
  .ma-app.ma-theme-dark .ma-student-card-footer-actions { border-color: var(--elite-border-soft) !important; }
  .ma-app.ma-theme-dark .ma-latest-chevron,
  .ma-app.ma-theme-dark .ma-stats-return svg,
  .ma-app.ma-theme-dark .ma-view-all svg { color: var(--elite-text-secondary) !important; }
  .ma-app.ma-theme-dark .ma-latest-date,
  .ma-app.ma-theme-dark .ma-latest-time,
  .ma-app.ma-theme-dark .ma-result-student-footer,
  .ma-app.ma-theme-dark .ma-result-grade { color: var(--elite-text-secondary) !important; }
  .ma-app.ma-theme-dark .ma-skeleton-circle,
  .ma-app.ma-theme-dark .ma-skeleton-line,
  .ma-app.ma-theme-dark .ma-skeleton-btn,
  .ma-app.ma-theme-dark .ma-latest-skeleton-avatar,
  .ma-app.ma-theme-dark .ma-latest-skeleton-copy span { background: #26364E !important; }
  .ma-app.ma-theme-dark .ma-live-dot { background: #70D6A0 !important; box-shadow: 0 0 0 3px rgba(112,214,160,.18) !important; }
  .ma-app.ma-theme-dark .ma-live-dot.is-idle { background: #91A0B5 !important; box-shadow: 0 0 0 3px rgba(145,160,181,.16) !important; }
  .ma-app.ma-theme-dark .ma-profile-copy,
  .ma-app.ma-theme-dark .ma-latest-student-copy,
  .ma-app.ma-theme-dark .ma-student-profile-copy,
  .ma-app.ma-theme-dark .ma-result-student-identity { color: var(--elite-text) !important; }
  .ma-app.ma-theme-dark .ma-profile-edit-tag { color: #DCE8F8 !important; background: #254A8A !important; border-color: #3B609B !important; }
  .ma-app.ma-theme-dark .ma-profile-edit-password-heading-icon { color: #FFD18A !important; background: #604218 !important; }
  .ma-app.ma-theme-dark .ma-student-selected-test-icon,
  .ma-app.ma-theme-dark .ma-test-context-option-icon,
  .ma-app.ma-theme-dark .ma-test-context-selected-icon { color: var(--elite-primary) !important; }
  .ma-app.ma-theme-dark .ma-test-context-picker-heading strong { color: var(--elite-text-strong) !important; }
  .ma-app.ma-theme-dark .ma-test-context-picker-heading span { color: var(--elite-text-secondary) !important; }
  .ma-app.ma-theme-dark .ma-test-header,
  .ma-app.ma-theme-dark .ma-test-stats,
  .ma-app.ma-theme-dark .ma-test-date { color: var(--elite-text-secondary) !important; }
  .ma-app.ma-theme-dark .ma-test-number { color: var(--elite-primary) !important; }
  .ma-app.ma-theme-dark .ma-sheet-list-item { color: var(--elite-text) !important; background: var(--elite-surface-soft) !important; border-color: var(--elite-border) !important; }
  .ma-app.ma-theme-dark .ma-sheet-list-item.active { color: #F0F5FF !important; background: #254A8A !important; }
  .ma-app.ma-theme-dark .ma-filter-section,
  .ma-app.ma-theme-dark .ma-filter-section-heading,
  .ma-app.ma-theme-dark .ma-sheet-list { color: var(--elite-text) !important; }
  .ma-app.ma-theme-dark .ma-sf-badge,
  .ma-app.ma-theme-dark .ma-list-count { color: var(--elite-text) !important; background: var(--elite-surface-soft) !important; border-color: var(--elite-border) !important; }
  .ma-app.ma-theme-dark .ma-result-student-progress > span { box-shadow: none !important; }
  .ma-app.ma-theme-dark .ma-dashboard-record-arrow { color: var(--elite-text) !important; background: var(--elite-surface) !important; }
  .ma-app.ma-theme-dark .ma-active-test-stats strong small { color: var(--elite-text-secondary) !important; }
  .ma-app.ma-theme-dark .ma-active-tests-empty button { color: #123066 !important; background: #ADC6F5 !important; }
  .ma-app.ma-theme-dark .ma-active-tests-empty button svg { color: #123066 !important; }
  .ma-app.ma-theme-dark .ma-stats-big-item { background: var(--elite-surface-soft) !important; }
  .ma-app.ma-theme-dark .ma-stats-hero-item { background: var(--elite-surface) !important; }
  .ma-app.ma-theme-dark .ma-settings-about .ma-settings-item-title { color: var(--elite-text-strong) !important; }
  .ma-app.ma-theme-dark .ma-settings-about .ma-settings-item-sub { color: var(--elite-text-secondary) !important; }

  /* Tests banner artwork follows the student hero's layered illustration style. */
  .ma-tests-banner-art {
    position: absolute;
    z-index: 1;
    left: -5px;
    bottom: -5px;
    width: clamp(138px, 43%, 170px);
    height: auto;
    aspect-ratio: 230 / 205;
    display: block;
    opacity: 1;
    pointer-events: none;
    animation: ma-hero-float 5s ease-in-out infinite;
  }
  .ma-tests-education-illustration { display: block; width: 100%; height: 100%; overflow: visible; }
  @media (max-width: 380px) {
    .ma-tests-banner-art { left: -12px; bottom: -5px; width: 43%; max-width: 150px; }
  }

  /* ============================================================
     ELITE SOFT MIDNIGHT — COMFORT-FIRST DARK THEME
     One calm, layered palette with explicit foreground/background pairs.
     This is intentionally the final theme layer to neutralize legacy rules.
  ============================================================ */
  .ma-app.ma-theme-dark {
    /* Canvas and layered surfaces */
    --elite-bg: #161F2D;
    --elite-surface: #202D3F;
    --elite-surface-raised: #26364A;
    --elite-surface-soft: #2B3A4E;
    --elite-surface-inset: #1B293A;

    /* Comfortable text hierarchy — avoid pure white */
    --elite-text: #E5EAF2;
    --elite-text-strong: #F1F4F8;
    --elite-text-secondary: #B4C0CE;
    --elite-text-muted: #91A0B4;

    /* Quiet separators and elevation */
    --elite-border: #40516A;
    --elite-border-soft: #34465C;
    --elite-shadow: 0 8px 24px rgba(4, 10, 20, .18);
    --elite-shadow-raised: 0 14px 34px rgba(4, 10, 20, .24);

    /* Elite blue — softer, with deep readable foreground */
    --elite-primary: #A9C4F0;
    --elite-on-primary: #1B3152;
    --elite-primary-hover: #BBD0F2;
    --elite-primary-soft: #385273;
    --elite-on-primary-soft: #E3ECF9;

    /* Teal is a supporting accent, not a competing primary */
    --elite-secondary: #83CFC3;
    --elite-on-secondary: #173C39;
    --elite-secondary-soft: #294F4B;
    --elite-on-secondary-soft: #D2EEE8;

    /* Low-saturation semantic colors */
    --elite-success: #91D0A9;
    --elite-on-success: #183B2A;
    --elite-success-soft: #294B3A;
    --elite-on-success-soft: #D7EFDF;

    --elite-danger: #EAA19A;
    --elite-on-danger: #482320;
    --elite-danger-soft: #593937;
    --elite-on-danger-soft: #F5DEDB;

    --elite-warning: #E9C98C;
    --elite-on-warning: #44351D;
    --elite-warning-soft: #55472F;
    --elite-on-warning-soft: #F2E5C8;

    --elite-disabled-bg: #35445A;
    --elite-disabled-text: #AAB6C6;
    --elite-focus: #A9C4F0;

    /* Legacy Material aliases still used by a few old components */
    --md-background: #161F2D;
    --md-surface: #202D3F;
    --md-surface-variant: #2B3A4E;
    --md-on-background: #E5EAF2;
    --md-on-surface: #E5EAF2;
    --md-on-surface-variant: #B4C0CE;
    --md-outline: #40516A;
    --md-primary: #A9C4F0;
    --md-on-primary: #1B3152;
    --md-primary-container: #385273;
    --md-on-primary-container: #E3ECF9;
    --md-error-container: #593937;
    --md-on-error-container: #F5DEDB;

    color-scheme: dark;
    color: var(--elite-text) !important;
    background: var(--elite-bg) !important;
    -webkit-font-smoothing: antialiased;
  }

  .ma-app.ma-theme-dark,
  .ma-app.ma-theme-dark .ma-main,
  .ma-app.ma-theme-dark .ma-tab {
    color: var(--elite-text) !important;
    background-color: var(--elite-bg) !important;
  }

  .ma-app.ma-theme-dark .ma-main {
    background: transparent !important;
    scrollbar-color: #53647C transparent;
  }

  /* App chrome */
  .ma-app.ma-theme-dark .ma-topbar {
    color: var(--elite-text) !important;
    background: rgba(25, 37, 53, .94) !important;
    border-bottom: 1px solid rgba(64, 81, 106, .58) !important;
    box-shadow: 0 1px 0 rgba(230, 238, 248, .025) !important;
  }
  .ma-app.ma-theme-dark .ma-topbar-user-name,
  .ma-app.ma-theme-dark .ma-topbar-logo-slot,
  .ma-app.ma-theme-dark .ma-topbar-user-text { color: var(--elite-text-strong) !important; }
  .ma-app.ma-theme-dark .ma-topbar-user-role { color: var(--elite-text-secondary) !important; }
  .ma-app.ma-theme-dark .ma-topbar-avatar {
    color: #F1F4F8 !important;
    background: linear-gradient(145deg, #6D91C2, #45698F) !important;
    border-color: rgba(228, 237, 249, .78) !important;
    box-shadow: 0 4px 12px rgba(3, 10, 20, .24) !important;
  }
  .ma-app.ma-theme-dark .ma-topbar-refresh {
    color: var(--elite-text-secondary) !important;
    background: var(--elite-surface-raised) !important;
    border: 1px solid var(--elite-border-soft) !important;
    box-shadow: 0 5px 14px rgba(4, 10, 20, .18) !important;
  }
  .ma-app.ma-theme-dark .ma-bottom-nav { background: transparent !important; }
  .ma-app.ma-theme-dark .ma-nav-pill,
  .ma-app.ma-theme-dark .ma-nav-search-button {
    color: var(--elite-text-secondary) !important;
    background: rgba(32, 45, 63, .96) !important;
    border: 1px solid var(--elite-border-soft) !important;
    box-shadow: 0 12px 28px rgba(4, 10, 20, .25), inset 0 1px 0 rgba(238, 244, 252, .035) !important;
  }
  .ma-app.ma-theme-dark .ma-nav-item,
  .ma-app.ma-theme-dark .ma-nav-item:not(.active) .ma-nav-icon-wrapper,
  .ma-app.ma-theme-dark .ma-nav-item:not(.active) .ma-nav-label {
    color: var(--elite-text-secondary) !important;
    -webkit-text-fill-color: var(--elite-text-secondary) !important;
  }
  .ma-app.ma-theme-dark .ma-nav-item.active,
  .ma-app.ma-theme-dark .ma-nav-search-button.is-active {
    color: var(--elite-on-primary-soft) !important;
    -webkit-text-fill-color: var(--elite-on-primary-soft) !important;
    background: #3A5578 !important;
    border-color: rgba(169, 196, 240, .24) !important;
    box-shadow: inset 0 1px 0 rgba(255,255,255,.07), 0 4px 12px rgba(4,10,20,.15) !important;
  }
  .ma-app.ma-theme-dark .ma-nav-item.active .ma-nav-label,
  .ma-app.ma-theme-dark .ma-nav-item.active .ma-nav-icon-wrapper,
  .ma-app.ma-theme-dark .ma-nav-search-button.is-active svg { color: #EAF1FC !important; -webkit-text-fill-color: #EAF1FC !important; }
  .ma-app.ma-theme-dark .ma-nav-badge { color: #FFF !important; background: #A94B49 !important; border-color: var(--elite-surface) !important; }

  /* Primary cards and raised panels */
  .ma-app.ma-theme-dark .ma-student-card,
  .ma-app.ma-theme-dark .ma-student-list-card,
  .ma-app.ma-theme-dark .ma-test-card,
  .ma-app.ma-theme-dark .ma-result-card,
  .ma-app.ma-theme-dark .ma-result-student-card,
  .ma-app.ma-theme-dark .ma-stats-card,
  .ma-app.ma-theme-dark .ma-stats-hero-item,
  .ma-app.ma-theme-dark .ma-settings-group,
  .ma-app.ma-theme-dark .ma-active-test-card,
  .ma-app.ma-theme-dark .ma-dashboard-record-card,
  .ma-app.ma-theme-dark .ma-dashboard-empty,
  .ma-app.ma-theme-dark .ma-empty,
  .ma-app.ma-theme-dark .ma-profile-card,
  .ma-app.ma-theme-dark .ma-latest-student-card,
  .ma-app.ma-theme-dark .ma-student-profile-hero,
  .ma-app.ma-theme-dark .ma-student-selected-test,
  .ma-app.ma-theme-dark .ma-student-edit-summary,
  .ma-app.ma-theme-dark .ma-student-edit-field-card,
  .ma-app.ma-theme-dark .ma-student-action-profile,
  .ma-app.ma-theme-dark .ma-activation-confirm-test,
  .ma-app.ma-theme-dark .ma-activation-confirm-breakdown > div,
  .ma-app.ma-theme-dark .ma-activation-confirm-total,
  .ma-app.ma-theme-dark .ma-edit-current-card,
  .ma-app.ma-theme-dark .ma-test-context-picker,
  .ma-app.ma-theme-dark .ma-active-tests-empty,
  .ma-app.ma-theme-dark .ma-stats-big-item,
  .ma-app.ma-theme-dark .ma-activate-info,
  .ma-app.ma-theme-dark .ma-delete-body,
  .ma-app.ma-theme-dark .ma-student-profile-details,
  .ma-app.ma-theme-dark .ma-settings-about {
    color: var(--elite-text) !important;
    background: var(--elite-surface) !important;
    border-color: var(--elite-border-soft) !important;
    box-shadow: var(--elite-shadow) !important;
  }
  .ma-app.ma-theme-dark .ma-stats-hero-item,
  .ma-app.ma-theme-dark .ma-stats-big-item,
  .ma-app.ma-theme-dark .ma-student-edit-field-card,
  .ma-app.ma-theme-dark .ma-activation-confirm-breakdown > div { background: var(--elite-surface-raised) !important; }

  /* Softly differentiated hero panels */
  .ma-app.ma-theme-dark .ma-dashboard-hero,
  .ma-app.ma-theme-dark .ma-active-test-overview,
  .ma-app.ma-theme-dark .ma-activation-confirm-hero,
  .ma-app.ma-theme-dark .ma-student-action-premium,
  .ma-app.ma-theme-dark .ma-student-edit-premium {
    color: var(--elite-text) !important;
    background: linear-gradient(145deg, #2A3C53 0%, #223247 58%, #1E2C40 100%) !important;
    border-color: #465A73 !important;
    box-shadow: var(--elite-shadow-raised) !important;
  }
  .ma-app.ma-theme-dark .ma-dashboard-record-card.is-blue { background: #344D6B !important; border-color: #4A6382 !important; }
  .ma-app.ma-theme-dark .ma-dashboard-record-card.is-navy { background: #29394F !important; border-color: #40536D !important; }
  .ma-app.ma-theme-dark .ma-dashboard-record-title,
  .ma-app.ma-theme-dark .ma-dashboard-record-value { color: #F0F4FA !important; -webkit-text-fill-color: #F0F4FA !important; }
  .ma-app.ma-theme-dark .ma-dashboard-record-subtitle { color: #C7D2E0 !important; -webkit-text-fill-color: #C7D2E0 !important; }

  /* Nested inset controls and compact surfaces */
  .ma-app.ma-theme-dark .ma-student-action-item,
  .ma-app.ma-theme-dark .ma-student-action-premium-item,
  .ma-app.ma-theme-dark .ma-sheet-list-item,
  .ma-app.ma-theme-dark .ma-filter-switch-list,
  .ma-app.ma-theme-dark .ma-profile-edit-section,
  .ma-app.ma-theme-dark .ma-profile-edit-password-section,
  .ma-app.ma-theme-dark .ma-student-edit-control,
  .ma-app.ma-theme-dark .ma-profile-edit-control,
  .ma-app.ma-theme-dark .ma-search-wrapper,
  .ma-app.ma-theme-dark .ma-result-student-progress,
  .ma-app.ma-theme-dark .ma-progress-bar,
  .ma-app.ma-theme-dark .ma-bar-track,
  .ma-app.ma-theme-dark .ma-test-context-option,
  .ma-app.ma-theme-dark .ma-sort-filter-bar,
  .ma-app.ma-theme-dark .ma-student-scope-switch,
  .ma-app.ma-theme-dark .ma-segmented-control,
  .ma-app.ma-theme-dark .ma-page-size-options,
  .ma-app.ma-theme-dark .ma-activation-confirm-note,
  .ma-app.ma-theme-dark .ma-student-edit-summary,
  .ma-app.ma-theme-dark .ma-student-profile-meta,
  .ma-app.ma-theme-dark .ma-detail-meta-card {
    color: var(--elite-text) !important;
    background: var(--elite-surface-soft) !important;
    border-color: var(--elite-border) !important;
  }
  .ma-app.ma-theme-dark .ma-student-action-item,
  .ma-app.ma-theme-dark .ma-student-action-premium-item,
  .ma-app.ma-theme-dark .ma-test-context-option {
    box-shadow: 0 3px 10px rgba(4, 10, 20, .10) !important;
  }
  .ma-app.ma-theme-dark .ma-sheet-list-item.active,
  .ma-app.ma-theme-dark .ma-test-context-option.is-selected,
  .ma-app.ma-theme-dark .ma-chip.active,
  .ma-app.ma-theme-dark .ma-sf-btn.active,
  .ma-app.ma-theme-dark .ma-student-scope-switch button.is-active,
  .ma-app.ma-theme-dark .ma-segmented-control button.active,
  .ma-app.ma-theme-dark .ma-page-size-options button.active {
    color: #EAF1FC !important;
    -webkit-text-fill-color: #EAF1FC !important;
    background: #3A5578 !important;
    border-color: #5A7394 !important;
  }

  /* Sheets and overlays */
  .ma-app.ma-theme-dark .ma-sheet,
  .ma-app.ma-theme-dark .ma-sheet--student-actions,
  .ma-app.ma-theme-dark .ma-sheet--profile-edit,
  .ma-app.ma-theme-dark .ma-sheet--premium-student,
  .ma-app.ma-theme-dark .ma-sheet--premium-edit-student,
  .ma-app.ma-theme-dark .ma-sheet--activation-confirm {
    color: var(--elite-text) !important;
    background: #202D3F !important;
    border: 1px solid var(--elite-border) !important;
    box-shadow: 0 -16px 42px rgba(4, 10, 20, .34) !important;
  }
  .ma-app.ma-theme-dark .ma-sheet-header,
  .ma-app.ma-theme-dark .ma-profile-edit-footer,
  .ma-app.ma-theme-dark .ma-student-edit-actions {
    color: var(--elite-text) !important;
    background: #202D3F !important;
    border-color: var(--elite-border-soft) !important;
  }
  .ma-app.ma-theme-dark .ma-sheet-overlay { background: rgba(6, 12, 21, .70) !important; }
  .ma-app.ma-theme-dark .ma-sheet-handle { background: #697B92 !important; }
  .ma-app.ma-theme-dark .ma-sheet-title,
  .ma-app.ma-theme-dark .ma-sheet-title-badge { color: var(--elite-text-strong) !important; }
  .ma-app.ma-theme-dark .ma-sheet-close { color: var(--elite-text-secondary) !important; background: var(--elite-surface-raised) !important; border-color: var(--elite-border) !important; }

  /* Main type hierarchy */
  .ma-app.ma-theme-dark .ma-section-title,
  .ma-app.ma-theme-dark .ma-list-heading-title,
  .ma-app.ma-theme-dark .ma-list-heading-copy,
  .ma-app.ma-theme-dark .ma-settings-group-title,
  .ma-app.ma-theme-dark .ma-settings-item-title,
  .ma-app.ma-theme-dark .ma-profile-name,
  .ma-app.ma-theme-dark .ma-student-name,
  .ma-app.ma-theme-dark .ma-latest-student-name,
  .ma-app.ma-theme-dark .ma-result-name,
  .ma-app.ma-theme-dark .ma-test-title,
  .ma-app.ma-theme-dark .ma-detail-title,
  .ma-app.ma-theme-dark .ma-stats-card-title,
  .ma-app.ma-theme-dark .ma-stats-big-value,
  .ma-app.ma-theme-dark .ma-stats-hero-value,
  .ma-app.ma-theme-dark .ma-active-tests-heading h2,
  .ma-app.ma-theme-dark .ma-dashboard-section-heading h2,
  .ma-app.ma-theme-dark .ma-student-action-copy strong,
  .ma-app.ma-theme-dark .ma-student-action-premium-copy strong,
  .ma-app.ma-theme-dark .ma-student-delete-premium strong,
  .ma-app.ma-theme-dark .ma-student-detail-copy strong,
  .ma-app.ma-theme-dark .ma-student-edit-summary-copy strong,
  .ma-app.ma-theme-dark .ma-student-edit-field-heading strong,
  .ma-app.ma-theme-dark .ma-profile-edit-section-heading strong,
  .ma-app.ma-theme-dark .ma-activation-confirm-copy strong,
  .ma-app.ma-theme-dark .ma-activation-confirm-test strong,
  .ma-app.ma-theme-dark .ma-activation-confirm-total strong,
  .ma-app.ma-theme-dark .ma-activation-confirm-breakdown strong,
  .ma-app.ma-theme-dark .ma-delete-title,
  .ma-app.ma-theme-dark .ma-empty-title,
  .ma-app.ma-theme-dark .ma-dashboard-empty strong,
  .ma-app.ma-theme-dark .ma-active-test-title-copy strong,
  .ma-app.ma-theme-dark .ma-result-student-score strong,
  .ma-app.ma-theme-dark .ma-profile-edit-intro-copy strong,
  .ma-app.ma-theme-dark .ma-student-edit-summary-copy strong,
  .ma-app.ma-theme-dark .ma-test-context-option-copy strong,
  .ma-app.ma-theme-dark .ma-settings-about .ma-settings-item-title {
    color: var(--elite-text-strong) !important;
    -webkit-text-fill-color: var(--elite-text-strong) !important;
  }
  .ma-app.ma-theme-dark .ma-section-kicker,
  .ma-app.ma-theme-dark .ma-section-subtitle,
  .ma-app.ma-theme-dark .ma-list-heading-sub,
  .ma-app.ma-theme-dark .ma-settings-group-sub,
  .ma-app.ma-theme-dark .ma-settings-item-sub,
  .ma-app.ma-theme-dark .ma-settings-footer,
  .ma-app.ma-theme-dark .ma-profile-role,
  .ma-app.ma-theme-dark .ma-meta-item,
  .ma-app.ma-theme-dark .ma-meta-school,
  .ma-app.ma-theme-dark .ma-latest-student-subtitle,
  .ma-app.ma-theme-dark .ma-test-date,
  .ma-app.ma-theme-dark .ma-test-number,
  .ma-app.ma-theme-dark .ma-test-stats,
  .ma-app.ma-theme-dark .ma-result-meta,
  .ma-app.ma-theme-dark .ma-school-text,
  .ma-app.ma-theme-dark .ma-student-action-copy small,
  .ma-app.ma-theme-dark .ma-student-action-premium-copy small,
  .ma-app.ma-theme-dark .ma-student-delete-premium small,
  .ma-app.ma-theme-dark .ma-student-detail-copy small,
  .ma-app.ma-theme-dark .ma-student-edit-summary-copy small,
  .ma-app.ma-theme-dark .ma-student-edit-summary-copy span,
  .ma-app.ma-theme-dark .ma-student-edit-hint,
  .ma-app.ma-theme-dark .ma-profile-edit-section-heading span,
  .ma-app.ma-theme-dark .ma-profile-edit-intro-copy span,
  .ma-app.ma-theme-dark .ma-profile-edit-field-hint,
  .ma-app.ma-theme-dark .ma-activation-confirm-copy small,
  .ma-app.ma-theme-dark .ma-activation-confirm-test small,
  .ma-app.ma-theme-dark .ma-activation-confirm-breakdown small,
  .ma-app.ma-theme-dark .ma-activation-confirm-note,
  .ma-app.ma-theme-dark .ma-empty-sub,
  .ma-app.ma-theme-dark .ma-dashboard-empty span,
  .ma-app.ma-theme-dark .ma-active-tests-subtitle,
  .ma-app.ma-theme-dark .ma-active-test-title-copy > span,
  .ma-app.ma-theme-dark .ma-active-test-stat-label,
  .ma-app.ma-theme-dark .ma-active-test-stats strong small,
  .ma-app.ma-theme-dark .ma-result-grade,
  .ma-app.ma-theme-dark .ma-stats-big-label,
  .ma-app.ma-theme-dark .ma-stats-hero-label,
  .ma-app.ma-theme-dark .ma-bar-label,
  .ma-app.ma-theme-dark .ma-bar-value,
  .ma-app.ma-theme-dark .ma-filter-section-hint,
  .ma-app.ma-theme-dark .ma-sheet-hint,
  .ma-app.ma-theme-dark .ma-sort-dir-label,
  .ma-app.ma-theme-dark .ma-settings-about .ma-settings-item-sub,
  .ma-app.ma-theme-dark .ma-test-context-option-copy small {
    color: var(--elite-text-secondary) !important;
    -webkit-text-fill-color: var(--elite-text-secondary) !important;
  }
  .ma-app.ma-theme-dark p,
  .ma-app.ma-theme-dark .ma-sheet-subtitle,
  .ma-app.ma-theme-dark .ma-activate-sub,
  .ma-app.ma-theme-dark .ma-activate-meta,
  .ma-app.ma-theme-dark .ma-delete-msg,
  .ma-app.ma-theme-dark .ma-detail-meta,
  .ma-app.ma-theme-dark .ma-detail-header {
    color: var(--elite-text-secondary) !important;
  }

  /* Status badges — soft semantic surfaces, not neon colors */
  .ma-app.ma-theme-dark .ma-status-open,
  .ma-app.ma-theme-dark .ma-latest-status.is-active,
  .ma-app.ma-theme-dark .ma-student-profile-status.is-active,
  .ma-app.ma-theme-dark .ma-student-action-status.is-active,
  .ma-app.ma-theme-dark .ma-result-percentage.pass {
    color: #D8F0E0 !important;
    -webkit-text-fill-color: #D8F0E0 !important;
    background: #294B3A !important;
    border: 1px solid #426B53 !important;
  }
  .ma-app.ma-theme-dark .ma-status-closed,
  .ma-app.ma-theme-dark .ma-latest-status.is-completed,
  .ma-app.ma-theme-dark .ma-student-profile-status.is-completed,
  .ma-app.ma-theme-dark .ma-student-action-status.is-completed,
  .ma-app.ma-theme-dark .ma-chip.active,
  .ma-app.ma-theme-dark .ma-sf-btn.active {
    color: #E3ECF9 !important;
    -webkit-text-fill-color: #E3ECF9 !important;
    background: #354D6C !important;
    border: 1px solid #526B8B !important;
  }
  .ma-app.ma-theme-dark .ma-latest-status.is-pending,
  .ma-app.ma-theme-dark .ma-student-profile-status.is-neutral,
  .ma-app.ma-theme-dark .ma-student-action-status.is-neutral {
    color: #F2E5C8 !important;
    -webkit-text-fill-color: #F2E5C8 !important;
    background: #55472F !important;
    border: 1px solid #75613E !important;
  }
  .ma-app.ma-theme-dark .ma-result-percentage.fail,
  .ma-app.ma-theme-dark .ma-deactivate-btn,
  .ma-app.ma-theme-dark .ma-student-inline-action.is-danger,
  .ma-app.ma-theme-dark .ma-student-action-delete,
  .ma-app.ma-theme-dark .ma-delete-btn,
  .ma-app.ma-theme-dark .ma-btn-danger {
    color: #F5DEDB !important;
    -webkit-text-fill-color: #F5DEDB !important;
    background: #593937 !important;
    border-color: #79514F !important;
  }
  .ma-app.ma-theme-dark .ma-result-student-progress > span.pass { background: #91D0A9 !important; }
  .ma-app.ma-theme-dark .ma-result-student-progress > span.fail { background: #EAA19A !important; }
  .ma-app.ma-theme-dark .ma-result-student-progress > span,
  .ma-app.ma-theme-dark .ma-active-test-progress > span { box-shadow: none !important; }

  /* Primary actions: pale Elite blue with dark navy text */
  .ma-app.ma-theme-dark .ma-btn-primary,
  .ma-app.ma-theme-dark .ma-edit-btn.primary,
  .ma-app.ma-theme-dark .ma-profile-edit-save,
  .ma-app.ma-theme-dark .ma-student-edit-save,
  .ma-app.ma-theme-dark .ma-activation-confirm-submit,
  .ma-app.ma-theme-dark .ma-hero-cta,
  .ma-app.ma-theme-dark .ma-action-btn.is-activate-all,
  .ma-app.ma-theme-dark .ma-action-btn.full,
  .ma-app.ma-theme-dark .ma-activate-btn,
  .ma-app.ma-theme-dark .ma-student-inline-action.is-primary,
  .ma-app.ma-theme-dark .ma-logout-btn,
  .ma-app.ma-theme-dark .ma-active-tests-empty button {
    color: #1B3152 !important;
    -webkit-text-fill-color: #1B3152 !important;
    background: #A9C4F0 !important;
    border: 1px solid #A9C4F0 !important;
    box-shadow: 0 5px 14px rgba(4, 10, 20, .18) !important;
  }
  .ma-app.ma-theme-dark .ma-btn-primary *,
  .ma-app.ma-theme-dark .ma-edit-btn.primary *,
  .ma-app.ma-theme-dark .ma-profile-edit-save *,
  .ma-app.ma-theme-dark .ma-student-edit-save *,
  .ma-app.ma-theme-dark .ma-activation-confirm-submit *,
  .ma-app.ma-theme-dark .ma-hero-cta *,
  .ma-app.ma-theme-dark .ma-action-btn.is-activate-all *,
  .ma-app.ma-theme-dark .ma-action-btn.full *,
  .ma-app.ma-theme-dark .ma-activate-btn *,
  .ma-app.ma-theme-dark .ma-student-inline-action.is-primary *,
  .ma-app.ma-theme-dark .ma-logout-btn *,
  .ma-app.ma-theme-dark .ma-active-tests-empty button * {
    color: #1B3152 !important;
    -webkit-text-fill-color: #1B3152 !important;
  }
  .ma-app.ma-theme-dark .ma-btn-primary svg,
  .ma-app.ma-theme-dark .ma-edit-btn.primary svg,
  .ma-app.ma-theme-dark .ma-profile-edit-save svg,
  .ma-app.ma-theme-dark .ma-student-edit-save svg,
  .ma-app.ma-theme-dark .ma-activation-confirm-submit svg,
  .ma-app.ma-theme-dark .ma-hero-cta svg,
  .ma-app.ma-theme-dark .ma-action-btn.is-activate-all svg,
  .ma-app.ma-theme-dark .ma-action-btn.full svg,
  .ma-app.ma-theme-dark .ma-activate-btn svg,
  .ma-app.ma-theme-dark .ma-student-inline-action.is-primary svg,
  .ma-app.ma-theme-dark .ma-logout-btn svg,
  .ma-app.ma-theme-dark .ma-active-tests-empty button svg { color: #1B3152 !important; stroke: currentColor !important; }

  /* Secondary actions stay calm and neutral */
  .ma-app.ma-theme-dark .ma-btn-secondary,
  .ma-app.ma-theme-dark .ma-edit-btn.ghost,
  .ma-app.ma-theme-dark .ma-profile-edit-cancel,
  .ma-app.ma-theme-dark .ma-student-edit-cancel,
  .ma-app.ma-theme-dark .ma-activation-confirm-cancel,
  .ma-app.ma-theme-dark .ma-back-btn,
  .ma-app.ma-theme-dark .ma-sf-btn,
  .ma-app.ma-theme-dark .ma-chip,
  .ma-app.ma-theme-dark .ma-load-more,
  .ma-app.ma-theme-dark .ma-settings-action,
  .ma-app.ma-theme-dark .ma-search-clear,
  .ma-app.ma-theme-dark .ma-student-menu-button,
  .ma-app.ma-theme-dark .ma-profile-edit-btn,
  .ma-app.ma-theme-dark .ma-nav-search-button:not(.is-active) {
    color: var(--elite-text) !important;
    -webkit-text-fill-color: var(--elite-text) !important;
    background: var(--elite-surface-raised) !important;
    border-color: var(--elite-border) !important;
    box-shadow: 0 3px 10px rgba(4, 10, 20, .10) !important;
  }
  .ma-app.ma-theme-dark .ma-btn-secondary svg,
  .ma-app.ma-theme-dark .ma-edit-btn.ghost svg,
  .ma-app.ma-theme-dark .ma-profile-edit-cancel svg,
  .ma-app.ma-theme-dark .ma-student-edit-cancel svg,
  .ma-app.ma-theme-dark .ma-activation-confirm-cancel svg,
  .ma-app.ma-theme-dark .ma-back-btn svg,
  .ma-app.ma-theme-dark .ma-sf-btn svg,
  .ma-app.ma-theme-dark .ma-chip svg,
  .ma-app.ma-theme-dark .ma-load-more svg,
  .ma-app.ma-theme-dark .ma-settings-action svg,
  .ma-app.ma-theme-dark .ma-search-clear svg,
  .ma-app.ma-theme-dark .ma-student-menu-button svg,
  .ma-app.ma-theme-dark .ma-profile-edit-btn svg { color: currentColor !important; stroke: currentColor !important; }
  .ma-app.ma-theme-dark .ma-load-more {
    color: #E3ECF9 !important;
    -webkit-text-fill-color: #E3ECF9 !important;
    background: #354D6C !important;
    border-color: #526B8B !important;
  }
  .ma-app.ma-theme-dark .ma-load-more-copy strong,
  .ma-app.ma-theme-dark .ma-load-more svg { color: #E3ECF9 !important; -webkit-text-fill-color: #E3ECF9 !important; }
  .ma-app.ma-theme-dark .ma-load-more-copy small { color: #C0CCDA !important; -webkit-text-fill-color: #C0CCDA !important; }

  /* Teal secondary action is distinct from the primary blue */
  .ma-app.ma-theme-dark .ma-reactivate-btn,
  .ma-app.ma-theme-dark .ma-student-inline-action.is-secondary {
    color: #D2EEE8 !important;
    -webkit-text-fill-color: #D2EEE8 !important;
    background: #294F4B !important;
    border-color: #47746D !important;
  }
  .ma-app.ma-theme-dark .ma-reactivate-btn svg,
  .ma-app.ma-theme-dark .ma-student-inline-action.is-secondary svg { color: currentColor !important; stroke: currentColor !important; }
  .ma-app.ma-theme-dark .ma-deactivate-btn svg,
  .ma-app.ma-theme-dark .ma-student-inline-action.is-danger svg,
  .ma-app.ma-theme-dark .ma-student-action-delete svg,
  .ma-app.ma-theme-dark .ma-delete-btn svg { color: currentColor !important; stroke: currentColor !important; }
  .ma-app.ma-theme-dark .ma-student-action-delete-copy strong,
  .ma-app.ma-theme-dark .ma-student-inline-action.is-danger > span { color: #F5DEDB !important; -webkit-text-fill-color: #F5DEDB !important; }

  /* Inputs, selects, search, textareas */
  .ma-app.ma-theme-dark input,
  .ma-app.ma-theme-dark textarea,
  .ma-app.ma-theme-dark select,
  .ma-app.ma-theme-dark .ma-edit-input,
  .ma-app.ma-theme-dark .ma-profile-edit-control,
  .ma-app.ma-theme-dark .ma-student-edit-control,
  .ma-app.ma-theme-dark .ma-search-input,
  .ma-app.ma-theme-dark .ma-search-wrapper,
  .ma-app.ma-theme-dark .ma-search-box {
    color: var(--elite-text-strong) !important;
    -webkit-text-fill-color: var(--elite-text-strong) !important;
    background-color: var(--elite-surface-inset) !important;
    border-color: var(--elite-border) !important;
    caret-color: var(--elite-primary) !important;
    box-shadow: inset 0 1px 2px rgba(4, 10, 20, .12) !important;
  }
  .ma-app.ma-theme-dark input::placeholder,
  .ma-app.ma-theme-dark textarea::placeholder,
  .ma-app.ma-theme-dark .ma-search-input::placeholder,
  .ma-app.ma-theme-dark .ma-profile-edit-control input::placeholder,
  .ma-app.ma-theme-dark .ma-student-edit-control input::placeholder {
    color: var(--elite-text-muted) !important;
    -webkit-text-fill-color: var(--elite-text-muted) !important;
    opacity: 1 !important;
    text-align: right !important;
  }
  .ma-app.ma-theme-dark input:focus,
  .ma-app.ma-theme-dark textarea:focus,
  .ma-app.ma-theme-dark select:focus,
  .ma-app.ma-theme-dark .ma-edit-input:focus {
    border-color: #7898C2 !important;
    box-shadow: 0 0 0 3px rgba(169, 196, 240, .13) !important;
  }
  .ma-app.ma-theme-dark option { color: var(--elite-text) !important; background: var(--elite-surface) !important; }
  .ma-app.ma-theme-dark .ma-edit-label,
  .ma-app.ma-theme-dark .ma-edit-field-label,
  .ma-app.ma-theme-dark .ma-filter-label,
  .ma-app.ma-theme-dark .ma-profile-edit-field > label,
  .ma-app.ma-theme-dark .ma-student-edit-input-group label { color: var(--elite-text) !important; }
  .ma-app.ma-theme-dark .ma-search-icon,
  .ma-app.ma-theme-dark .ma-edit-input-icon,
  .ma-app.ma-theme-dark .ma-profile-edit-control-icon,
  .ma-app.ma-theme-dark .ma-student-edit-field-icon { color: var(--elite-text-muted) !important; }

  /* Icon tiles, avatars, dividers and progress */
  .ma-app.ma-theme-dark .ma-empty-icon,
  .ma-app.ma-theme-dark .ma-dashboard-empty-icon,
  .ma-app.ma-theme-dark .ma-stats-hero-icon,
  .ma-app.ma-theme-dark .ma-page-intro-icon,
  .ma-app.ma-theme-dark .ma-activate-icon,
  .ma-app.ma-theme-dark .ma-delete-icon {
    color: var(--elite-primary) !important;
    background: #344A66 !important;
    border-color: #4B6280 !important;
  }
  .ma-app.ma-theme-dark .ma-profile-avatar,
  .ma-app.ma-theme-dark .ma-latest-avatar,
  .ma-app.ma-theme-dark .ma-student-avatar,
  .ma-app.ma-theme-dark .ma-student-profile-avatar,
  .ma-app.ma-theme-dark .ma-student-edit-avatar {
    color: #E8F0FC !important;
    background: linear-gradient(145deg, #5E83B1, #3D5F89) !important;
    border-color: rgba(224, 235, 250, .65) !important;
  }
  .ma-app.ma-theme-dark .ma-bar-track,
  .ma-app.ma-theme-dark .ma-progress-bar,
  .ma-app.ma-theme-dark .ma-result-student-progress { background: #35445A !important; }
  .ma-app.ma-theme-dark .ma-bar-fill.bar-blue,
  .ma-app.ma-theme-dark .ma-progress-fill { background: #9DB9E5 !important; }
  .ma-app.ma-theme-dark .ma-bar-fill.bar-purple { background: #AFA9D8 !important; }
  .ma-app.ma-theme-dark .ma-bar-fill.bar-gray { background: #7F8FA4 !important; }
  .ma-app.ma-theme-dark .ma-result-student-progress > span.pass,
  .ma-app.ma-theme-dark .ma-active-test-progress > span { background: #91D0A9 !important; }
  .ma-app.ma-theme-dark .ma-result-student-progress > span.fail { background: #EAA19A !important; }
  .ma-app.ma-theme-dark .ma-latest-divider,
  .ma-app.ma-theme-dark .ma-settings-divider,
  .ma-app.ma-theme-dark .ma-stats-hero-divider,
  .ma-app.ma-theme-dark .ma-latest-student-footer,
  .ma-app.ma-theme-dark .ma-student-card-footer-actions,
  .ma-app.ma-theme-dark .ma-sheet-header { border-color: var(--elite-border-soft) !important; }
  .ma-app.ma-theme-dark .ma-latest-chevron,
  .ma-app.ma-theme-dark .ma-stats-return svg,
  .ma-app.ma-theme-dark .ma-view-all svg,
  .ma-app.ma-theme-dark .ma-test-stats svg,
  .ma-app.ma-theme-dark .ma-result-student-score svg,
  .ma-app.ma-theme-dark .ma-latest-date svg,
  .ma-app.ma-theme-dark .ma-latest-time svg { color: var(--elite-text-secondary) !important; }
  .ma-app.ma-theme-dark .ma-latest-date,
  .ma-app.ma-theme-dark .ma-latest-time,
  .ma-app.ma-theme-dark .ma-result-student-footer,
  .ma-app.ma-theme-dark .ma-result-grade,
  .ma-app.ma-theme-dark .ma-test-header { color: var(--elite-text-secondary) !important; }
  .ma-app.ma-theme-dark .ma-live-dot { background: #91D0A9 !important; box-shadow: 0 0 0 3px rgba(145,208,169,.15) !important; }
  .ma-app.ma-theme-dark .ma-live-dot.is-idle { background: #91A0B4 !important; box-shadow: 0 0 0 3px rgba(145,160,180,.13) !important; }
  .ma-app.ma-theme-dark .ma-skeleton-circle,
  .ma-app.ma-theme-dark .ma-skeleton-line,
  .ma-app.ma-theme-dark .ma-skeleton-btn,
  .ma-app.ma-theme-dark .ma-latest-skeleton-avatar,
  .ma-app.ma-theme-dark .ma-latest-skeleton-copy span { background: #34445A !important; }

  /* Switches and active selections */
  .ma-app.ma-theme-dark .ma-toggle-row { color: var(--elite-text) !important; border-color: var(--elite-border-soft) !important; }
  .ma-app.ma-theme-dark .ma-toggle-title { color: var(--elite-text) !important; }
  .ma-app.ma-theme-dark .ma-toggle-description { color: var(--elite-text-secondary) !important; }
  .ma-app.ma-theme-dark .ma-switch { background: #526177 !important; }
  .ma-app.ma-theme-dark .ma-toggle-row.is-on .ma-switch { background: #6CB7AB !important; }
  .ma-app.ma-theme-dark .ma-switch span { background: #F1F4F8 !important; box-shadow: 0 1px 3px rgba(0,0,0,.20) !important; }
  .ma-app.ma-theme-dark .ma-student-scope-switch button,
  .ma-app.ma-theme-dark .ma-segmented-control button,
  .ma-app.ma-theme-dark .ma-page-size-options button { color: var(--elite-text-secondary) !important; -webkit-text-fill-color: var(--elite-text-secondary) !important; background: transparent !important; }
  .ma-app.ma-theme-dark .ma-student-scope-switch button.is-active,
  .ma-app.ma-theme-dark .ma-segmented-control button.active,
  .ma-app.ma-theme-dark .ma-page-size-options button.active { color: #EAF1FC !important; -webkit-text-fill-color: #EAF1FC !important; background: #3A5578 !important; }

  /* Test monitoring cards and contextual labels */
  .ma-app.ma-theme-dark .ma-active-test-stat-label,
  .ma-app.ma-theme-dark .ma-active-test-stats strong small { color: var(--elite-text-secondary) !important; }
  .ma-app.ma-theme-dark .ma-active-test-stats .is-completed .ma-active-test-stat-label,
  .ma-app.ma-theme-dark .ma-active-test-stats .is-completed strong { color: #BFE5CA !important; }
  .ma-app.ma-theme-dark .ma-active-test-stats .is-progress .ma-active-test-stat-label,
  .ma-app.ma-theme-dark .ma-active-test-stats .is-progress strong { color: #C7D9F5 !important; }
  .ma-app.ma-theme-dark .ma-active-test-stats .is-pending .ma-active-test-stat-label,
  .ma-app.ma-theme-dark .ma-active-test-stats .is-pending strong { color: #EAD3A7 !important; }
  .ma-app.ma-theme-dark .ma-dashboard-active-test-label { color: #D4DFEE !important; }
  .ma-app.ma-theme-dark .ma-test-context-picker-heading strong { color: var(--elite-text-strong) !important; }
  .ma-app.ma-theme-dark .ma-test-context-picker-heading span { color: var(--elite-text-secondary) !important; }
  .ma-app.ma-theme-dark .ma-student-selected-test-icon,
  .ma-app.ma-theme-dark .ma-test-context-option-icon,
  .ma-app.ma-theme-dark .ma-test-context-selected-icon,
  .ma-app.ma-theme-dark .ma-test-number { color: var(--elite-primary) !important; }
  .ma-app.ma-theme-dark .ma-filter-section,
  .ma-app.ma-theme-dark .ma-filter-section-heading,
  .ma-app.ma-theme-dark .ma-sheet-list { color: var(--elite-text) !important; }
  .ma-app.ma-theme-dark .ma-sf-badge,
  .ma-app.ma-theme-dark .ma-list-count,
  .ma-app.ma-theme-dark .ma-dashboard-record-arrow { color: var(--elite-text) !important; background: var(--elite-surface-raised) !important; border-color: var(--elite-border) !important; }

  /* Disabled controls should look quiet but remain legible */
  .ma-app.ma-theme-dark button:disabled,
  .ma-app.ma-theme-dark button[aria-disabled="true"] {
    color: var(--elite-disabled-text) !important;
    -webkit-text-fill-color: var(--elite-disabled-text) !important;
    background: var(--elite-disabled-bg) !important;
    border-color: #4A5A70 !important;
    box-shadow: none !important;
    opacity: .88 !important;
    cursor: not-allowed !important;
  }
  .ma-app.ma-theme-dark button:disabled *,
  .ma-app.ma-theme-dark button[aria-disabled="true"] * { color: var(--elite-disabled-text) !important; -webkit-text-fill-color: var(--elite-disabled-text) !important; }
  .ma-app.ma-theme-dark button:disabled svg,
  .ma-app.ma-theme-dark button[aria-disabled="true"] svg { color: var(--elite-disabled-text) !important; stroke: currentColor !important; }
  .ma-app.ma-theme-dark button:focus-visible,
  .ma-app.ma-theme-dark input:focus-visible,
  .ma-app.ma-theme-dark select:focus-visible,
  .ma-app.ma-theme-dark textarea:focus-visible { outline: 2px solid rgba(169,196,240,.72) !important; outline-offset: 2px !important; }

  /* Miscellaneous elements that previously inherited old hard-coded colors */
  .ma-app.ma-theme-dark .ma-profile-edit-tag { color: #E3ECF9 !important; background: #354D6C !important; border-color: #526B8B !important; }
  .ma-app.ma-theme-dark .ma-profile-edit-password-heading-icon { color: #E9C98C !important; background: #55472F !important; }
  .ma-app.ma-theme-dark .ma-active-body,
  .ma-app.ma-theme-dark .ma-profile-copy,
  .ma-app.ma-theme-dark .ma-latest-student-copy,
  .ma-app.ma-theme-dark .ma-student-profile-copy,
  .ma-app.ma-theme-dark .ma-result-student-identity { color: var(--elite-text) !important; }
  .ma-app.ma-theme-dark .ma-active-tests-subtitle,
  .ma-app.ma-theme-dark .ma-view-all,
  .ma-app.ma-theme-dark .ma-stats-return { color: var(--elite-text-secondary) !important; }

  @media (prefers-reduced-motion: reduce) {
    .ma-app.ma-theme-dark *,
    .ma-app.ma-theme-dark *::before,
    .ma-app.ma-theme-dark *::after {
      animation-duration: .01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: .01ms !important;
      scroll-behavior: auto !important;
    }
  }

  /* LTR layout: keep the existing visual language while mirroring directional alignment. */
  .ma-app[dir="ltr"] { direction: ltr !important; text-align: left; }
  .ma-app[dir="ltr"] .ma-topbar.ma-topbar-modern,
  .ma-app[dir="ltr"] .ma-activation-confirm-layout,
  .ma-app[dir="ltr"] .ma-sheet--activation-confirm,
  .ma-app[dir="ltr"] .ma-sheet--activation-confirm .ma-sheet-header,
  .ma-app[dir="ltr"] .ma-sheet--activation-confirm .ma-sheet-header-left,
  .ma-app[dir="ltr"] .ma-student-profile-hero,
  .ma-app[dir="ltr"] .ma-student-profile-details,
  .ma-app[dir="ltr"] .ma-student-action-premium-item,
  .ma-app[dir="ltr"] .ma-student-delete-premium,
  .ma-app[dir="ltr"] .ma-student-edit-summary,
  .ma-app[dir="ltr"] .ma-student-edit-control,
  .ma-app[dir="ltr"] .ma-latest-student-footer,
  .ma-app[dir="ltr"] .ma-load-more,
  .ma-app[dir="ltr"] .ma-result-student-card,
  .ma-app[dir="ltr"] .ma-result-student-footer,
  .ma-app[dir="ltr"] .ma-profile-edit-intro,
  .ma-app[dir="ltr"] .ma-profile-edit-control { direction: ltr !important; }

  .ma-app[dir="ltr"] .ma-active-title,
  .ma-app[dir="ltr"] .ma-edit-input-auto,
  .ma-app[dir="ltr"] .ma-search-input,
  .ma-app[dir="ltr"] .ma-test-card,
  .ma-app[dir="ltr"] .ma-toggle-row,
  .ma-app[dir="ltr"] .ma-settings-action,
  .ma-app[dir="ltr"] .ma-sheet-list-item,
  .ma-app[dir="ltr"] .ma-latest-student-card,
  .ma-app[dir="ltr"] .ma-student-identity-button,
  .ma-app[dir="ltr"] .ma-student-action-identity small,
  .ma-app[dir="ltr"] .ma-student-action-item,
  .ma-app[dir="ltr"] .ma-student-action-delete,
  .ma-app[dir="ltr"] .ma-student-action-username,
  .ma-app[dir="ltr"] .ma-student-action-delete-copy,
  .ma-app[dir="ltr"] .ma-profile-edit-control input,
  .ma-app[dir="ltr"] .ma-active-test-manage,
  .ma-app[dir="ltr"] .ma-test-context-option,
  .ma-app[dir="ltr"] .ma-sheet--activation-confirm .ma-sheet-title,
  .ma-app[dir="ltr"] .ma-student-profile-copy,
  .ma-app[dir="ltr"] .ma-student-detail-copy,
  .ma-app[dir="ltr"] .ma-student-selected-test > span:nth-child(2),
  .ma-app[dir="ltr"] .ma-student-action-premium-copy,
  .ma-app[dir="ltr"] .ma-student-edit-summary-copy,
  .ma-app[dir="ltr"] .ma-student-edit-field-heading > span:last-child,
  .ma-app[dir="ltr"] .ma-student-edit-current strong,
  .ma-app[dir="ltr"] .ma-student-edit-control select,
  .ma-app[dir="ltr"] .ma-student-edit-hint,
  .ma-app[dir="ltr"] .ma-activation-confirm-note,
  .ma-app[dir="ltr"] .ma-result-student-identity,
  .ma-app[dir="ltr"] .ma-latest-student-subtitle,
  .ma-app[dir="ltr"] .ma-sheet--activation-confirm .ma-sheet-header-text,
  .ma-app[dir="ltr"] .ma-student-edit-input-group,
  .ma-app[dir="ltr"] .ma-load-more-copy,
  .ma-app[dir="ltr"] .ma-profile-edit-password-section { text-align: left !important; }

  .ma-app[dir="ltr"] [dir="rtl"] { direction: ltr !important; text-align: left !important; }
  .ma-app[dir="ltr"] .ma-search-input::placeholder,
  .ma-app[dir="ltr"] .ma-profile-edit-control input::placeholder,
  .ma-app[dir="ltr"] .ma-student-edit-control input::placeholder,
  .ma-app[dir="ltr"] .ma-profile-edit-control input[dir="ltr"]::placeholder { direction: ltr !important; text-align: left !important; }
  .ma-app[dir="ltr"] .ma-search-input { direction: ltr !important; }
  .ma-app[dir="ltr"] .ma-sheet--activation-confirm .ma-sheet-header-text { align-items: flex-start; }
  .ma-app[dir="ltr"] .ma-profile-edit-control input[dir="ltr"] { text-align: left !important; }
  .ma-app[dir="ltr"] .ma-topbar-user { direction: ltr; }
  .ma-app[dir="ltr"] .ma-settings-action > svg { transform: rotate(180deg); }
  .ma-app[dir="ltr"] .ma-back-btn svg,
  .ma-app[dir="ltr"] .ma-stats-return svg,
  .ma-app[dir="ltr"] .ma-latest-chevron svg,
  .ma-app[dir="ltr"] .ma-student-menu-button svg { transform: rotate(180deg); }
  .ma-app[dir="ltr"] .ma-settings-language-control .ma-segmented-control { direction: ltr; }

  .ma-app[dir="ltr"] .ma-dashboard-hero .ma-active-title,
  .ma-app[dir="ltr"] .ma-test-card,
  .ma-app[dir="ltr"] .ma-toggle-row,
  .ma-app[dir="ltr"] .ma-settings-action,
  .ma-app[dir="ltr"] .ma-latest-student-card,
  .ma-app[dir="ltr"] .ma-dashboard-record-card,
  .ma-app[dir="ltr"] .ma-student-action-premium,
  .ma-app[dir="ltr"] .ma-student-edit-premium,
  .ma-app[dir="ltr"] .ma-student-edit-hint,
  .ma-app[dir="ltr"] .ma-student-action-delete-copy,
  .ma-app[dir="ltr"] .ma-student-action-identity,
  .ma-app[dir="ltr"] .ma-sheet-list-item,
  .ma-app[dir="ltr"] .ma-profile-edit-control input,
  .ma-app[dir="ltr"] .ma-student-edit-control input,
  .ma-app[dir="ltr"] .ma-student-edit-control select { text-align: left !important; }

  .ma-app[dir="ltr"] .ma-dashboard-record-value-row,
  .ma-app[dir="ltr"] .ma-student-action-premium,
  .ma-app[dir="ltr"] .ma-student-edit-premium,
  .ma-app[dir="ltr"] .ma-student-action-delete-copy,
  .ma-app[dir="ltr"] .ma-student-edit-control,
  .ma-app[dir="ltr"] .ma-profile-edit-control,
  .ma-app[dir="ltr"] .ma-student-action-identity { direction: ltr !important; }

  .ma-app[dir="ltr"] .ma-search-icon { right: auto !important; left: 15px !important; }
  .ma-app[dir="ltr"] .ma-search-clear { left: auto !important; right: 10px !important; }
  .ma-app[dir="ltr"] .ma-search-input { padding-left: 45px; padding-right: 42px; }
  .ma-app[dir="ltr"] .ma-edit-input-icon { right: auto !important; left: 14px !important; }
  .ma-app[dir="ltr"] .ma-edit-input-wrap .ma-edit-input { padding-left: 42px; padding-right: 12px; }
  .ma-app[dir="ltr"] .ma-edit-select-chevron { left: auto !important; right: 14px !important; }
  .ma-app[dir="ltr"] .ma-profile-edit-control input::placeholder,
  .ma-app[dir="ltr"] .ma-student-edit-control input::placeholder,
  .ma-app[dir="ltr"] .ma-search-input::placeholder { direction: ltr !important; text-align: left !important; }



  /* LTR banner layout fix:
     Keep the original artwork-on-the-left / copy-on-the-right composition.
     Only the copy direction changes; the illustration and banner geometry stay fixed. */
  .ma-app[dir="ltr"] .ma-dashboard-hero .ma-active-body {
    width: 61%;
    margin-left: auto;
    margin-right: 0;
    align-items: flex-start;
    direction: ltr;
    text-align: left;
  }
  .ma-app[dir="ltr"] .ma-dashboard-hero .ma-active-label,
  .ma-app[dir="ltr"] .ma-dashboard-hero .ma-active-title,
  .ma-app[dir="ltr"] .ma-dashboard-hero .ma-active-description,
  .ma-app[dir="ltr"] .ma-dashboard-hero .ma-active-meta,
  .ma-app[dir="ltr"] .ma-dashboard-hero .ma-dashboard-active-test {
    direction: ltr;
    text-align: left !important;
  }
  .ma-app[dir="ltr"] .ma-dashboard-hero .ma-active-title,
  .ma-app[dir="ltr"] .ma-dashboard-hero .ma-active-description,
  .ma-app[dir="ltr"] .ma-dashboard-hero .ma-active-meta,
  .ma-app[dir="ltr"] .ma-dashboard-hero .ma-dashboard-active-test {
    max-width: 100%;
  }
  .ma-app[dir="ltr"] .ma-dashboard-hero .ma-active-meta,
  .ma-app[dir="ltr"] .ma-dashboard-hero .ma-dashboard-active-test {
    justify-content: flex-start;
  }
  .ma-app[dir="ltr"] .ma-dashboard-hero .ma-hero-cta svg,
  .ma-app[dir="ltr"] .ma-active-banner:not(.ma-dashboard-hero) .ma-hero-cta svg {
    transform: rotate(180deg);
  }

  /* Active-test banners use the same fixed composition as the dashboard hero. */
  .ma-app[dir="ltr"] .ma-active-banner:not(.ma-dashboard-hero) .ma-active-body {
    width: 61%;
    flex: 0 0 61%;
    margin-left: auto;
    margin-right: 0;
    align-items: flex-start;
    direction: ltr;
    text-align: left;
  }
  .ma-app[dir="ltr"] .ma-active-banner:not(.ma-dashboard-hero) .ma-active-label,
  .ma-app[dir="ltr"] .ma-active-banner:not(.ma-dashboard-hero) .ma-active-title,
  .ma-app[dir="ltr"] .ma-active-banner:not(.ma-dashboard-hero) .ma-active-description,
  .ma-app[dir="ltr"] .ma-active-banner:not(.ma-dashboard-hero) .ma-active-meta {
    direction: ltr;
    text-align: left !important;
  }
  .ma-app[dir="ltr"] .ma-active-banner:not(.ma-dashboard-hero) .ma-active-title,
  .ma-app[dir="ltr"] .ma-active-banner:not(.ma-dashboard-hero) .ma-active-description,
  .ma-app[dir="ltr"] .ma-active-banner:not(.ma-dashboard-hero) .ma-active-meta {
    max-width: 100%;
  }
  .ma-app[dir="ltr"] .ma-active-banner:not(.ma-dashboard-hero) .ma-active-meta {
    justify-content: flex-start;
  }

  @media (max-width: 380px) {
    .ma-app[dir="ltr"] .ma-dashboard-hero .ma-active-body,
    .ma-app[dir="ltr"] .ma-active-banner:not(.ma-dashboard-hero) .ma-active-body {
      width: 56%;
    }
    .ma-app[dir="ltr"] .ma-active-banner:not(.ma-dashboard-hero) .ma-active-body {
      flex-basis: 56%;
    }
  }


  /* Keep student rows visually consistent with the latest-student identity card. */
  .ma-app .ma-student-list-card {
    padding: 14px 15px 11px !important;
    border-radius: 20px !important;
    box-shadow: 0 5px 16px rgba(23,59,99,.045) !important;
  }

  /* English copy can wrap more than Arabic. Lock banner dimensions to the
     original Arabic component sizes and fit the copy inside that same frame. */
  .ma-app[dir="ltr"] .ma-dashboard-hero {
    box-sizing: border-box;
    height: 208px;
    min-height: 208px;
    max-height: 208px;
  }
  .ma-app[dir="ltr"] .ma-dashboard-hero .ma-active-body {
    height: 100%;
    min-height: 0;
    overflow: hidden;
    justify-content: flex-start;
    gap: 0;
  }
  .ma-app[dir="ltr"] .ma-dashboard-hero .ma-active-label {
    margin-bottom: 7px;
    padding: 3px 0;
    font-size: 8px;
    line-height: 1.3;
  }
  .ma-app[dir="ltr"] .ma-dashboard-hero .ma-active-title {
    max-width: 100%;
    margin: 0 0 4px;
    font-size: clamp(17px, 4.8vw, 22px);
    line-height: 1.16;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .ma-app[dir="ltr"] .ma-dashboard-hero .ma-active-description {
    min-height: 0;
    max-height: 2.7em;
    margin: 0 0 5px;
    font-size: 8.5px;
    line-height: 1.35;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow: hidden;
  }
  .ma-app[dir="ltr"] .ma-dashboard-hero .ma-active-meta {
    max-height: 2.6em;
    margin: 0 0 6px;
    font-size: 7.8px;
    line-height: 1.3;
    overflow: hidden;
  }
  .ma-app[dir="ltr"] .ma-dashboard-hero .ma-dashboard-active-test {
    max-height: 1.5em;
    margin-top: 5px;
    font-size: 7.5px;
    line-height: 1.35;
    overflow: hidden;
  }
  .ma-app[dir="ltr"] .ma-dashboard-hero .ma-hero-cta {
    min-height: 31px;
    flex: 0 0 31px;
    padding-inline: 12px;
    font-size: 9px;
  }

  .ma-app[dir="ltr"] .ma-active-banner:not(.ma-dashboard-hero) {
    box-sizing: border-box;
    height: 205px;
    min-height: 205px;
    max-height: 205px;
  }
  .ma-app[dir="ltr"] .ma-active-banner:not(.ma-dashboard-hero) .ma-active-body {
    height: 100%;
    min-height: 0;
    overflow: hidden;
    justify-content: flex-start;
    gap: 0;
  }
  .ma-app[dir="ltr"] .ma-active-banner:not(.ma-dashboard-hero) .ma-active-label {
    margin-bottom: 7px;
    padding: 4px 7px;
    font-size: 8px;
    line-height: 1.25;
  }
  .ma-app[dir="ltr"] .ma-active-banner:not(.ma-dashboard-hero) .ma-active-title {
    max-width: 100%;
    max-height: 2.36em;
    margin: 0 0 5px;
    font-size: clamp(16px, 4.4vw, 21px);
    line-height: 1.18;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow: hidden;
  }
  .ma-app[dir="ltr"] .ma-active-banner:not(.ma-dashboard-hero) .ma-active-description {
    min-height: 0;
    max-height: 2.7em;
    margin: 0 0 5px;
    font-size: 8.5px;
    line-height: 1.35;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow: hidden;
  }
  .ma-app[dir="ltr"] .ma-active-banner:not(.ma-dashboard-hero) .ma-active-meta {
    max-height: 2.6em;
    margin: 0 0 6px;
    gap: 4px;
    font-size: 7.5px;
    line-height: 1.3;
    overflow: hidden;
  }
  .ma-app[dir="ltr"] .ma-active-banner:not(.ma-dashboard-hero) .ma-hero-cta {
    min-height: 30px;
    flex: 0 0 30px;
    padding-inline: 10px;
    font-size: 8.5px;
  }

  @media (min-width: 600px) {
    .ma-app[dir="ltr"] .ma-active-banner:not(.ma-dashboard-hero) {
      height: 220px;
      min-height: 220px;
      max-height: 220px;
    }
  }

  @media (max-width: 380px) {
    .ma-app .ma-student-list-card {
      padding: 12px 11px 10px !important;
    }
    .ma-app[dir="ltr"] .ma-dashboard-hero {
      height: 194px;
      min-height: 194px;
      max-height: 194px;
      padding: 16px 14px;
    }
    .ma-app[dir="ltr"] .ma-dashboard-hero .ma-active-body {
      width: 56%;
    }
    .ma-app[dir="ltr"] .ma-dashboard-hero .ma-active-title {
      font-size: 17px;
    }
    .ma-app[dir="ltr"] .ma-dashboard-hero .ma-active-description {
      font-size: 8px;
    }
    .ma-app[dir="ltr"] .ma-active-banner:not(.ma-dashboard-hero) {
      height: 196px;
      min-height: 196px;
      max-height: 196px;
      padding: 17px 15px;
    }
    .ma-app[dir="ltr"] .ma-active-banner:not(.ma-dashboard-hero) .ma-active-body {
      width: 56%;
      flex-basis: 56%;
    }
    .ma-app[dir="ltr"] .ma-active-banner:not(.ma-dashboard-hero) .ma-active-title {
      font-size: 16px;
    }
    .ma-app[dir="ltr"] .ma-active-banner:not(.ma-dashboard-hero) .ma-active-description {
      font-size: 8px;
    }
  }

  /* Long student names scroll inside their own title area; card geometry stays unchanged. */
  .ma-app .ma-student-list-card .ma-student-name-marquee {
    display: block;
    width: 100%;
    max-width: 100%;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: clip;
    text-align: start;
  }
  .ma-app .ma-student-list-card .ma-student-name-marquee-track {
    display: inline-block;
    width: max-content;
    max-width: none;
    white-space: nowrap;
    transform: translateX(0);
  }
  .ma-app .ma-student-list-card .ma-student-name-marquee.is-overflowing .ma-student-name-marquee-track {
    animation: ma-student-name-marquee var(--ma-name-duration, 8s) ease-in-out 1s infinite;
    will-change: transform;
  }
  @keyframes ma-student-name-marquee {
    0%, 12% { transform: translateX(0); }
    44%, 56% { transform: translateX(calc(-1 * var(--ma-name-overflow, 0px))); }
    88%, 100% { transform: translateX(0); }
  }
  @media (prefers-reduced-motion: reduce) {
    .ma-app .ma-student-list-card .ma-student-name-marquee.is-overflowing .ma-student-name-marquee-track {
      animation: none;
      transform: none;
      will-change: auto;
    }
  }

  /* Keep each student status badge on the same line as the name in both RTL and LTR. */
  .ma-app .ma-student-list-card .ma-student-name-row {
    display: flex;
    align-items: center;
    gap: 7px;
    width: 100%;
    min-width: 0;
  }
  .ma-app .ma-student-list-card .ma-student-name-row > .ma-latest-student-name {
    flex: 1 1 0;
    min-width: 0;
  }
  .ma-app .ma-student-list-card .ma-student-name-row > .ma-student-name-marquee {
    width: 0;
    flex: 1 1 0;
  }
  .ma-app .ma-student-list-card .ma-student-name-row > .ma-latest-status {
    flex: 0 0 auto;
    max-width: 124px;
    margin: 0;
  }


  /* English student list cards: keep the identity block on the right,
     center its details beneath the name, and keep the status badge on the left. */
  .ma-app[dir="ltr"] .ma-student-list-card .ma-student-identity-button {
    direction: rtl !important;
    text-align: center !important;
  }
  .ma-app[dir="ltr"] .ma-student-list-card .ma-latest-student-copy {
    align-items: flex-start !important;
    text-align: right !important;
  }
  .ma-app[dir="ltr"] .ma-student-list-card .ma-student-name-row {
    direction: rtl !important;
    flex-direction: row !important;
    justify-content: flex-start !important;
    text-align: right !important;
  }
  .ma-app[dir="ltr"] .ma-student-list-card .ma-student-name-marquee {
    direction: ltr !important;
    text-align: right !important;
  }
  .ma-app[dir="ltr"] .ma-student-list-card .ma-student-name-marquee-track {
    direction: ltr !important;
    text-align: right !important;
  }
  .ma-app[dir="ltr"] .ma-student-list-card .ma-latest-student-subtitle {
    width: 100%;
    text-align: right !important;
  }


  /* ============================================================
   Tests Tab (Grade Sheets) — Redesigned
   ============================================================ */
.ma-tv {
  --tv-card: #ffffff;
  --tv-card-border: #e2e8f0;
  --tv-text: #0f172a;
  --tv-text-muted: #64748b;
  --tv-text-dim: #94a3b8;
  --tv-chip-bg: #f1f5f9;
  --tv-chip-text: #475569;
  --tv-track: #e2e8f0;
  --tv-blue: #3b82f6;
  --tv-blue-soft: #dbeafe;
  --tv-violet: #8b5cf6;
  --tv-violet-soft: #ede9fe;
  --tv-mint: #10b981;
  --tv-mint-soft: #d1fae5;
  --tv-amber: #f59e0b;
  --tv-amber-soft: #fef3c7;
  --tv-red: #ef4444;
  --tv-red-soft: #fee2e2;
  --tv-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 4px 0 28px;
  animation: ma-tv-fade 0.3s ease;
}
.ma-theme-dark .ma-tv {
  --tv-card: #1e293b;
  --tv-card-border: #334155;
  --tv-text: #f1f5f9;
  --tv-text-muted: #94a3b8;
  --tv-text-dim: #64748b;
  --tv-chip-bg: #334155;
  --tv-chip-text: #cbd5e1;
  --tv-track: #334155;
  --tv-blue-soft: rgba(59, 130, 246, 0.16);
  --tv-violet-soft: rgba(139, 92, 246, 0.16);
  --tv-mint-soft: rgba(16, 185, 129, 0.16);
  --tv-amber-soft: rgba(245, 158, 11, 0.16);
  --tv-red-soft: rgba(239, 68, 68, 0.16);
  --tv-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}
@keyframes ma-tv-fade {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: translateY(0); }
}

/* ---- Page header ---- */
.ma-tv-page-head {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 4px 4px 0;
}
.ma-tv-page-head small {
  font-size: 11px;
  font-weight: 800;
  color: var(--tv-blue);
  text-transform: uppercase;
  letter-spacing: 0.6px;
}
.ma-tv-page-head strong {
  font-size: 22px;
  font-weight: 800;
  color: var(--tv-text);
  letter-spacing: -0.3px;
  line-height: 1.2;
}
.ma-tv-page-head p {
  font-size: 13px;
  color: var(--tv-text-muted);
  margin: 0;
  line-height: 1.5;
}

/* ---- Overview ---- */
.ma-tv-overview {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}
.ma-tv-overview-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 14px 8px;
  background: var(--tv-card);
  border: 1px solid var(--tv-card-border);
  border-radius: 16px;
  box-shadow: var(--tv-shadow);
  text-align: center;
}
.ma-tv-overview-icon {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 11px;
  margin-bottom: 2px;
}
.ma-tv-overview-card.is-total .ma-tv-overview-icon { background: var(--tv-blue-soft); color: var(--tv-blue); }
.ma-tv-overview-card.is-open .ma-tv-overview-icon { background: var(--tv-mint-soft); color: var(--tv-mint); }
.ma-tv-overview-card.is-done .ma-tv-overview-icon { background: var(--tv-violet-soft); color: var(--tv-violet); }
.ma-tv-overview-card strong {
  font-size: 20px;
  font-weight: 800;
  color: var(--tv-text);
  line-height: 1;
}
.ma-tv-overview-card small {
  font-size: 11px;
  color: var(--tv-text-muted);
  font-weight: 600;
}

/* ---- States (loading / empty) ---- */
.ma-tv-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 48px 20px;
  text-align: center;
  color: var(--tv-text-muted);
}
.ma-tv-state > svg { color: var(--tv-text-dim); }
.ma-tv-state strong { font-size: 15px; color: var(--tv-text); font-weight: 700; }
.ma-tv-state span { font-size: 13px; color: var(--tv-text-muted); line-height: 1.5; }
.ma-tv-clear-filters {
  margin-top: 8px;
  padding: 8px 16px;
  border-radius: 10px;
  border: 1px solid var(--tv-card-border);
  background: var(--tv-card);
  color: var(--tv-text);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.2s;
}
.ma-tv-clear-filters:hover {
  background: var(--tv-blue);
  color: #fff;
  border-color: transparent;
}

/* ---- List ---- */
.ma-tv-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* ---- Test card ---- */
.ma-tv-test-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px;
  background: var(--tv-card);
  border: 1px solid var(--tv-card-border);
  border-radius: 18px;
  box-shadow: var(--tv-shadow);
  transition: box-shadow 0.2s, transform 0.2s, border-color 0.2s;
}
.ma-tv-test-card.is-open {
  border-color: rgba(16, 185, 129, 0.35);
}
.ma-tv-test-card:active { transform: scale(0.995); }

.ma-tv-test-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.ma-tv-test-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.2px;
}
.ma-tv-test-badge i {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  display: inline-block;
}
.ma-tv-test-badge.is-open {
  background: var(--tv-mint-soft);
  color: var(--tv-mint);
}
.ma-tv-test-badge.is-open i {
  animation: ma-tv-pulse 1.8s ease-in-out infinite;
}
.ma-tv-test-badge.is-closed {
  background: var(--tv-chip-bg);
  color: var(--tv-text-muted);
}
@keyframes ma-tv-pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.25; }
}

.ma-tv-test-delete {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 10px;
  border: 1px solid var(--tv-card-border);
  background: transparent;
  color: var(--tv-text-muted);
  cursor: pointer;
  transition: all 0.2s;
  flex-shrink: 0;
}
.ma-tv-test-delete:hover {
  background: var(--tv-red-soft);
  color: var(--tv-red);
  border-color: transparent;
}
.ma-tv-test-delete:disabled { opacity: 0.5; cursor: not-allowed; }

.ma-tv-test-title {
  font-size: 16px;
  font-weight: 800;
  color: var(--tv-text);
  line-height: 1.35;
  word-break: break-word;
}

.ma-tv-test-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.ma-tv-test-meta span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 8px;
  background: var(--tv-chip-bg);
  color: var(--tv-chip-text);
  font-size: 11px;
  font-weight: 700;
}

/* Progress inside test card */
.ma-tv-test-progress {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.ma-tv-test-progress-labels {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: var(--tv-text-muted);
  font-weight: 600;
}
.ma-tv-test-progress-labels strong {
  color: var(--tv-text);
  font-weight: 800;
}
.ma-tv-test-progress-bar {
  height: 6px;
  background: var(--tv-track);
  border-radius: 999px;
  overflow: hidden;
}
.ma-tv-test-progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--tv-mint), var(--tv-blue));
  border-radius: 999px;
  transition: width 0.5s ease;
}
.ma-tv-test-progress-extra {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  font-size: 10px;
  font-weight: 700;
}
.ma-tv-test-progress-extra .is-progress { color: var(--tv-amber); }
.ma-tv-test-progress-extra .is-pending { color: var(--tv-text-dim); }

/* View button */
.ma-tv-test-view {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  padding: 11px;
  border: none;
  border-radius: 12px;
  background: linear-gradient(135deg, var(--tv-blue), var(--tv-violet));
  color: #ffffff;
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
  transition: opacity 0.2s, transform 0.15s;
  font-family: inherit;
  margin-top: 2px;
}
.ma-tv-test-view:active { transform: scale(0.98); }
.ma-tv-test-view svg:last-child { opacity: 0.75; transition: transform 0.2s; }
[dir="ltr"] .ma-tv-test-view svg:last-child { transform: scaleX(-1); }
.ma-tv-test-view:hover svg:last-child { transform: translateX(-3px); }
[dir="ltr"] .ma-tv-test-view:hover svg:last-child { transform: scaleX(-1) translateX(-3px); }

/* ---- Results view ---- */
.ma-tv-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px;
}
.ma-tv-back {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 12px;
  border: 1px solid var(--tv-card-border);
  background: var(--tv-card);
  color: var(--tv-text);
  cursor: pointer;
  flex-shrink: 0;
  box-shadow: var(--tv-shadow);
  transition: transform 0.15s;
}
.ma-tv-back:active { transform: scale(0.94); }
[dir="ltr"] .ma-tv-back svg { transform: scaleX(-1); }
.ma-tv-header-copy {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
}
.ma-tv-header-copy small {
  font-size: 11px;
  font-weight: 800;
  color: var(--tv-blue);
}
.ma-tv-header-copy strong {
  font-size: 15px;
  font-weight: 800;
  color: var(--tv-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.ma-tv-header-delete {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 12px;
  border: 1px solid var(--tv-card-border);
  background: var(--tv-card);
  color: var(--tv-text-muted);
  cursor: pointer;
  flex-shrink: 0;
  transition: all 0.2s;
  box-shadow: var(--tv-shadow);
}
.ma-tv-header-delete:hover {
  background: var(--tv-red-soft);
  color: var(--tv-red);
  border-color: transparent;
}
.ma-tv-header-delete:disabled { opacity: 0.5; cursor: not-allowed; }

.ma-tv-stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}
.ma-tv-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 10px 4px;
  background: var(--tv-card);
  border: 1px solid var(--tv-card-border);
  border-radius: 14px;
  box-shadow: var(--tv-shadow);
  text-align: center;
}
.ma-tv-stat-icon {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 9px;
  margin-bottom: 2px;
}
.ma-tv-stat-icon.is-blue { background: var(--tv-blue-soft); color: var(--tv-blue); }
.ma-tv-stat-icon.is-violet { background: var(--tv-violet-soft); color: var(--tv-violet); }
.ma-tv-stat-icon.is-amber { background: var(--tv-amber-soft); color: var(--tv-amber); }
.ma-tv-stat-icon.is-mint { background: var(--tv-mint-soft); color: var(--tv-mint); }
.ma-tv-stat strong {
  font-size: 13px;
  font-weight: 800;
  color: var(--tv-text);
  line-height: 1.1;
  white-space: nowrap;
}
.ma-tv-stat small {
  font-size: 10px;
  color: var(--tv-text-muted);
  font-weight: 600;
}

.ma-tv-toolbar {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ma-tv-search {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  background: var(--tv-card);
  border: 1px solid var(--tv-card-border);
  border-radius: 12px;
  box-shadow: var(--tv-shadow);
}
.ma-tv-search > svg { color: var(--tv-text-dim); flex-shrink: 0; }
.ma-tv-search input {
  flex: 1;
  min-width: 0;
  border: none;
  background: transparent;
  outline: none;
  font-size: 13px;
  color: var(--tv-text);
  font-family: inherit;
}
.ma-tv-search input::placeholder { color: var(--tv-text-dim); }
.ma-tv-search button {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: none;
  background: var(--tv-chip-bg);
  color: var(--tv-text-muted);
  cursor: pointer;
  flex-shrink: 0;
}

.ma-tv-branches {
  display: flex;
  gap: 6px;
}
.ma-tv-branch-pill {
  flex: 1;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid var(--tv-card-border);
  background: var(--tv-card);
  color: var(--tv-text-muted);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.2s;
  box-shadow: var(--tv-shadow);
}
.ma-tv-branch-pill.is-active {
  background: linear-gradient(135deg, var(--tv-blue), var(--tv-violet));
  color: #ffffff;
  border-color: transparent;
  box-shadow: 0 4px 12px rgba(59, 130, 246, 0.25);
}

.ma-tv-sort {
  display: flex;
  gap: 6px;
}
.ma-tv-sort-pill {
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 7px 8px;
  border-radius: 10px;
  border: 1px solid var(--tv-card-border);
  background: var(--tv-card);
  color: var(--tv-text-muted);
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.2s;
  box-shadow: var(--tv-shadow);
  white-space: nowrap;
}
.ma-tv-sort-pill.is-active {
  background: var(--tv-chip-bg);
  color: var(--tv-text);
  border-color: var(--tv-blue);
}

.ma-tv-export {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px;
  border-radius: 12px;
  border: 1px dashed var(--tv-mint);
  background: var(--tv-mint-soft);
  color: var(--tv-mint);
  font-size: 13px;
  font-weight: 800;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.2s;
}
.ma-tv-export:active { transform: scale(0.98); }

/* ---- Result cards ---- */
.ma-tv-card {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px;
  background: var(--tv-card);
  border: 1px solid var(--tv-card-border);
  border-radius: 16px;
  box-shadow: var(--tv-shadow);
  transition: box-shadow 0.2s;
}
.ma-tv-card:hover { box-shadow: 0 6px 16px rgba(15, 23, 42, 0.08); }
.ma-theme-dark .ma-tv-card:hover { box-shadow: 0 6px 16px rgba(0, 0, 0, 0.35); }

د/* ============================================================
   Avatars (نمط ma-topbar-avatar من الرئيسية)
   ============================================================ */
.ma-tv-avatar-wrap {
  position: relative;
  flex-shrink: 0;
}
.ma-tv-avatar {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: linear-gradient(135deg, #e0e7ff, #ede9fe);
  color: #6366f1;
  font-size: 16px;
  font-weight: 800;
  letter-spacing: -0.3px;
  box-shadow: 0 2px 8px rgba(99, 102, 241, 0.14);
  user-select: none;
}
.ma-theme-dark .ma-tv-avatar {
  background: linear-gradient(135deg, rgba(99, 102, 241, 0.22), rgba(139, 92, 246, 0.22));
  color: #a5b4fc;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
}
.ma-tv-avatar.is-top-1 {
  background: linear-gradient(135deg, #fbbf24, #f59e0b);
  color: #ffffff;
  box-shadow: 0 4px 14px rgba(251, 191, 36, 0.35);
}
.ma-tv-avatar.is-top-2 {
  background: linear-gradient(135deg, #cbd5e1, #94a3b8);
  color: #ffffff;
  box-shadow: 0 4px 14px rgba(148, 163, 184, 0.35);
}
.ma-tv-avatar.is-top-3 {
  background: linear-gradient(135deg, #d97706, #b45309);
  color: #ffffff;
  box-shadow: 0 4px 14px rgba(180, 83, 9, 0.35);
}

/* Rank chip صغير فوق الأفاتار للـ top 3 */
.ma-tv-rank-chip {
  position: absolute;
  top: -3px;
  inset-inline-start: -3px;
  display: grid;
  place-items: center;
  min-width: 20px;
  height: 20px;
  padding: 0 5px;
  border-radius: 999px;
  border: 2.5px solid var(--tv-card);
  background: #f59e0b;
  color: #ffffff;
  font-size: 10px;
  font-weight: 800;
  line-height: 1;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.18);
}
.ma-tv-rank-chip.is-top-1 { background: #fbbf24; }
.ma-tv-rank-chip.is-top-2 { background: #94a3b8; }
.ma-tv-rank-chip.is-top-3 { background: #b45309; }

/* ============================================================
   Meta items بأيقونات ناعمة (نمط stat/banner icons)
   ============================================================ */
.ma-tv-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.ma-tv-meta-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 9px 3px 3px;
  border-radius: 10px;
  background: var(--tv-chip-bg);
  color: var(--tv-chip-text);
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
}
.ma-tv-meta-icon {
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border-radius: 6px;
  font-style: normal;
  flex-shrink: 0;
}
.ma-tv-meta-icon.is-violet { background: var(--tv-violet-soft); color: var(--tv-violet); }
.ma-tv-meta-icon.is-blue   { background: var(--tv-blue-soft);   color: var(--tv-blue); }
.ma-tv-meta-icon.is-amber  { background: var(--tv-amber-soft);  color: var(--tv-amber); }
.ma-tv-meta-icon.is-mint   { background: var(--tv-mint-soft);   color: var(--tv-mint); }

/* ============================================================
   Test card head + icon badge (نمط بانر الاختبار)
   ============================================================ */
.ma-tv-test-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}
.ma-tv-test-icon-wrap {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
  flex: 1;
}
.ma-tv-test-icon {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 14px;
  flex-shrink: 0;
  transition: transform 0.2s ease;
}
.ma-tv-test-icon.is-open {
  background: linear-gradient(135deg, #d1fae5, #a7f3d0);
  color: #059669;
  box-shadow: 0 3px 10px rgba(16, 185, 129, 0.18);
}
.ma-tv-test-icon.is-closed {
  background: var(--tv-chip-bg);
  color: var(--tv-text-muted);
}
.ma-theme-dark .ma-tv-test-icon.is-open {
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.22), rgba(16, 185, 129, 0.12));
  color: #6ee7b7;
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.25);
}
.ma-tv-test-title-wrap {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
  flex: 1;
}

/* ============================================================
   Test meta items بأيقونات ناعمة (يستبدل القديم)
   ============================================================ */
.ma-tv-test-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.ma-tv-test-meta-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 9px 3px 3px;
  border-radius: 10px;
  background: var(--tv-chip-bg);
  color: var(--tv-chip-text);
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
}
.ma-tv-test-meta-icon {
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border-radius: 6px;
  font-style: normal;
  flex-shrink: 0;
}
.ma-tv-test-meta-icon.is-blue  { background: var(--tv-blue-soft);  color: var(--tv-blue); }
.ma-tv-test-meta-icon.is-amber { background: var(--tv-amber-soft); color: var(--tv-amber); }
.ma-tv-test-meta-icon.is-mint  { background: var(--tv-mint-soft);  color: var(--tv-mint); }
/* ============================================================
   TestsTab — minor additions only (reuse existing classes)
   ============================================================ */
.ma-tests-tab {
  display: flex;
  flex-direction: column;
  gap: 13px;
}
.ma-tests-tab .ma-active-test-card {
  position: relative;
  cursor: pointer;
}
.ma-tests-tab .ma-active-test-card:active {
  transform: scale(0.995);
}
.ma-tests-tab .ma-result-student-card {
  position: relative;
}
.ma-tests-tab .ma-result-student-card .ma-latest-avatar {
  width: 43px;
  height: 43px;
  flex: 0 0 43px;
}
.ma-tests-tab .ma-active-test-live.is-closed {
  color: #89959B;
  background: #F1F4F6;
  border-color: #E4EAED;
}
@media (max-width: 380px) {
  .ma-tests-tab .ma-stats-hero {
    grid-template-columns: repeat(2, 1fr) !important;
  }
  .ma-tests-tab .ma-stats-hero-item {
    min-height: 64px;
    padding: 9px;
    gap: 8px;
  }
  .ma-tests-tab .ma-stats-hero-icon {
    width: 34px;
    height: 34px;
  }
}

  /* ============================================================
     GRADE SHEETS — shared Elite illustration + student identity system
     Scoped to TestsTab so the rest of the dashboard keeps its existing design.
  ============================================================ */
  .ma-tests-tab .ma-grade-card-art {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .ma-tests-tab .ma-grade-page-intro {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    padding: 5px 2px 2px;
  }
  .ma-tests-tab .ma-grade-intro-art {
    width: 66px;
    height: 62px;
    flex: 0 0 66px;
    display: grid;
    place-items: center;
    overflow: visible;
  }
  .ma-tests-tab .ma-grade-page-intro > div:last-child { min-width: 0; }

  .ma-tests-tab .ma-grade-overview-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 9px;
  }
  .ma-tests-tab .ma-grade-stat-item {
    min-width: 0;
    min-height: 82px;
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 5px;
    padding: 10px 9px;
    overflow: hidden;
    border: 1px solid #E0EAF0;
    border-radius: 19px;
    background: linear-gradient(145deg, #FFFFFF 0%, #F8FBFD 100%);
    box-shadow: 0 5px 16px rgba(35, 78, 101, .045);
  }
  .ma-tests-tab .ma-grade-stat-art {
    width: 52px;
    height: 50px;
    flex: 0 0 52px;
    display: grid;
    place-items: center;
    margin-inline-start: -4px;
    overflow: visible;
  }
  .ma-tests-tab .ma-grade-stat-copy {
    min-width: 0;
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .ma-tests-tab .ma-grade-stat-item .ma-stats-hero-value {
    font-size: clamp(17px, 4.8vw, 21px);
    line-height: 1.05;
    font-weight: 900;
    font-variant-numeric: tabular-nums;
  }
  .ma-tests-tab .ma-grade-stat-item .ma-stats-hero-label {
    margin: 0;
    font-size: 8.5px;
    line-height: 1.35;
    white-space: normal;
  }
  .ma-tests-tab .ma-grade-result-stats {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 8px;
  }
  .ma-tests-tab .ma-grade-result-stats .ma-grade-stat-item {
    min-height: 88px;
    padding: 9px 7px;
    gap: 2px;
  }
  .ma-tests-tab .ma-grade-result-stats .ma-grade-stat-art {
    width: 48px;
    height: 46px;
    flex-basis: 48px;
  }
  .ma-tests-tab .ma-grade-result-stats .ma-stats-hero-label { font-size: 8px; }

  .ma-tests-tab .ma-grade-sheet-list { gap: 13px; }
  .ma-tests-tab .ma-grade-sheet-card {
    position: relative;
    padding: 15px 14px 0;
    border: 1px solid #DCE8EE;
    border-radius: 24px;
    background: linear-gradient(155deg, #FFFFFF 0%, #FBFDFE 75%, #F5FAFC 100%);
    box-shadow: 0 8px 23px rgba(32, 75, 99, .06), inset 0 1px 0 rgba(255,255,255,.95);
    cursor: pointer;
    transition: transform .18s ease, border-color .18s ease, box-shadow .18s ease;
  }
  .ma-tests-tab .ma-grade-sheet-card:active {
    transform: scale(.993);
    border-color: #C6DCE7;
    box-shadow: 0 3px 10px rgba(32, 75, 99, .05);
  }
  .ma-tests-tab .ma-grade-sheet-card:focus-visible {
    outline: 3px solid rgba(74, 143, 179, .3);
    outline-offset: 3px;
  }
  .ma-tests-tab .ma-grade-sheet-card .ma-active-test-card-top {
    align-items: center;
    padding-inline-end: 34px;
  }
  .ma-tests-tab .ma-grade-sheet-card .ma-active-test-title-wrap {
    flex: 1 1 auto;
    gap: 10px;
    min-width: 0;
  }
  .ma-tests-tab .ma-grade-sheet-card .ma-grade-sheet-art,
  .ma-tests-tab .ma-grade-result-header .ma-grade-sheet-art {
    width: 64px;
    height: 60px;
    flex: 0 0 64px;
    display: grid;
    place-items: center;
    overflow: visible;
  }
  .ma-tests-tab .ma-grade-sheet-card .ma-active-test-title-copy {
    min-width: 0;
    gap: 5px;
  }
  .ma-tests-tab .ma-grade-sheet-card .ma-active-test-title-copy strong {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    overflow-wrap: anywhere;
    font-size: 12px;
    line-height: 1.55;
  }
  .ma-tests-tab .ma-grade-sheet-card .ma-active-test-live {
    margin-inline-start: auto;
  }
  .ma-tests-tab .ma-grade-sheet-card .ma-active-test-overview {
    margin: 12px 2px 9px;
    font-size: 9px;
  }
  .ma-tests-tab .ma-grade-sheet-card .ma-active-test-progress { height: 7px; }
  .ma-tests-tab .ma-grade-sheet-card .ma-active-test-stats {
    margin-top: 12px;
    padding-bottom: 12px;
  }
  .ma-tests-tab .ma-grade-sheet-card .ma-active-test-manage {
    width: calc(100% + 28px);
    min-height: 48px;
    margin-inline: -14px;
    padding-inline: 17px;
    border-radius: 0 0 23px 23px;
    font-size: 10px;
  }

  .ma-tests-tab .ma-grade-result-header {
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 12px 13px;
    border: 1px solid #DDE9EF;
    border-radius: 22px;
    background: linear-gradient(145deg, #FFFFFF 0%, #F5FAFC 100%);
    box-shadow: 0 6px 18px rgba(32, 75, 99, .045);
  }
  .ma-tests-tab .ma-grade-result-header-main {
    min-width: 0;
    flex: 1 1 auto;
    display: flex;
    align-items: center;
    gap: 9px;
  }
  .ma-tests-tab .ma-grade-back-btn,
  .ma-tests-tab .ma-grade-delete-btn {
    width: 37px;
    height: 37px;
    flex: 0 0 37px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    cursor: pointer;
    transition: transform .16s ease, background .16s ease;
  }
  .ma-tests-tab .ma-grade-back-btn {
    border: 1px solid #DDE9EF;
    color: #397B9D;
    background: #F2F8FB;
  }
  .ma-tests-tab .ma-grade-back-btn:active,
  .ma-tests-tab .ma-grade-delete-btn:active { transform: scale(.93); }
  .ma-tests-tab .ma-grade-delete-btn {
    border: 1px solid #F0D9D6;
    color: #B65A53;
    background: #FFF6F4;
  }
  .ma-tests-tab .ma-grade-delete-btn:disabled { opacity: .55; cursor: wait; }
  .ma-tests-tab .ma-grade-result-header .ma-active-test-title-copy {
    min-width: 0;
    flex: 1 1 auto;
    gap: 4px;
  }
  .ma-tests-tab .ma-grade-result-header .ma-active-test-title-copy strong {
    display: block;
    overflow: hidden;
    color: #24485F;
    font-size: 12px;
    line-height: 1.45;
    font-weight: 900;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .ma-tests-tab .ma-grade-result-header .ma-active-test-title-copy > span,
  .ma-tests-tab .ma-grade-result-header .ma-active-test-title-copy small {
    display: flex;
    align-items: center;
    gap: 5px;
    color: #8299A6;
    font-size: 8.5px;
    line-height: 1.35;
    font-weight: 800;
  }
  .ma-tests-tab .ma-grade-result-header .ma-active-test-title-copy small i {
    width: 3px;
    height: 3px;
    border-radius: 50%;
    background: #AFC2CC;
  }

  .ma-tests-tab .ma-grade-search-wrapper { position: relative; }
  .ma-tests-tab .ma-grade-search-wrapper .ma-search-icon {
    position: absolute;
    top: 50%;
    right: 15px;
    z-index: 1;
    transform: translateY(-50%);
    color: #8298A6;
    pointer-events: none;
  }
  .ma-tests-tab .ma-grade-search-wrapper .ma-search-input {
    padding-inline: 45px 42px;
    text-align: right;
  }
  .ma-tests-tab .ma-grade-branch-filter {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 7px;
    padding: 4px;
    border: 1px solid #E2EBF0;
    border-radius: 16px;
    background: #F1F6F9;
  }
  .ma-tests-tab .ma-grade-branch-filter .ma-sf-btn {
    min-height: 39px;
    justify-content: center;
    border: 1px solid transparent;
    border-radius: 12px;
    color: #718A99;
    background: transparent;
    font-size: 9.5px;
    font-weight: 900;
  }
  .ma-tests-tab .ma-grade-branch-filter .ma-sf-btn.active {
    border-color: #D6E6EE;
    color: #2F6F90;
    background: #FFFFFF;
    box-shadow: 0 2px 8px rgba(36, 83, 108, .07);
  }
  .ma-tests-tab .ma-grade-export-btn {
    width: 100%;
    min-height: 47px;
    justify-content: center;
    gap: 9px;
    border: 1px solid #CFE5D9;
    border-radius: 16px;
    color: #347B5D;
    background: linear-gradient(135deg, #F1FAF4, #E7F5EC);
    box-shadow: 0 4px 12px rgba(49, 128, 91, .055);
    font-size: 10px;
    font-weight: 900;
  }
  .ma-tests-tab .ma-grade-export-btn svg { color: #478E6D; }
  .ma-tests-tab .ma-grade-export-btn:active { transform: scale(.99); }

  .ma-tests-tab .ma-grade-results-list-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin: 1px 2px -2px;
  }
  .ma-tests-tab .ma-grade-results-list-heading > div {
    min-width: 0;
    display: flex;
    align-items: baseline;
    gap: 8px;
  }
  .ma-tests-tab .ma-grade-results-list-heading strong {
    color: #294B60;
    font-size: 12px;
    font-weight: 900;
  }
  .ma-tests-tab .ma-grade-results-list-heading span {
    color: #8A9DA8;
    font-size: 8.5px;
    font-weight: 800;
  }
  .ma-tests-tab .ma-grade-results-list { display: flex; flex-direction: column; gap: 10px; }
  .ma-tests-tab .ma-grade-result-student-card {
    cursor: default;
    animation: ma-card-in .24s ease both;
  }
  .ma-tests-tab .ma-grade-result-student-card:active {
    transform: none;
    box-shadow: 0 5px 16px rgba(23,59,99,.045) !important;
  }
  .ma-tests-tab .ma-grade-result-student-card .ma-student-identity-button {
    cursor: default;
  }
  .ma-tests-tab .ma-grade-result-badge.is-result-pass {
    border: 1px solid #D3EADD;
    color: #377B5C;
    background: #EDF8F1;
  }
  .ma-tests-tab .ma-grade-result-badge.is-result-fail {
    border: 1px solid #F0DAD7;
    color: #B65E56;
    background: #FFF3F1;
  }
  .ma-tests-tab .ma-grade-result-registration {
    justify-content: flex-start;
    gap: 13px;
    flex-wrap: wrap;
  }
  .ma-tests-tab .ma-grade-result-score-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-top: 9px;
    padding-top: 8px;
    border-top: 1px solid #EEF3F6;
  }
  .ma-tests-tab .ma-grade-result-score {
    min-width: 0;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: #718997;
    font-size: 9px;
    font-weight: 800;
  }
  .ma-tests-tab .ma-grade-result-score svg { flex: 0 0 auto; color: #6B9AB2; }
  .ma-tests-tab .ma-grade-result-score strong {
    color: #2D5871;
    font-size: 13px;
    font-weight: 900;
    font-variant-numeric: tabular-nums;
  }
  .ma-tests-tab .ma-grade-result-percent {
    min-width: 48px;
    min-height: 27px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding-inline: 8px;
    border: 1px solid #D9E9F0;
    border-radius: 99px;
    color: #427B99;
    background: #F0F7FA;
    font-size: 9px;
    font-weight: 900;
    font-variant-numeric: tabular-nums;
  }
  .ma-tests-tab .ma-grade-result-progress { height: 4px; margin-top: 7px; }
  .ma-tests-tab .ma-grade-result-progress > span { transition: width .3s ease; }

  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-stat-item,
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-sheet-card,
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-result-header {
    border-color: var(--elite-border-soft) !important;
    background: linear-gradient(145deg, var(--elite-surface), var(--elite-surface-raised)) !important;
    box-shadow: var(--elite-shadow) !important;
  }
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-stat-item .ma-stats-hero-value,
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-results-list-heading strong,
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-result-header .ma-active-test-title-copy strong {
    color: var(--elite-text-strong) !important;
  }
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-stat-item .ma-stats-hero-label,
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-results-list-heading span,
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-result-header .ma-active-test-title-copy > span,
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-result-header .ma-active-test-title-copy small {
    color: var(--elite-text-secondary) !important;
  }
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-result-score-row { border-color: var(--elite-border-soft); }
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-result-score,
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-result-registration .ma-latest-date,
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-result-registration .ma-latest-time {
    color: var(--elite-text-secondary) !important;
  }
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-result-score strong { color: var(--elite-text-strong) !important; }
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-result-percent {
    border-color: var(--elite-border) !important;
    color: #C4DDF0 !important;
    background: var(--elite-surface-soft) !important;
  }
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-back-btn {
    border-color: var(--elite-border) !important;
    color: #C4DDF0 !important;
    background: var(--elite-surface-soft) !important;
  }
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-delete-btn {
    border-color: rgba(220, 133, 126, .25) !important;
    color: #E5A39D !important;
    background: rgba(158, 75, 70, .18) !important;
  }
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-branch-filter {
    border-color: var(--elite-border-soft) !important;
    background: var(--elite-surface-inset) !important;
  }
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-branch-filter .ma-sf-btn { color: var(--elite-text-secondary) !important; }
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-branch-filter .ma-sf-btn.active {
    border-color: var(--elite-border) !important;
    color: #D5E5F3 !important;
    background: var(--elite-surface-raised) !important;
  }
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-export-btn {
    border-color: rgba(122, 190, 153, .25) !important;
    color: #A9D8BD !important;
    background: rgba(54, 123, 88, .18) !important;
  }
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-export-btn svg { color: #A9D8BD !important; }
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-result-badge.is-result-pass {
    border-color: rgba(117, 190, 145, .22) !important;
    color: #A7D8BB !important;
    background: rgba(54, 123, 88, .18) !important;
  }
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-result-badge.is-result-fail {
    border-color: rgba(222, 136, 128, .22) !important;
    color: #E3A6A0 !important;
    background: rgba(158, 75, 70, .18) !important;
  }

  @media (max-width: 430px) {
    .ma-tests-tab .ma-grade-overview-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .ma-tests-tab .ma-grade-result-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @media (max-width: 380px) {
    .ma-tests-tab .ma-grade-page-intro { gap: 8px; }
    .ma-tests-tab .ma-grade-intro-art { width: 57px; height: 54px; flex-basis: 57px; }
    .ma-tests-tab .ma-grade-stat-item { min-height: 74px; padding: 8px 7px; }
    .ma-tests-tab .ma-grade-stat-art { width: 46px; height: 44px; flex-basis: 46px; }
    .ma-tests-tab .ma-grade-result-header { padding: 10px; gap: 7px; }
    .ma-tests-tab .ma-grade-result-header-main { gap: 7px; }
    .ma-tests-tab .ma-grade-back-btn,
    .ma-tests-tab .ma-grade-delete-btn { width: 34px; height: 34px; flex-basis: 34px; }
    .ma-tests-tab .ma-grade-result-header .ma-grade-sheet-art { width: 54px; height: 51px; flex-basis: 54px; }
    .ma-tests-tab .ma-grade-sheet-card { padding-inline: 11px; }
    .ma-tests-tab .ma-grade-sheet-card .ma-active-test-title-wrap { gap: 6px; }
    .ma-tests-tab .ma-grade-sheet-card .ma-grade-sheet-art { width: 55px; height: 52px; flex-basis: 55px; }
    .ma-tests-tab .ma-grade-sheet-card .ma-active-test-live { padding: 5px 6px; font-size: 7.5px; }
    .ma-tests-tab .ma-grade-sheet-card .ma-active-test-title-copy strong { font-size: 10.5px; }
    .ma-tests-tab .ma-grade-sheet-card .ma-active-test-title-copy > span { font-size: 8px; }
    .ma-tests-tab .ma-grade-result-student-card .ma-latest-avatar { width: 39px; height: 39px; flex-basis: 39px; }
    .ma-tests-tab .ma-grade-result-student-card .ma-grade-result-badge { max-width: 105px; }
    .ma-tests-tab .ma-grade-result-registration { gap: 9px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .ma-tests-tab .ma-grade-sheet-card,
    .ma-tests-tab .ma-grade-result-student-card { animation: none !important; transition: none !important; }
    .ma-tests-tab .ma-grade-result-progress > span { transition: none !important; }
  }


  .ma-tests-tab .ma-grade-result-badge.is-result-neutral {
    border: 1px solid #DDE8EE;
    color: #628094;
    background: #F1F6F8;
  }
  .ma-tests-tab .ma-grade-result-progress > span.neutral {
    background: linear-gradient(90deg, #C7DCE6, #83AFC4);
  }
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-result-badge.is-result-neutral {
    border-color: var(--elite-border) !important;
    color: var(--elite-text-secondary) !important;
    background: var(--elite-surface-soft) !important;
  }
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-result-progress > span.neutral {
    background: #7C9FB2 !important;
  }

  /* ============================================================
     GRADE RESULTS — give the illustrations and student details room to breathe
     These refinements stay scoped to the grade-results screen only.
  ============================================================ */
  .ma-tests-tab .ma-grade-result-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 12px !important;
    align-items: stretch;
  }
  .ma-tests-tab .ma-grade-result-stats .ma-grade-stat-item {
    min-width: 0;
    min-height: 116px;
    gap: 11px;
    padding: 13px 14px;
    border-radius: 22px;
    justify-content: flex-start;
    overflow: visible;
  }
  .ma-tests-tab .ma-grade-result-stats .ma-grade-stat-art {
    width: 66px;
    height: 64px;
    flex: 0 0 66px;
    margin-inline-start: 0;
  }
  .ma-tests-tab .ma-grade-result-stats .ma-grade-stat-copy {
    min-width: 0;
    gap: 7px;
  }
  .ma-tests-tab .ma-grade-result-stats .ma-stats-hero-value {
    font-size: clamp(21px, 5.2vw, 25px) !important;
    line-height: 1.05;
    letter-spacing: -.02em;
  }
  .ma-tests-tab .ma-grade-result-stats .ma-stats-hero-label {
    font-size: 10px !important;
    line-height: 1.4;
    font-weight: 800;
    white-space: normal;
  }

  .ma-tests-tab .ma-grade-result-student-card {
    padding: 17px 17px 16px;
    border-radius: 23px;
  }
  .ma-tests-tab .ma-grade-result-student-card .ma-latest-student-top {
    min-height: 54px;
    gap: 13px;
  }
  .ma-tests-tab .ma-grade-result-student-card .ma-student-identity-button {
    width: 100%;
    min-height: 54px;
    gap: 13px;
  }
  .ma-tests-tab .ma-grade-result-student-card .ma-latest-avatar {
    width: 50px;
    height: 50px;
    flex: 0 0 50px;
    font-size: 17px;
  }
  .ma-tests-tab .ma-grade-result-student-card .ma-latest-student-copy {
    gap: 5px;
  }
  .ma-tests-tab .ma-grade-result-student-card .ma-latest-student-name {
    font-size: 13px;
    line-height: 1.55;
  }
  .ma-tests-tab .ma-grade-result-student-card .ma-latest-student-subtitle {
    font-size: 10px;
    line-height: 1.6;
  }
  .ma-tests-tab .ma-grade-result-student-card .ma-latest-divider {
    margin: 14px 0 12px;
  }

  .ma-tests-tab .ma-grade-result-meta {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 9px;
    direction: inherit;
  }
  .ma-tests-tab .ma-grade-result-meta-item {
    min-width: 0;
    min-height: 58px;
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 9px 10px;
    border: 1px solid #E7EFF3;
    border-radius: 15px;
    background: #F7FAFC;
  }
  .ma-tests-tab .ma-grade-result-meta-icon {
    width: 33px;
    height: 33px;
    flex: 0 0 33px;
    display: grid;
    place-items: center;
    border: 1px solid #E1EDF3;
    border-radius: 11px;
    color: #5288A5;
    background: #FFFFFF;
  }
  .ma-tests-tab .ma-grade-result-meta-copy {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .ma-tests-tab .ma-grade-result-meta-copy small {
    color: #8297A3;
    font-size: 8px;
    line-height: 1.25;
    font-weight: 800;
  }
  .ma-tests-tab .ma-grade-result-meta-copy strong {
    overflow: hidden;
    color: #31566C;
    font-size: 10px;
    line-height: 1.35;
    font-weight: 900;
    font-variant-numeric: tabular-nums;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .ma-tests-tab .ma-grade-result-score-row {
    margin-top: 13px;
    padding-top: 12px;
    gap: 12px;
  }
  .ma-tests-tab .ma-grade-result-score {
    gap: 8px;
    font-size: 10px;
  }
  .ma-tests-tab .ma-grade-result-score strong {
    font-size: 16px;
  }
  .ma-tests-tab .ma-grade-result-percent {
    min-width: 57px;
    min-height: 34px;
    padding-inline: 11px;
    font-size: 11px;
  }
  .ma-tests-tab .ma-grade-result-progress {
    height: 6px;
    margin-top: 10px;
  }

  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-result-meta-item {
    border-color: var(--elite-border-soft) !important;
    background: var(--elite-surface-inset) !important;
  }
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-result-meta-icon {
    border-color: var(--elite-border) !important;
    color: #B7D8E9 !important;
    background: var(--elite-surface-soft) !important;
  }
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-result-meta-copy small {
    color: var(--elite-text-muted) !important;
  }
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-result-meta-copy strong {
    color: var(--elite-text-strong) !important;
  }
  .ma-app.ma-theme-dark .ma-tests-tab .ma-grade-result-score-row {
    border-color: var(--elite-border-soft) !important;
  }

  @media (max-width: 380px) {
    .ma-tests-tab .ma-grade-result-stats { gap: 9px !important; }
    .ma-tests-tab .ma-grade-result-stats .ma-grade-stat-item {
      min-height: 105px;
      gap: 8px;
      padding: 11px 10px;
      border-radius: 19px;
    }
    .ma-tests-tab .ma-grade-result-stats .ma-grade-stat-art {
      width: 56px;
      height: 55px;
      flex-basis: 56px;
    }
    .ma-tests-tab .ma-grade-result-stats .ma-stats-hero-value { font-size: 21px !important; }
    .ma-tests-tab .ma-grade-result-stats .ma-stats-hero-label { font-size: 9px !important; }
    .ma-tests-tab .ma-grade-result-student-card { padding: 14px 13px 14px; }
    .ma-tests-tab .ma-grade-result-meta { gap: 7px; }
    .ma-tests-tab .ma-grade-result-meta-item { min-height: 54px; gap: 7px; padding: 8px; }
    .ma-tests-tab .ma-grade-result-meta-icon { width: 29px; height: 29px; flex-basis: 29px; }
    .ma-tests-tab .ma-grade-result-meta-copy small { font-size: 7.5px; }
    .ma-tests-tab .ma-grade-result-meta-copy strong { font-size: 9px; }
  }




  /* ============================================================
     ELITE DARK THEME — FINAL PARITY LAYER
     Mirrors the light theme's structure and component hierarchy.
     This layer changes visual tokens only; component geometry stays identical.
  ============================================================ */
  .ma-app.ma-theme-dark {
    --ma-primary: var(--elite-primary);
    --ma-primary-dark: var(--elite-primary);
    --ma-primary-light: var(--elite-primary-soft);
    --ma-primary-subtle: var(--elite-surface-soft);
    --ma-success: var(--elite-success);
    --ma-success-dark: var(--elite-success);
    --ma-success-light: var(--elite-success-soft);
    --ma-danger: var(--elite-danger);
    --ma-danger-dark: var(--elite-danger);
    --ma-danger-light: var(--elite-danger-soft);
    --ma-warning: var(--elite-warning);
    --ma-warning-light: var(--elite-warning-soft);
    --ma-purple: #C1B4E8;
    --ma-purple-light: #3A3450;
    --ma-bg: var(--elite-bg);
    --ma-surface: var(--elite-surface);
    --ma-text: var(--elite-text);
    --ma-text-secondary: var(--elite-text-secondary);
    --ma-text-muted: var(--elite-text-muted);
    --ma-border: var(--elite-border);
    --ma-border-light: var(--elite-border-soft);
    --md-background: var(--elite-bg);
    --md-on-background: var(--elite-text);
    --md-surface: var(--elite-surface);
    --md-on-surface: var(--elite-text);
    --md-surface-variant: var(--elite-surface-soft);
    --md-on-surface-variant: var(--elite-text-secondary);
    --md-outline: var(--elite-border);
    --md-primary: var(--elite-primary);
    --md-on-primary: var(--elite-on-primary);
    --md-primary-container: var(--elite-primary-soft);
    --md-on-primary-container: var(--elite-on-primary-soft);
    background: var(--elite-bg) !important;
    color: var(--elite-text) !important;
  }

  .ma-app.ma-theme-dark,
  .ma-app.ma-theme-dark .ma-main,
  .ma-app.ma-theme-dark .ma-tab {
    color: var(--elite-text) !important;
    background-color: var(--elite-bg) !important;
  }
  .ma-app.ma-theme-dark .ma-main { background: transparent !important; }

  /* Primary surfaces — same cards, same radius and same layout as light mode. */
  .ma-app.ma-theme-dark .ma-student-card,
  .ma-app.ma-theme-dark .ma-student-list-card,
  .ma-app.ma-theme-dark .ma-latest-student-card,
  .ma-app.ma-theme-dark .ma-test-card,
  .ma-app.ma-theme-dark .ma-result-card,
  .ma-app.ma-theme-dark .ma-result-student-card,
  .ma-app.ma-theme-dark .ma-stats-card,
  .ma-app.ma-theme-dark .ma-profile-card,
  .ma-app.ma-theme-dark .ma-settings-group,
  .ma-app.ma-theme-dark .ma-active-test-card,
  .ma-app.ma-theme-dark .ma-dashboard-empty,
  .ma-app.ma-theme-dark .ma-empty,
  .ma-app.ma-theme-dark .ma-student-profile-hero,
  .ma-app.ma-theme-dark .ma-student-selected-test,
  .ma-app.ma-theme-dark .ma-student-edit-summary,
  .ma-app.ma-theme-dark .ma-student-edit-field-card,
  .ma-app.ma-theme-dark .ma-student-action-profile,
  .ma-app.ma-theme-dark .ma-activation-confirm-test,
  .ma-app.ma-theme-dark .ma-activation-confirm-total,
  .ma-app.ma-theme-dark .ma-edit-current-card,
  .ma-app.ma-theme-dark .ma-test-context-picker,
  .ma-app.ma-theme-dark .ma-active-tests-empty,
  .ma-app.ma-theme-dark .ma-stats-big-item,
  .ma-app.ma-theme-dark .ma-settings-about {
    color: var(--elite-text) !important;
    background-color: var(--elite-surface) !important;
    border-color: var(--elite-border-soft) !important;
    box-shadow: var(--elite-shadow) !important;
  }
  .ma-app.ma-theme-dark .ma-stats-hero-item,
  .ma-app.ma-theme-dark .ma-stats-big-item,
  .ma-app.ma-theme-dark .ma-student-edit-field-card,
  .ma-app.ma-theme-dark .ma-activation-confirm-breakdown > div {
    background-color: var(--elite-surface-raised) !important;
  }

  /* Nested cards, filters and inset controls. */
  .ma-app.ma-theme-dark .ma-student-action-item,
  .ma-app.ma-theme-dark .ma-student-edit-section,
  .ma-app.ma-theme-dark .ma-sheet-list-item,
  .ma-app.ma-theme-dark .ma-filter-switch-list,
  .ma-app.ma-theme-dark .ma-profile-edit-section,
  .ma-app.ma-theme-dark .ma-profile-edit-password-section,
  .ma-app.ma-theme-dark .ma-student-edit-control,
  .ma-app.ma-theme-dark .ma-profile-edit-control,
  .ma-app.ma-theme-dark .ma-search-wrapper,
  .ma-app.ma-theme-dark .ma-grade-search-wrapper,
  .ma-app.ma-theme-dark .ma-result-student-progress,
  .ma-app.ma-theme-dark .ma-progress-bar,
  .ma-app.ma-theme-dark .ma-bar-track,
  .ma-app.ma-theme-dark .ma-test-context-option,
  .ma-app.ma-theme-dark .ma-sort-filter-bar,
  .ma-app.ma-theme-dark .ma-student-scope-switch,
  .ma-app.ma-theme-dark .ma-segmented-control,
  .ma-app.ma-theme-dark .ma-page-size-options,
  .ma-app.ma-theme-dark .ma-activation-confirm-note,
  .ma-app.ma-theme-dark .ma-student-profile-meta,
  .ma-app.ma-theme-dark .ma-detail-meta-card {
    color: var(--elite-text) !important;
    background-color: var(--elite-surface-soft) !important;
    border-color: var(--elite-border-soft) !important;
  }
  .ma-app.ma-theme-dark .ma-sheet,
  .ma-app.ma-theme-dark .ma-sheet--student-actions,
  .ma-app.ma-theme-dark .ma-sheet--profile-edit,
  .ma-app.ma-theme-dark .ma-sheet--premium-student,
  .ma-app.ma-theme-dark .ma-sheet--premium-edit-student,
  .ma-app.ma-theme-dark .ma-sheet--activation-confirm {
    color: var(--elite-text) !important;
    background-color: var(--elite-surface) !important;
    border-color: var(--elite-border) !important;
    box-shadow: var(--elite-shadow-raised) !important;
  }
  .ma-app.ma-theme-dark .ma-sheet-header,
  .ma-app.ma-theme-dark .ma-profile-edit-footer,
  .ma-app.ma-theme-dark .ma-student-edit-actions,
  .ma-app.ma-theme-dark .ma-sheet--edit-student .ma-edit-actions {
    background-color: var(--elite-surface) !important;
    border-color: var(--elite-border-soft) !important;
  }
  .ma-app.ma-theme-dark .ma-sheet-overlay { background: rgba(4, 9, 17, .72) !important; }
  .ma-app.ma-theme-dark .ma-sheet-handle { background: #728198 !important; }

  /* Text hierarchy — title, data, labels and helper copy. */
  .ma-app.ma-theme-dark .ma-section-title,
  .ma-app.ma-theme-dark .ma-list-heading-title,
  .ma-app.ma-theme-dark .ma-settings-group-title,
  .ma-app.ma-theme-dark .ma-settings-item-title,
  .ma-app.ma-theme-dark .ma-profile-name,
  .ma-app.ma-theme-dark .ma-student-name,
  .ma-app.ma-theme-dark .ma-latest-student-name,
  .ma-app.ma-theme-dark .ma-result-name,
  .ma-app.ma-theme-dark .ma-test-title,
  .ma-app.ma-theme-dark .ma-detail-title,
  .ma-app.ma-theme-dark .ma-stats-card-title,
  .ma-app.ma-theme-dark .ma-stats-big-value,
  .ma-app.ma-theme-dark .ma-stats-hero-value,
  .ma-app.ma-theme-dark .ma-active-tests-heading h2,
  .ma-app.ma-theme-dark .ma-dashboard-section-heading h2,
  .ma-app.ma-theme-dark .ma-dashboard-empty strong,
  .ma-app.ma-theme-dark .ma-active-test-title-copy strong,
  .ma-app.ma-theme-dark .ma-edit-current-text,
  .ma-app.ma-theme-dark .ma-edit-hero-name,
  .ma-app.ma-theme-dark .ma-student-action-copy strong,
  .ma-app.ma-theme-dark .ma-student-edit-field-heading strong,
  .ma-app.ma-theme-dark .ma-profile-edit-section-heading strong,
  .ma-app.ma-theme-dark .ma-activation-confirm-copy strong,
  .ma-app.ma-theme-dark .ma-activation-confirm-test strong,
  .ma-app.ma-theme-dark .ma-delete-title {
    color: var(--elite-text-strong) !important;
    -webkit-text-fill-color: var(--elite-text-strong) !important;
  }
  .ma-app.ma-theme-dark .ma-section-kicker,
  .ma-app.ma-theme-dark .ma-section-subtitle,
  .ma-app.ma-theme-dark .ma-list-heading-sub,
  .ma-app.ma-theme-dark .ma-settings-group-sub,
  .ma-app.ma-theme-dark .ma-settings-item-sub,
  .ma-app.ma-theme-dark .ma-settings-footer,
  .ma-app.ma-theme-dark .ma-profile-role,
  .ma-app.ma-theme-dark .ma-meta-item,
  .ma-app.ma-theme-dark .ma-meta-school,
  .ma-app.ma-theme-dark .ma-meta-phone,
  .ma-app.ma-theme-dark .ma-latest-student-subtitle,
  .ma-app.ma-theme-dark .ma-test-date,
  .ma-app.ma-theme-dark .ma-test-header,
  .ma-app.ma-theme-dark .ma-active-tests-subtitle,
  .ma-app.ma-theme-dark .ma-active-test-title-copy > span,
  .ma-app.ma-theme-dark .ma-active-test-overview,
  .ma-app.ma-theme-dark .ma-active-test-stat-label,
  .ma-app.ma-theme-dark .ma-active-test-stats strong small,
  .ma-app.ma-theme-dark .ma-edit-hero-sub,
  .ma-app.ma-theme-dark .ma-edit-select-chevron,
  .ma-app.ma-theme-dark .ma-edit-field-hint,
  .ma-app.ma-theme-dark .ma-student-action-copy small,
  .ma-app.ma-theme-dark .ma-student-edit-section small,
  .ma-app.ma-theme-dark .ma-view-all,
  .ma-app.ma-theme-dark .ma-stats-return,
  .ma-app.ma-theme-dark .ma-result-meta,
  .ma-app.ma-theme-dark .ma-school-text {
    color: var(--elite-text-secondary) !important;
    -webkit-text-fill-color: var(--elite-text-secondary) !important;
  }
  .ma-app.ma-theme-dark .ma-list-heading-copy,
  .ma-app.ma-theme-dark .ma-profile-copy,
  .ma-app.ma-theme-dark .ma-latest-student-copy,
  .ma-app.ma-theme-dark .ma-student-profile-copy,
  .ma-app.ma-theme-dark .ma-result-student-identity,
  .ma-app.ma-theme-dark .ma-student-identity-button {
    color: var(--elite-text) !important;
    -webkit-text-fill-color: var(--elite-text) !important;
  }

  /* Search and editable controls. */
  .ma-app.ma-theme-dark input,
  .ma-app.ma-theme-dark textarea,
  .ma-app.ma-theme-dark select,
  .ma-app.ma-theme-dark .ma-edit-input,
  .ma-app.ma-theme-dark .ma-search-input,
  .ma-app.ma-theme-dark .ma-search-box {
    color: var(--elite-text-strong) !important;
    -webkit-text-fill-color: var(--elite-text-strong) !important;
    background-color: var(--elite-surface-inset) !important;
    border-color: var(--elite-border) !important;
    caret-color: var(--elite-primary) !important;
  }
  .ma-app.ma-theme-dark input::placeholder,
  .ma-app.ma-theme-dark textarea::placeholder,
  .ma-app.ma-theme-dark .ma-search-input::placeholder,
  .ma-app.ma-theme-dark .ma-profile-edit-control input::placeholder,
  .ma-app.ma-theme-dark .ma-student-edit-control input::placeholder {
    color: var(--elite-text-muted) !important;
    -webkit-text-fill-color: var(--elite-text-muted) !important;
    opacity: 1 !important;
  }
  .ma-app.ma-theme-dark .ma-edit-label,
  .ma-app.ma-theme-dark .ma-edit-field-label,
  .ma-app.ma-theme-dark .ma-filter-label,
  .ma-app.ma-theme-dark .ma-profile-edit-field > label,
  .ma-app.ma-theme-dark .ma-student-edit-input-group label {
    color: var(--elite-text) !important;
  }

  /* Navigation and the reusable footer action use the same accent pairing. */
  .ma-app.ma-theme-dark .ma-topbar {
    color: var(--elite-text) !important;
    background: rgba(25, 37, 53, .96) !important;
    border-color: var(--elite-border-soft) !important;
  }
  .ma-app.ma-theme-dark .ma-topbar-user-name,
  .ma-app.ma-theme-dark .ma-topbar-logo-slot { color: var(--elite-text-strong) !important; }
  .ma-app.ma-theme-dark .ma-topbar-user-role { color: var(--elite-text-secondary) !important; }
  .ma-app.ma-theme-dark .ma-topbar-avatar {
    color: var(--elite-on-primary) !important;
    background: linear-gradient(145deg, #7897C2, #4D6C97) !important;
    border-color: var(--elite-border) !important;
  }
  .ma-app.ma-theme-dark .ma-topbar-refresh,
  .ma-app.ma-theme-dark .ma-nav-pill,
  .ma-app.ma-theme-dark .ma-nav-search-button:not(.is-active) {
    color: var(--elite-text) !important;
    background: var(--elite-surface-raised) !important;
    border-color: var(--elite-border) !important;
  }
  .ma-app.ma-theme-dark .ma-nav-item { color: var(--elite-text-secondary) !important; }
  .ma-app.ma-theme-dark .ma-nav-item.active,
  .ma-app.ma-theme-dark .ma-nav-search-button.is-active {
    color: var(--elite-on-primary-soft) !important;
    -webkit-text-fill-color: var(--elite-on-primary-soft) !important;
    background: var(--elite-primary-soft) !important;
    border-color: var(--elite-border) !important;
  }
  .ma-app.ma-theme-dark .ma-nav-item.active .ma-nav-label,
  .ma-app.ma-theme-dark .ma-nav-item.active .ma-nav-icon-wrapper { color: var(--elite-on-primary-soft) !important; }
  .ma-app.ma-theme-dark .ma-bottom-nav { background: transparent !important; }

  .ma-app.ma-theme-dark .ma-active-test-manage {
    color: var(--elite-on-primary-soft) !important;
    -webkit-text-fill-color: var(--elite-on-primary-soft) !important;
    background: var(--elite-primary-soft) !important;
    border-top-color: var(--elite-border) !important;
  }
  .ma-app.ma-theme-dark .ma-active-test-manage:active:not(:disabled) {
    background: #465F83 !important;
  }
  .ma-app.ma-theme-dark .ma-active-test-manage svg { color: currentColor !important; stroke: currentColor !important; }

  /* Live statuses, semantic badges, progress and dividers. */
  .ma-app.ma-theme-dark .ma-active-test-live,
  .ma-app.ma-theme-dark .ma-latest-status.is-active,
  .ma-app.ma-theme-dark .ma-student-action-status.is-completed,
  .ma-app.ma-theme-dark .ma-grade-result-badge.is-result-pass {
    color: #CBEBD7 !important;
    background: rgba(73, 139, 101, .22) !important;
    border-color: rgba(145, 208, 169, .24) !important;
  }
  .ma-app.ma-theme-dark .ma-active-test-live.is-closed,
  .ma-app.ma-theme-dark .ma-latest-status.is-neutral,
  .ma-app.ma-theme-dark .ma-student-action-status.is-neutral {
    color: var(--elite-text-secondary) !important;
    background: var(--elite-surface-soft) !important;
    border-color: var(--elite-border) !important;
  }
  .ma-app.ma-theme-dark .ma-active-test-stats .is-completed .ma-active-test-stat-label,
  .ma-app.ma-theme-dark .ma-active-test-stats .is-completed strong { color: #BFE5CA !important; }
  .ma-app.ma-theme-dark .ma-active-test-stats .is-progress .ma-active-test-stat-label,
  .ma-app.ma-theme-dark .ma-active-test-stats .is-progress strong { color: #C7D9F5 !important; }
  .ma-app.ma-theme-dark .ma-active-test-stats .is-pending .ma-active-test-stat-label,
  .ma-app.ma-theme-dark .ma-active-test-stats .is-pending strong { color: #EAD3A7 !important; }
  .ma-app.ma-theme-dark .ma-active-test-progress,
  .ma-app.ma-theme-dark .ma-progress-bar,
  .ma-app.ma-theme-dark .ma-bar-track,
  .ma-app.ma-theme-dark .ma-result-student-progress { background: var(--elite-surface-inset) !important; }
  .ma-app.ma-theme-dark .ma-active-test-progress > span,
  .ma-app.ma-theme-dark .ma-result-student-progress > span.pass { background: var(--elite-success) !important; }
  .ma-app.ma-theme-dark .ma-result-student-progress > span.fail { background: var(--elite-danger) !important; }
  .ma-app.ma-theme-dark .ma-latest-divider,
  .ma-app.ma-theme-dark .ma-settings-divider,
  .ma-app.ma-theme-dark .ma-stats-hero-divider,
  .ma-app.ma-theme-dark .ma-sheet-header,
  .ma-app.ma-theme-dark .ma-student-actions { border-color: var(--elite-border-soft) !important; }
  .ma-app.ma-theme-dark .ma-active-icon { color: rgba(241, 244, 248, .88) !important; }

  /* Icon wells, avatars, skeletons and minor decorative surfaces. */
  .ma-app.ma-theme-dark .ma-empty-icon,
  .ma-app.ma-theme-dark .ma-dashboard-empty-icon,
  .ma-app.ma-theme-dark .ma-stats-hero-icon,
  .ma-app.ma-theme-dark .ma-page-intro-icon,
  .ma-app.ma-theme-dark .ma-activate-icon,
  .ma-app.ma-theme-dark .ma-delete-icon,
  .ma-app.ma-theme-dark .ma-settings-group-icon,
  .ma-app.ma-theme-dark .ma-settings-action-icon,
  .ma-app.ma-theme-dark .ma-sheet-title-badge,
  .ma-app.ma-theme-dark .ma-sheet-item-icon {
    color: var(--elite-primary) !important;
    background-color: var(--elite-primary-soft) !important;
    border-color: var(--elite-border) !important;
  }
  .ma-app.ma-theme-dark .ma-profile-avatar,
  .ma-app.ma-theme-dark .ma-latest-avatar,
  .ma-app.ma-theme-dark .ma-student-avatar,
  .ma-app.ma-theme-dark .ma-student-profile-avatar,
  .ma-app.ma-theme-dark .ma-student-edit-avatar {
    color: #E8F0FC !important;
    background: linear-gradient(145deg, #5E83B1, #3D5F89) !important;
    border-color: rgba(224, 235, 250, .65) !important;
  }
  .ma-app.ma-theme-dark .ma-skeleton-circle,
  .ma-app.ma-theme-dark .ma-skeleton-line,
  .ma-app.ma-theme-dark .ma-skeleton-btn,
  .ma-app.ma-theme-dark .ma-latest-skeleton-avatar,
  .ma-app.ma-theme-dark .ma-latest-skeleton-copy span { background: #35445A !important; }
  .ma-app.ma-theme-dark .ma-latest-chevron,
  .ma-app.ma-theme-dark .ma-stats-return svg,
  .ma-app.ma-theme-dark .ma-view-all svg,
  .ma-app.ma-theme-dark .ma-test-stats svg,
  .ma-app.ma-theme-dark .ma-result-student-score svg,
  .ma-app.ma-theme-dark .ma-latest-date svg,
  .ma-app.ma-theme-dark .ma-latest-time svg { color: var(--elite-text-secondary) !important; }
  .ma-app.ma-theme-dark .ma-edit-arrow-line { background: var(--elite-border) !important; }

  /* Toggles, segmented controls and disabled/feedback states. */
  .ma-app.ma-theme-dark .ma-toggle-row { color: var(--elite-text) !important; border-color: var(--elite-border-soft) !important; }
  .ma-app.ma-theme-dark .ma-toggle-title { color: var(--elite-text) !important; }
  .ma-app.ma-theme-dark .ma-toggle-description { color: var(--elite-text-secondary) !important; }
  .ma-app.ma-theme-dark .ma-switch { background: #53647B !important; }
  .ma-app.ma-theme-dark .ma-toggle-row.is-on .ma-switch { background: #548D83 !important; }
  .ma-app.ma-theme-dark .ma-switch span { background: #F1F4F8 !important; }
  .ma-app.ma-theme-dark .ma-segmented-control button,
  .ma-app.ma-theme-dark .ma-page-size-options button,
  .ma-app.ma-theme-dark .ma-student-scope-switch button {
    color: var(--elite-text-secondary) !important;
    -webkit-text-fill-color: var(--elite-text-secondary) !important;
    background: transparent !important;
  }
  .ma-app.ma-theme-dark .ma-segmented-control button.active,
  .ma-app.ma-theme-dark .ma-page-size-options button.active,
  .ma-app.ma-theme-dark .ma-student-scope-switch button.is-active {
    color: var(--elite-on-primary-soft) !important;
    -webkit-text-fill-color: var(--elite-on-primary-soft) !important;
    background: var(--elite-primary-soft) !important;
  }
  .ma-app.ma-theme-dark button:disabled,
  .ma-app.ma-theme-dark button[aria-disabled="true"] {
    color: var(--elite-disabled-text) !important;
    -webkit-text-fill-color: var(--elite-disabled-text) !important;
    background: var(--elite-disabled-bg) !important;
    border-color: var(--elite-border) !important;
    opacity: .82 !important;
  }
  .ma-app.ma-theme-dark button:disabled svg,
  .ma-app.ma-theme-dark button[aria-disabled="true"] svg { color: currentColor !important; stroke: currentColor !important; }
  .ma-app.ma-theme-dark button:focus-visible,
  .ma-app.ma-theme-dark input:focus-visible,
  .ma-app.ma-theme-dark select:focus-visible,
  .ma-app.ma-theme-dark textarea:focus-visible { outline-color: var(--elite-focus) !important; }



  /* Final switch treatment: keep the control geometry identical in both themes.
     The thumb uses fixed physical positioning so RTL/LTR cannot reverse its travel. */
  .ma-app .ma-toggle-row .ma-switch {
    position: relative !important;
    display: block !important;
    width: 45px !important;
    min-width: 45px !important;
    max-width: 45px !important;
    height: 27px !important;
    min-height: 27px !important;
    flex: 0 0 45px !important;
    box-sizing: border-box !important;
    padding: 0 !important;
    border: 0 !important;
    border-radius: 999px !important;
    overflow: hidden !important;
    background: #C7D3E4 !important;
    transition: background-color .18s ease !important;
  }
  .ma-app .ma-toggle-row .ma-switch > span {
    position: absolute !important;
    top: 3px !important;
    right: 3px !important;
    bottom: auto !important;
    left: auto !important;
    display: block !important;
    width: 21px !important;
    min-width: 21px !important;
    max-width: 21px !important;
    height: 21px !important;
    min-height: 21px !important;
    max-height: 21px !important;
    flex: 0 0 21px !important;
    margin: 0 !important;
    padding: 0 !important;
    border: 0 !important;
    border-radius: 50% !important;
    box-sizing: border-box !important;
    background: #FFFFFF !important;
    box-shadow: 0 1px 3px rgba(16, 33, 58, .22) !important;
    transform: translateX(0) !important;
    transition: transform .18s ease, background-color .18s ease !important;
    pointer-events: none !important;
  }
  .ma-app .ma-toggle-row.is-on .ma-switch {
    background: #176F67 !important;
  }
  .ma-app .ma-toggle-row.is-on .ma-switch > span {
    transform: translateX(-18px) !important;
  }

  .ma-app.ma-theme-dark .ma-toggle-row .ma-switch {
    background: #43536B !important;
    border: 0 !important;
  }
  .ma-app.ma-theme-dark .ma-toggle-row .ma-switch > span {
    background: #E7EDF5 !important;
    box-shadow: 0 1px 3px rgba(0, 0, 0, .38) !important;
  }
  .ma-app.ma-theme-dark .ma-toggle-row.is-on .ma-switch {
    background: #70D6C7 !important;
  }
  .ma-app.ma-theme-dark .ma-toggle-row.is-on .ma-switch > span {
    background: #073B35 !important;
    transform: translateX(-18px) !important;
  }

  @media (prefers-reduced-motion: reduce) {
    .ma-app .ma-toggle-row .ma-switch,
    .ma-app .ma-toggle-row .ma-switch > span {
      transition: none !important;
    }
  }

`;
