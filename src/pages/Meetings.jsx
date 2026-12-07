import { useState } from "react";
import {
  AlertCircle,
  Calendar,
  CalendarClock,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Download,
  ListTodo,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import AnimatedModal from "../components/AnimatedModal";
import ScrollReveal from "../components/ScrollReveal";
import { exportToCsv } from "../lib/exportCsv";
import { selectIsAdminOrPresident } from "../store/slices/authSlice";
import {
  clearMeetingsError,
  createMeeting,
  deleteMeeting,
  editMeeting,
  selectMeetings,
  selectMeetingsError,
  selectMeetingsSaving,
  selectMeetingsStatus,
} from "../store/slices/meetingsSlice";

const PAGE_STEP = 10;

const inputClass =
  "w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-black placeholder-gray-400 outline-none transition-colors focus:border-[#010737] focus:bg-gray-50 dark:border-slate-700 dark:bg-[#091723] dark:text-white dark:placeholder-slate-400 dark:focus:border-indigo-400 dark:focus:bg-[#091723]";

const MEETING_TYPES = ["General", "Executive", "Emergency", "Project", "Review"];

const TYPE_STYLES = {
  General: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  Executive:
    "border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
  Emergency:
    "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  Project:
    "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  Review:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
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

export default function Meetings() {
  const dispatch = useDispatch();
  const items = useSelector(selectMeetings);
  const status = useSelector(selectMeetingsStatus);
  const saving = useSelector(selectMeetingsSaving);
  const error = useSelector(selectMeetingsError);
  const canManage = useSelector(selectIsAdminOrPresident);

  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    meetingDate: getTodayKey(),
    meetingType: "General",
    agenda: "",
    decisions: "",
    followUpTasks: "",
    nextMeeting: "",
  });

  const normalizedQuery = searchTerm.trim().toLowerCase();
  const filteredItems = items.filter((item) => {
    if (typeFilter !== "ALL" && item.meetingType !== typeFilter) {
      return false;
    }
    if (!normalizedQuery) return true;
    const haystack = [
      item.meetingType,
      item.agenda,
      item.decisions,
      item.followUpTasks,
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

  const openAddModal = () => {
    if (!canManage) return;
    setEditingId(null);
    setFormError("");
    dispatch(clearMeetingsError());
    setForm({
      meetingDate: getTodayKey(),
      meetingType: "General",
      agenda: "",
      decisions: "",
      followUpTasks: "",
      nextMeeting: "",
    });
    setModalOpen(true);
  };

  const openEditModal = (meeting) => {
    if (!canManage) return;
    setEditingId(meeting.id);
    setFormError("");
    dispatch(clearMeetingsError());
    setForm({
      meetingDate: meeting.meetingDate || "",
      meetingType: meeting.meetingType || "General",
      agenda: meeting.agenda || "",
      decisions: meeting.decisions || "",
      followUpTasks: meeting.followUpTasks || "",
      nextMeeting: meeting.nextMeeting || "",
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingId(null);
    setFormError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.agenda.trim()) return;
    setFormError("");

    try {
      if (editingId) {
        await dispatch(editMeeting({ id: editingId, ...form })).unwrap();
      } else {
        await dispatch(createMeeting(form)).unwrap();
      }
      setModalOpen(false);
      setEditingId(null);
    } catch (err) {
      setFormError(typeof err === "string" ? err : "Failed to save meeting.");
    }
  };

  const handleDelete = async (id) => {
    if (!canManage) return;
    try {
      await dispatch(deleteMeeting(id)).unwrap();
    } catch {
      // Error surfaced via slice error state
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-sky-600 uppercase dark:text-sky-400">
            CPI ICT CLUB
          </p>
          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl dark:text-slate-100">
            Meeting Directory
          </h1>
          <p className="mt-0.5 text-xs text-gray-500 sm:text-sm dark:text-slate-400">
            Overview and minutes of club meetings of CPI ICT Club
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-medium text-gray-700 dark:border-slate-700 dark:bg-[#0d1f30] dark:text-slate-200">
            <span
              className="h-2 w-2 rounded-full bg-emerald-500"
              aria-hidden="true"
            />
            <span>{items.length} Meetings</span>
          </div>

          {canManage && (
            <>
              <button
                type="button"
                disabled={filteredItems.length === 0}
                onClick={() =>
                  exportToCsv(
                    "cpi-ict-meetings",
                    [
                      "Date",
                      "Meeting Type",
                      "Agenda",
                      "Decisions",
                      "Follow-up Task(s)",
                      "Next Meeting",
                    ],
                    filteredItems.map((m) => [
                      m.meetingDate || "",
                      m.meetingType,
                      m.agenda,
                      m.decisions,
                      m.followUpTasks,
                      m.nextMeeting || "",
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
                className="inline-flex items-center gap-1.5 rounded-full border border-transparent bg-[#010737] px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#020c54] dark:border-slate-700/70"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                <span>Add Meeting</span>
              </button>
            </>
          )}
        </div>
      </div>

      {error && !modalOpen && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-rose-300/70 bg-rose-50 px-4 py-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            onClick={() => dispatch(clearMeetingsError())}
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
              All Meetings
            </h2>
            {(normalizedQuery || typeFilter !== "ALL") && (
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
                placeholder="Search agenda, decisions, tasks..."
                aria-label="Search meetings"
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
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setVisibleCount(PAGE_STEP);
              }}
              aria-label="Filter by meeting type"
              className="rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs font-medium text-black outline-none transition-colors focus:border-[#010737] dark:border-slate-700 dark:bg-[#091723] dark:text-white dark:focus:border-indigo-400"
            >
              <option value="ALL">All Types</option>
              {MEETING_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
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
                <span>Loading meetings from Supabase...</span>
              </span>
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-gray-500 dark:text-slate-400">
              {normalizedQuery || typeFilter !== "ALL"
                ? "No matching meetings found."
                : 'No records yet. Press "Add Meeting".'}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 p-3.5">
              {visibleItems.map((meeting, idx) => (
                <article
                  key={meeting.id}
                  className="rounded-xl border border-gray-200/80 bg-gray-50/60 p-4 dark:border-slate-800 dark:bg-[#091723]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-medium text-gray-400 dark:text-slate-500">
                          #{idx + 1}
                        </span>
                        <h3 className="truncate text-sm font-semibold text-gray-900 dark:text-slate-100">
                          {meeting.agenda}
                        </h3>
                      </div>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
                        TYPE_STYLES[meeting.meetingType] || TYPE_STYLES.General
                      }`}
                    >
                      {meeting.meetingType || "General"}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5 border-t border-gray-200/70 pt-3 text-xs text-gray-600 dark:border-slate-800 dark:text-slate-300">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                      <span>Date: {formatDate(meeting.meetingDate)}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <CheckSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>Decisions: {meeting.decisions || "-"}</span>
                    </div>
                    <div className="flex items-start gap-2">
                      <ListTodo className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-400" />
                      <span>Follow-up: {meeting.followUpTasks || "-"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CalendarClock className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                      <span>
                        Next Meeting: {formatDate(meeting.nextMeeting)}
                      </span>
                    </div>
                  </div>

                  {canManage && (
                    <div className="mt-3 flex items-center justify-end gap-4 border-t border-gray-200/70 pt-2.5 dark:border-slate-800">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => openEditModal(meeting)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 transition-opacity hover:opacity-75 disabled:opacity-40 dark:text-indigo-400"
                      >
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.9} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleDelete(meeting.id)}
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
                <th className="min-w-[125px] px-4 py-3">Date</th>
                <th className="min-w-[130px] px-4 py-3">Meeting Type</th>
                <th className="min-w-[190px] px-4 py-3">Agenda</th>
                <th className="min-w-[180px] px-4 py-3">Decisions</th>
                <th className="min-w-[175px] px-4 py-3">Follow-up Task(s)</th>
                <th className="min-w-[130px] px-4 py-3">Next Meeting</th>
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
                      <span>Loading meetings from Supabase...</span>
                    </span>
                  </td>
                </tr>
              ) : visibleItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManage ? 8 : 7}
                    className="px-5 py-10 text-center text-sm text-gray-500 dark:text-slate-400"
                  >
                    {normalizedQuery || typeFilter !== "ALL"
                      ? "No matching meetings found."
                      : canManage
                        ? 'No records yet. Press "Add Meeting".'
                        : "No records yet."}
                  </td>
                </tr>
              ) : (
                visibleItems.map((meeting, idx) => (
                  <tr
                    key={meeting.id}
                    className="transition-colors hover:bg-gray-50/70 dark:hover:bg-slate-800/30"
                  >
                    <td className="px-5 py-3 text-xs font-medium text-gray-500 dark:text-slate-400">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-gray-600 dark:text-slate-300">
                      {formatDate(meeting.meetingDate)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
                          TYPE_STYLES[meeting.meetingType] ||
                          TYPE_STYLES.General
                        }`}
                      >
                        {meeting.meetingType || "General"}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900 dark:text-slate-100">
                      {meeting.agenda}
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-slate-300">
                      {meeting.decisions || "-"}
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-slate-300">
                      {meeting.followUpTasks || "-"}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-gray-600 dark:text-slate-300">
                      {formatDate(meeting.nextMeeting)}
                    </td>
                    {canManage && (
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-3">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => openEditModal(meeting)}
                            aria-label={`Edit ${meeting.agenda}`}
                            title="Edit"
                            className="text-indigo-600 transition-opacity hover:opacity-75 disabled:opacity-40 dark:text-indigo-400"
                          >
                            <Pencil className="h-4 w-4" strokeWidth={1.9} />
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleDelete(meeting.id)}
                            aria-label={`Delete ${meeting.agenda}`}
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
              Showing {visibleItems.length} of {filteredItems.length} meetings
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
                {editingId ? "Edit Meeting" : "Add Meeting"}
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
                    Date
                  </label>
                  <input
                    type="date"
                    value={form.meetingDate}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        meetingDate: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Meeting Type
                  </label>
                  <select
                    value={form.meetingType}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        meetingType: e.target.value,
                      }))
                    }
                    className={inputClass}
                  >
                    {MEETING_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                  Agenda
                </label>
                <input
                  type="text"
                  required
                  value={form.agenda}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, agenda: e.target.value }))
                  }
                  placeholder="e.g. Monthly planning & event preparation"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                  Decisions
                </label>
                <textarea
                  rows={2}
                  value={form.decisions}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, decisions: e.target.value }))
                  }
                  placeholder="Key decisions agreed in the meeting..."
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Follow-up Task(s)
                  </label>
                  <input
                    type="text"
                    value={form.followUpTasks}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        followUpTasks: e.target.value,
                      }))
                    }
                    placeholder="e.g. Confirm speakers, prepare poster"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Next Meeting
                  </label>
                  <input
                    type="date"
                    value={form.nextMeeting}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        nextMeeting: e.target.value,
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
                  <span>{editingId ? "Save Changes" : "Add Meeting"}</span>
                </button>
              </div>
            </form>
      </AnimatedModal>
    </div>
  );
}
