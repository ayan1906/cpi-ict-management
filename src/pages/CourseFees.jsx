import { useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Loader2,
  Pencil,
  Plus,
  Receipt,
  Search,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import AnimatedModal from "../components/AnimatedModal";
import ScrollReveal from "../components/ScrollReveal";
import { exportToCsv } from "../lib/exportCsv";
import { selectIsAdminOrPresident } from "../store/slices/authSlice";
import {
  clearCourseFeesError,
  createCourseFee,
  deleteCourseFee,
  editCourseFee,
  selectCourseFees,
  selectCourseFeesError,
  selectCourseFeesSaving,
  selectCourseFeesStatus,
} from "../store/slices/courseFeesSlice";
import { selectCourses } from "../store/slices/coursesSlice";

const PAGE_STEP = 10;

const inputClass =
  "w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-black placeholder-gray-400 outline-none transition-colors focus:border-[#010737] focus:bg-gray-50 dark:border-slate-700 dark:bg-[#091723] dark:text-white dark:placeholder-slate-400 dark:focus:border-indigo-400 dark:focus:bg-[#091723]";

const STATUS_OPTIONS = ["Paid", "Partial", "Pending"];

const STATUS_STYLES = {
  Paid: "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  Partial:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  Pending:
    "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
};

const getTodayKey = () => new Date().toISOString().slice(0, 10);

const formatCurrency = (amount) =>
  `৳${Math.round(Number(amount) || 0).toLocaleString("en-US")}`;

const formatDate = (value) => {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const computeStatus = (feeVal, paidVal) => {
  const f = Number(feeVal) || 0;
  const p = Number(paidVal) || 0;
  if (f > 0 && p >= f) return "Paid";
  if (p > 0) return "Partial";
  return "Pending";
};

function StatCard({ icon, iconColor, label, value }) {
  const Icon = icon;
  return (
    <div className="flex items-center gap-4 rounded-xl border border-gray-200/80 bg-white px-5 py-4 dark:border-slate-800 dark:bg-[#0d1f30]">
      <Icon className={`h-6 w-6 shrink-0 ${iconColor}`} strokeWidth={1.9} />
      <div>
        <p className="text-xs text-gray-500 dark:text-slate-400">{label}</p>
        <p className="mt-0.5 text-xl font-semibold text-gray-900 dark:text-slate-100">
          {value}
        </p>
      </div>
    </div>
  );
}

export default function CourseFees() {
  const dispatch = useDispatch();
  const items = useSelector(selectCourseFees);
  const courses = useSelector(selectCourses);
  const status = useSelector(selectCourseFeesStatus);
  const saving = useSelector(selectCourseFeesSaving);
  const error = useSelector(selectCourseFeesError);
  const canManage = useSelector(selectIsAdminOrPresident);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    studentName: "",
    courseName: "",
    fee: "",
    amountPaid: "",
    paymentStatus: "Pending",
    paymentDate: getTodayKey(),
  });

  const normalizedQuery = searchTerm.trim().toLowerCase();
  const filteredItems = items.filter((item) => {
    if (statusFilter !== "ALL" && item.paymentStatus !== statusFilter) {
      return false;
    }
    if (!normalizedQuery) return true;
    const haystack = [item.studentName, item.courseName, item.paymentStatus]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  const visibleItems = filteredItems.slice(0, visibleCount);
  const hasMore = visibleCount < filteredItems.length;
  const isExpanded =
    visibleCount > PAGE_STEP && filteredItems.length > PAGE_STEP;

  const totalCollected = items.reduce((sum, i) => sum + i.amountPaid, 0);
  const totalDue = items.reduce(
    (sum, i) => sum + Math.max(0, i.fee - i.amountPaid),
    0
  );

  const openAddModal = () => {
    if (!canManage) return;
    setEditingId(null);
    setFormError("");
    dispatch(clearCourseFeesError());
    setForm({
      studentName: "",
      courseName: "",
      fee: "",
      amountPaid: "",
      paymentStatus: "Pending",
      paymentDate: getTodayKey(),
    });
    setModalOpen(true);
  };

  const openEditModal = (entry) => {
    if (!canManage) return;
    setEditingId(entry.id);
    setFormError("");
    dispatch(clearCourseFeesError());
    setForm({
      studentName: entry.studentName || "",
      courseName: entry.courseName || "",
      fee: String(entry.fee),
      amountPaid: String(entry.amountPaid),
      paymentStatus: entry.paymentStatus || "Pending",
      paymentDate: entry.paymentDate || "",
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingId(null);
    setFormError("");
  };

  const handleCourseChange = (nextCourseName) => {
    const matched = courses.find(
      (c) => c.courseName.toLowerCase() === nextCourseName.trim().toLowerCase()
    );
    setForm((prev) => {
      const nextFee = matched && matched.fee > 0 ? String(matched.fee) : prev.fee;
      return {
        ...prev,
        courseName: nextCourseName,
        fee: nextFee,
        paymentStatus: computeStatus(nextFee, prev.amountPaid),
      };
    });
  };

  const handleAmountChange = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      return {
        ...next,
        paymentStatus: computeStatus(next.fee, next.amountPaid),
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.studentName.trim() || !form.courseName.trim()) return;
    setFormError("");

    try {
      if (editingId) {
        await dispatch(editCourseFee({ id: editingId, ...form })).unwrap();
      } else {
        await dispatch(createCourseFee(form)).unwrap();
      }
      setModalOpen(false);
      setEditingId(null);
    } catch (err) {
      setFormError(
        typeof err === "string" ? err : "Failed to save course fee."
      );
    }
  };

  const handleDelete = async (id) => {
    if (!canManage) return;
    try {
      await dispatch(deleteCourseFee(id)).unwrap();
    } catch {
      // Error surfaced via slice error state
    }
  };

  const summaryCards = [
    {
      label: "Total Collected",
      value: formatCurrency(totalCollected),
      icon: Wallet,
      iconColor: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Total Due",
      value: formatCurrency(totalDue),
      icon: Clock,
      iconColor: "text-amber-500 dark:text-amber-400",
    },
    {
      label: "Fee Records",
      value: items.length,
      icon: Receipt,
      iconColor: "text-indigo-600 dark:text-indigo-400",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-sky-600 uppercase dark:text-sky-400">
            CPI ICT CLUB
          </p>
          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl dark:text-slate-100">
            Course Fees
          </h1>
          <p className="mt-0.5 text-xs text-gray-500 sm:text-sm dark:text-slate-400">
            Student course fee payments synced with Finance &amp; Dashboard
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canManage && (
            <>
              <button
                type="button"
                disabled={filteredItems.length === 0}
                onClick={() =>
                  exportToCsv(
                    "cpi-ict-course-fees",
                    [
                      "Student Name",
                      "Course Name",
                      "Fee (BDT)",
                      "Amount Paid (BDT)",
                      "Payment Status",
                      "Payment Date",
                    ],
                    filteredItems.map((f) => [
                      f.studentName,
                      f.courseName,
                      f.fee,
                      f.amountPaid,
                      f.paymentStatus,
                      f.paymentDate || "",
                    ])
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-[#0d1f30] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Download
                  className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                  strokeWidth={2}
                />
                <span>Export CSV</span>
              </button>

              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex w-fit items-center gap-1.5 rounded-full border border-transparent bg-[#010737] px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#020c54] dark:border-slate-700/70"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                <span>Add Fee Record</span>
              </button>
            </>
          )}
        </div>
      </div>

      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        {summaryCards.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </section>

      {error && !modalOpen && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-rose-300/70 bg-rose-50 px-4 py-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            onClick={() => dispatch(clearCourseFeesError())}
            aria-label="Dismiss error"
            className="opacity-75 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <ScrollReveal>
        <section className="overflow-hidden rounded-xl border border-gray-200/80 bg-white dark:border-slate-800 dark:bg-[#0d1f30]">
        <div className="flex flex-col gap-3 border-b border-gray-200/80 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-slate-100">
              All Fee Records
            </h2>
            {(normalizedQuery || statusFilter !== "ALL") && (
              <span className="text-xs text-gray-500 dark:text-slate-400">
                ({filteredItems.length} found)
              </span>
            )}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400 dark:text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setVisibleCount(PAGE_STEP);
                }}
                placeholder="Search student or course..."
                aria-label="Search course fees"
                className="w-full rounded-lg border border-gray-200 bg-gray-50 py-1.5 pr-8 pl-9 text-xs text-black placeholder-gray-400 outline-none transition-colors focus:border-[#010737] focus:bg-gray-50 dark:border-slate-700 dark:bg-[#091723] dark:text-white dark:placeholder-slate-400 dark:focus:border-indigo-400 dark:focus:bg-[#091723]"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-slate-400 dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setVisibleCount(PAGE_STEP);
              }}
              aria-label="Filter by payment status"
              className="rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs font-medium text-black outline-none transition-colors focus:border-[#010737] dark:border-slate-700 dark:bg-[#091723] dark:text-white dark:focus:border-indigo-400"
            >
              <option value="ALL">All Status</option>
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="md:hidden">
          {status === "loading" && items.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-gray-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
                <span>Loading course fees from Supabase...</span>
              </span>
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-gray-500 dark:text-slate-400">
              {normalizedQuery || statusFilter !== "ALL"
                ? "No matching records found."
                : 'No course fees yet. Click "Add Fee Record".'}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 p-3.5">
              {visibleItems.map((entry, idx) => (
                <article
                  key={entry.id}
                  className="rounded-xl border border-gray-200/80 bg-gray-50/60 p-4 dark:border-slate-800 dark:bg-[#091723]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-medium text-gray-400 dark:text-slate-500">
                          #{idx + 1}
                        </span>
                        <h3 className="truncate text-sm font-semibold text-gray-900 dark:text-slate-100">
                          {entry.studentName}
                        </h3>
                      </div>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
                        STATUS_STYLES[entry.paymentStatus] ||
                        STATUS_STYLES.Pending
                      }`}
                    >
                      {entry.paymentStatus}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5 border-t border-gray-200/70 pt-3 text-xs text-gray-600 dark:border-slate-800 dark:text-slate-300">
                    <div className="flex items-center gap-2">
                      <BookOpen className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                      <span className="truncate">{entry.courseName}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Wallet className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>
                        Paid: {formatCurrency(entry.amountPaid)} / Fee:{" "}
                        {formatCurrency(entry.fee)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                      <span>Payment Date: {formatDate(entry.paymentDate)}</span>
                    </div>
                  </div>

                  {canManage && (
                    <div className="mt-3 flex items-center justify-end gap-4 border-t border-gray-200/70 pt-2.5 dark:border-slate-800">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => openEditModal(entry)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 transition-opacity hover:opacity-75 disabled:opacity-40 dark:text-indigo-400"
                      >
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.9} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleDelete(entry.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-rose-500 transition-opacity hover:opacity-75 disabled:opacity-40 dark:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.9} />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200/80 text-[11px] font-semibold tracking-wider text-gray-500 uppercase dark:border-slate-800 dark:text-slate-400">
                <th className="w-14 px-5 py-3">#</th>
                <th className="min-w-[175px] px-4 py-3">Student Name</th>
                <th className="min-w-[180px] px-4 py-3">Course Name</th>
                <th className="min-w-[120px] px-4 py-3 text-right">
                  Fee (BDT)
                </th>
                <th className="min-w-[140px] px-4 py-3 text-right">
                  Amount Paid (BDT)
                </th>
                <th className="w-32 px-4 py-3">Payment Status</th>
                <th className="min-w-[130px] px-4 py-3">Payment Date</th>
                {canManage && (
                  <th className="w-24 px-5 py-3 text-right">Action</th>
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
              {status === "loading" && items.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManage ? 8 : 7}
                    className="px-5 py-10 text-center text-sm text-gray-500 dark:text-slate-400"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
                      <span>Loading course fees from Supabase...</span>
                    </span>
                  </td>
                </tr>
              ) : visibleItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManage ? 8 : 7}
                    className="px-5 py-10 text-center text-sm text-gray-500 dark:text-slate-400"
                  >
                    {normalizedQuery || statusFilter !== "ALL"
                      ? "No matching records found."
                      : canManage
                        ? 'No course fees yet. Click "Add Fee Record".'
                        : "No course fees recorded yet."}
                  </td>
                </tr>
              ) : (
                visibleItems.map((entry, idx) => (
                  <tr
                    key={entry.id}
                    className="transition-colors hover:bg-gray-50/70 dark:hover:bg-slate-800/30"
                  >
                    <td className="px-5 py-3 text-xs font-medium text-gray-500 dark:text-slate-400">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900 dark:text-slate-100">
                      {entry.studentName}
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-slate-200">
                      {entry.courseName}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap text-gray-700 dark:text-slate-200">
                      {formatCurrency(entry.fee)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold whitespace-nowrap text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(entry.amountPaid)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
                          STATUS_STYLES[entry.paymentStatus] ||
                          STATUS_STYLES.Pending
                        }`}
                      >
                        {entry.paymentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-gray-600 dark:text-slate-300">
                      {formatDate(entry.paymentDate)}
                    </td>
                    {canManage && (
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-3">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => openEditModal(entry)}
                            aria-label={`Edit ${entry.studentName}`}
                            title="Edit"
                            className="text-indigo-600 transition-opacity hover:opacity-75 disabled:opacity-40 dark:text-indigo-400"
                          >
                            <Pencil className="h-4 w-4" strokeWidth={1.9} />
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleDelete(entry.id)}
                            aria-label={`Delete ${entry.studentName}`}
                            title="Delete"
                            className="text-rose-500 transition-opacity hover:opacity-75 disabled:opacity-40 dark:text-rose-400"
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.9} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {filteredItems.length > PAGE_STEP && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200/80 px-5 py-3 dark:border-slate-800">
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Showing {visibleItems.length} of {filteredItems.length} records
            </p>

            <div className="flex items-center gap-2">
              {hasMore && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + PAGE_STEP)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:bg-[#091723] dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <span>See more</span>
                  <ChevronDown
                    className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400"
                    strokeWidth={2}
                  />
                </button>
              )}

              {isExpanded && (
                <button
                  type="button"
                  onClick={() => setVisibleCount(PAGE_STEP)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:bg-[#091723] dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <span>Show less</span>
                  <ChevronUp
                    className="h-3.5 w-3.5 text-gray-500 dark:text-slate-400"
                    strokeWidth={2}
                  />
                </button>
              )}
            </div>
          </div>
        )}
        </section>
      </ScrollReveal>

      <AnimatedModal open={canManage && modalOpen} onClose={closeModal}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-gray-900 dark:text-slate-100">
                {editingId ? "Edit Course Fee" : "Add Course Fee"}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="text-gray-400 hover:text-gray-600 dark:text-slate-400 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-3 flex items-center gap-2 rounded-lg border border-rose-300/70 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Student Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.studentName}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        studentName: e.target.value,
                      }))
                    }
                    placeholder="e.g. Samiya Akter"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Course Name
                  </label>
                  <input
                    type="text"
                    required
                    list="course-fee-course-list"
                    value={form.courseName}
                    onChange={(e) => handleCourseChange(e.target.value)}
                    placeholder="Select or type course"
                    className={inputClass}
                  />
                  <datalist id="course-fee-course-list">
                    {courses.map((c) => (
                      <option key={c.id} value={c.courseName} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Fee (BDT)
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.fee}
                    onChange={(e) => handleAmountChange("fee", e.target.value)}
                    placeholder="500"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Amount Paid (BDT)
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.amountPaid}
                    onChange={(e) =>
                      handleAmountChange("amountPaid", e.target.value)
                    }
                    placeholder="500"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Payment Status
                  </label>
                  <select
                    value={form.paymentStatus}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        paymentStatus: e.target.value,
                      }))
                    }
                    className={inputClass}
                  >
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Payment Date
                  </label>
                  <input
                    type="date"
                    value={form.paymentDate}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        paymentDate: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={closeModal}
                  className="rounded-lg border border-gray-200 px-3.5 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-transparent bg-[#010737] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#020c54] disabled:opacity-60 dark:border-slate-700/70"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{editingId ? "Save Changes" : "Add Fee Record"}</span>
                </button>
              </div>
            </form>
      </AnimatedModal>
    </div>
  );
}
