import { useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Hash,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import AnimatedModal from "../components/AnimatedModal";
import ScrollReveal from "../components/ScrollReveal";
import { exportToCsv } from "../lib/exportCsv";
import { selectActivities } from "../store/slices/activitiesSlice";
import { selectIsAdminOrPresident } from "../store/slices/authSlice";
import {
  clearAttendanceError,
  createAttendance,
  deleteAttendance,
  editAttendance,
  selectAttendance,
  selectAttendanceError,
  selectAttendanceSaving,
  selectAttendanceStatus,
} from "../store/slices/attendanceSlice";
import { selectCourses } from "../store/slices/coursesSlice";
import { selectMembers } from "../store/slices/membersSlice";

const PAGE_STEP = 10;

const inputClass =
  "w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-black placeholder-gray-400 outline-none transition-colors focus:border-[#010737] focus:bg-gray-50 dark:border-slate-700 dark:bg-[#091723] dark:text-white dark:placeholder-slate-400 dark:focus:border-indigo-400 dark:focus:bg-[#091723]";

const STATUS_OPTIONS = ["Present", "Absent", "Late"];

const STATUS_STYLES = {
  Present:
    "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  Late: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  Absent:
    "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
};

const getTodayKey = () => new Date().toISOString().slice(0, 10);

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

export default function Attendance() {
  const dispatch = useDispatch();
  const items = useSelector(selectAttendance);
  const status = useSelector(selectAttendanceStatus);
  const saving = useSelector(selectAttendanceSaving);
  const error = useSelector(selectAttendanceError);
  const canManage = useSelector(selectIsAdminOrPresident);

  const courses = useSelector(selectCourses);
  const activities = useSelector(selectActivities);
  const members = useSelector(selectMembers);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    sessionDate: getTodayKey(),
    courseActivityId: "",
    topic: "",
    memberId: "",
    memberName: "",
    department: "",
    status: "Present",
  });

  const courseActivitySuggestions = [
    ...courses.map((c) => c.courseName),
    ...activities.map((a) => a.title),
  ].filter(Boolean);

  const normalizedQuery = searchTerm.trim().toLowerCase();
  const filteredItems = items.filter((item) => {
    if (statusFilter !== "ALL" && item.status !== statusFilter) {
      return false;
    }
    if (!normalizedQuery) return true;
    const haystack = [
      item.sessionDate,
      item.courseActivityId,
      item.topic,
      item.memberId,
      item.memberName,
      item.department,
      item.status,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  const visibleItems = filteredItems.slice(0, visibleCount);
  const hasMore = visibleCount < filteredItems.length;
  const isExpanded =
    visibleCount > PAGE_STEP && filteredItems.length > PAGE_STEP;

  const presentCount = items.filter((i) => i.status === "Present").length;
  const absentOrLateCount = items.filter((i) => i.status !== "Present").length;

  const openAddModal = () => {
    if (!canManage) return;
    setEditingId(null);
    setFormError("");
    dispatch(clearAttendanceError());
    setForm({
      sessionDate: getTodayKey(),
      courseActivityId: "",
      topic: "",
      memberId: "",
      memberName: "",
      department: "",
      status: "Present",
    });
    setModalOpen(true);
  };

  const openEditModal = (entry) => {
    if (!canManage) return;
    setEditingId(entry.id);
    setFormError("");
    dispatch(clearAttendanceError());
    setForm({
      sessionDate: entry.sessionDate || getTodayKey(),
      courseActivityId: entry.courseActivityId || "",
      topic: entry.topic || "",
      memberId: entry.memberId || "",
      memberName: entry.memberName || "",
      department: entry.department || "",
      status: entry.status || "Present",
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingId(null);
    setFormError("");
  };

  const handleMemberNameChange = (nextName) => {
    const matched = members.find(
      (m) => m.name.toLowerCase() === nextName.trim().toLowerCase()
    );
    setForm((prev) => ({
      ...prev,
      memberName: nextName,
      memberId: matched?.studentId || prev.memberId,
      department: matched?.department || prev.department,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.memberName.trim()) return;
    setFormError("");

    try {
      if (editingId) {
        await dispatch(editAttendance({ id: editingId, ...form })).unwrap();
      } else {
        await dispatch(createAttendance(form)).unwrap();
      }
      setModalOpen(false);
      setEditingId(null);
    } catch (err) {
      setFormError(
        typeof err === "string" ? err : "Failed to save attendance."
      );
    }
  };

  const handleDelete = async (id) => {
    if (!canManage) return;
    try {
      await dispatch(deleteAttendance(id)).unwrap();
    } catch {
      // Error surfaced via slice error state
    }
  };

  const summaryCards = [
    {
      label: "Total Records",
      value: items.length,
      icon: Users,
      iconColor: "text-blue-600 dark:text-blue-400",
    },
    {
      label: "Present",
      value: presentCount,
      icon: CheckCircle2,
      iconColor: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Absent / Late",
      value: absentOrLateCount,
      icon: Clock,
      iconColor: "text-amber-500 dark:text-amber-400",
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
            Attendance Directory
          </h1>
          <p className="mt-0.5 text-xs text-gray-500 sm:text-sm dark:text-slate-400">
            Track member attendance across courses and club activities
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
                    "cpi-ict-attendance",
                    [
                      "Session Date",
                      "Course / Activity ID",
                      "Topic",
                      "Member ID",
                      "Member Name",
                      "Department",
                      "Status",
                    ],
                    filteredItems.map((a) => [
                      a.sessionDate || "",
                      a.courseActivityId,
                      a.topic,
                      a.memberId,
                      a.memberName,
                      a.department,
                      a.status,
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
                <span>Mark Attendance</span>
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
            onClick={() => dispatch(clearAttendanceError())}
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
              All Attendance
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
                placeholder="Search topic, member, dept..."
                aria-label="Search attendance"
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
              aria-label="Filter by attendance status"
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
                <span>Loading attendance from Supabase...</span>
              </span>
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-gray-500 dark:text-slate-400">
              {normalizedQuery || statusFilter !== "ALL"
                ? "No matching records found."
                : 'No attendance records yet. Click "Mark Attendance".'}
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
                          {entry.memberName}
                        </h3>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-slate-400">
                        {entry.topic || "-"}
                      </p>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
                        STATUS_STYLES[entry.status] || STATUS_STYLES.Present
                      }`}
                    >
                      {entry.status}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5 border-t border-gray-200/70 pt-3 text-xs text-gray-600 dark:border-slate-800 dark:text-slate-300">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                      <span>Session: {formatDate(entry.sessionDate)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <BookOpen className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                      <span className="truncate">
                        Course / Activity: {entry.courseActivityId || "-"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Hash className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>Member ID: {entry.memberId || "-"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-400" />
                      <span>Department: {entry.department || "-"}</span>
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
                <th className="min-w-[125px] px-4 py-3">Session Date</th>
                <th className="min-w-[165px] px-4 py-3">
                  Course / Activity ID
                </th>
                <th className="min-w-[160px] px-4 py-3">Topic</th>
                <th className="min-w-[120px] px-4 py-3">Member ID</th>
                <th className="min-w-[165px] px-4 py-3">Member Name</th>
                <th className="min-w-[130px] px-4 py-3">Department</th>
                <th className="w-28 px-4 py-3">Status</th>
                {canManage && (
                  <th className="w-24 px-5 py-3 text-right">Action</th>
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
              {status === "loading" && items.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManage ? 9 : 8}
                    className="px-5 py-10 text-center text-sm text-gray-500 dark:text-slate-400"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
                      <span>Loading attendance from Supabase...</span>
                    </span>
                  </td>
                </tr>
              ) : visibleItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManage ? 9 : 8}
                    className="px-5 py-10 text-center text-sm text-gray-500 dark:text-slate-400"
                  >
                    {normalizedQuery || statusFilter !== "ALL"
                      ? "No matching records found."
                      : canManage
                        ? 'No attendance records yet. Click "Mark Attendance".'
                        : "No attendance records yet."}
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
                    <td className="px-4 py-3 whitespace-nowrap text-gray-600 dark:text-slate-300">
                      {formatDate(entry.sessionDate)}
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-slate-200">
                      {entry.courseActivityId || "-"}
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-slate-200">
                      {entry.topic || "-"}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-gray-600 dark:text-slate-300">
                      {entry.memberId || "-"}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900 dark:text-slate-100">
                      {entry.memberName}
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-slate-300">
                      {entry.department || "-"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
                          STATUS_STYLES[entry.status] || STATUS_STYLES.Present
                        }`}
                      >
                        {entry.status}
                      </span>
                    </td>
                    {canManage && (
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-3">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => openEditModal(entry)}
                            aria-label={`Edit ${entry.memberName}`}
                            title="Edit"
                            className="text-indigo-600 transition-opacity hover:opacity-75 disabled:opacity-40 dark:text-indigo-400"
                          >
                            <Pencil className="h-4 w-4" strokeWidth={1.9} />
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleDelete(entry.id)}
                            aria-label={`Delete ${entry.memberName}`}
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
                {editingId ? "Edit Attendance" : "Mark Attendance"}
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
                    Session Date
                  </label>
                  <input
                    type="date"
                    required
                    value={form.sessionDate}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        sessionDate: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Course / Activity ID
                  </label>
                  <input
                    type="text"
                    list="attendance-session-list"
                    value={form.courseActivityId}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        courseActivityId: e.target.value,
                      }))
                    }
                    placeholder="e.g. CRS-01 or Web Workshop"
                    className={inputClass}
                  />
                  <datalist id="attendance-session-list">
                    {courseActivitySuggestions.map((label) => (
                      <option key={label} value={label} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                  Topic
                </label>
                <input
                  type="text"
                  value={form.topic}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, topic: e.target.value }))
                  }
                  placeholder="e.g. React State & Hooks"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Member Name
                  </label>
                  <input
                    type="text"
                    required
                    list="attendance-member-list"
                    value={form.memberName}
                    onChange={(e) => handleMemberNameChange(e.target.value)}
                    placeholder="e.g. Nusrat Jahan"
                    className={inputClass}
                  />
                  <datalist id="attendance-member-list">
                    {members.map((m) => (
                      <option key={m.id} value={m.name} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Member ID
                  </label>
                  <input
                    type="text"
                    value={form.memberId}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, memberId: e.target.value }))
                    }
                    placeholder="e.g. 641234"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Department
                  </label>
                  <input
                    type="text"
                    value={form.department}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        department: e.target.value,
                      }))
                    }
                    placeholder="e.g. CST"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, status: e.target.value }))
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
                  <span>{editingId ? "Save Changes" : "Mark Attendance"}</span>
                </button>
              </div>
            </form>
      </AnimatedModal>
    </div>
  );
}
