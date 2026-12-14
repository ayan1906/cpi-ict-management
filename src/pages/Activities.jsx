import { useState } from "react";
import {
  AlertCircle,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Loader2,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  User,
  X,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import AnimatedModal from "../components/AnimatedModal";
import ScrollReveal from "../components/ScrollReveal";
import { exportToCsv } from "../lib/exportCsv";
import {
  collectDirectoryEntries,
  findDirectoryIdForAssignee,
} from "../lib/memberDirectory";
import {
  clearActivitiesError,
  createActivity,
  deleteActivity,
  editActivity,
  selectActivities,
  selectActivitiesError,
  selectActivitiesSaving,
  selectActivitiesStatus,
} from "../store/slices/activitiesSlice";
import { selectIsAdminOrPresident } from "../store/slices/authSlice";
import { selectCommitteeMembers } from "../store/slices/committeeSlice";
import { selectMembers } from "../store/slices/membersSlice";

const PAGE_STEP = 10;

const inputClass =
  "w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-black placeholder-gray-400 outline-none transition-colors focus:border-[#010737] focus:bg-gray-50 dark:border-slate-700 dark:bg-[#091723] dark:text-white dark:placeholder-slate-400 dark:focus:border-indigo-400 dark:focus:bg-[#091723]";

const STATUS_OPTIONS = [
  { value: "planned", label: "Planned" },
  { value: "active", label: "Active" },
  { value: "ongoing", label: "Ongoing" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const STATUS_STYLES = {
  planned:
    "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  active:
    "border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
  ongoing:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  completed:
    "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  cancelled:
    "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
};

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

export default function Activities() {
  const dispatch = useDispatch();
  const items = useSelector(selectActivities);
  const status = useSelector(selectActivitiesStatus);
  const saving = useSelector(selectActivitiesSaving);
  const error = useSelector(selectActivitiesError);
  const canManage = useSelector(selectIsAdminOrPresident);
  const committeeMembers = useSelector(selectCommitteeMembers);
  const members = useSelector(selectMembers);
  const directoryEntries = collectDirectoryEntries(committeeMembers, members);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    title: "",
    category: "",
    scheduledDate: "",
    actualDate: "",
    responsiblePerson: "",
    status: "planned",
    description: "",
  });

  const normalizedQuery = searchTerm.trim().toLowerCase();
  const filteredItems = items.filter((item) => {
    if (statusFilter !== "ALL" && item.status !== statusFilter) {
      return false;
    }
    if (!normalizedQuery) return true;
    const haystack = [
      item.title,
      item.category,
      item.responsiblePerson,
      item.status,
      item.description,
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

  const activeCount = items.filter(
    (a) => a.status === "active" || a.status === "ongoing"
  ).length;
  const completedCount = items.filter((a) => a.status === "completed").length;

  const openAddModal = () => {
    if (!canManage) return;
    setEditingId(null);
    setFormError("");
    dispatch(clearActivitiesError());
    setForm({
      title: "",
      category: "",
      scheduledDate: "",
      actualDate: "",
      responsiblePerson: "",
      status: "planned",
      description: "",
    });
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    if (!canManage) return;
    setEditingId(item.id);
    setFormError("");
    dispatch(clearActivitiesError());
    setForm({
      title: item.title || "",
      category: item.category || "",
      scheduledDate: item.scheduledDate || "",
      actualDate: item.actualDate || "",
      responsiblePerson: item.responsiblePerson || "",
      status: item.status || "planned",
      description: item.description || "",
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
    if (!form.title.trim()) return;
    setFormError("");

    try {
      if (editingId) {
        await dispatch(editActivity({ id: editingId, ...form })).unwrap();
      } else {
        await dispatch(createActivity(form)).unwrap();
      }
      setModalOpen(false);
      setEditingId(null);
    } catch (err) {
      setFormError(typeof err === "string" ? err : "Failed to save activity.");
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!canManage) return;
    try {
      await dispatch(deleteActivity(id)).unwrap();
    } catch {
      // Error surfaced via slice error state
    }
  };

  const handleExportCsv = () => {
    exportToCsv(
      "cpi-ict-activities",
      [
        "Activity Name",
        "Category",
        "Planned Date",
        "Actual Date",
        "Responsible Person",
        "Status",
        "Description",
      ],
      filteredItems.map((item) => [
        item.title,
        item.category,
        item.scheduledDate || "",
        item.actualDate || "",
        item.responsiblePerson,
        item.status,
        item.description,
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          
          <div>
            <h3 className="text-[#03A6E0] text-xs font-bold">CPI ICT CLUB</h3>
                        <h1 className="text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl dark:text-slate-100">
              Activities
            </h1>
            <p className="text-xs text-gray-500 sm:text-sm dark:text-slate-400">
              {items.length} record(s).{canManage ? " Click a row to edit." : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200/80 bg-white px-3 py-1.5 dark:border-slate-800 dark:bg-[#0d1f30]">
            <CalendarDays className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
            <span>{items.length} Total</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200/80 bg-white px-3 py-1.5 dark:border-slate-800 dark:bg-[#0d1f30]">
            <Clock className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
            <span>{activeCount} Ongoing</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200/80 bg-white px-3 py-1.5 dark:border-slate-800 dark:bg-[#0d1f30]">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>{completedCount} Completed</span>
          </span>
        </div>
      </div>

      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          {canManage && (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 rounded-lg border border-transparent bg-[#010737] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#020c54] dark:border-slate-700/70"
            >
              <Plus className="h-4 w-4" strokeWidth={2} />
              <span>Add new</span>
            </button>
          )}

          <div className="relative w-full max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400 dark:text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setVisibleCount(PAGE_STEP);
              }}
              placeholder="Search activities..."
              aria-label="Search activities"
              className="w-full rounded-lg border border-gray-200 bg-white py-2 pr-8 pl-9 text-xs text-black placeholder-gray-400 outline-none transition-colors focus:border-[#010737] dark:border-slate-700 dark:bg-[#0d1f30] dark:text-white dark:placeholder-slate-400 dark:focus:border-indigo-400"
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
            aria-label="Filter by activity status"
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-black outline-none transition-colors focus:border-[#010737] dark:border-slate-700 dark:bg-[#0d1f30] dark:text-white dark:focus:border-indigo-400"
          >
            <option value="ALL">All Status</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {canManage && (
          <button
            type="button"
            disabled={filteredItems.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-[#0d1f30] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download
              className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
              strokeWidth={2}
            />
            <span>Export CSV</span>
          </button>
        )}
      </section>

      {error && !modalOpen && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-rose-300/70 bg-rose-50 px-4 py-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            onClick={() => dispatch(clearActivitiesError())}
            aria-label="Dismiss error"
            className="opacity-75 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <ScrollReveal>
        <section className="overflow-hidden rounded-xl border border-gray-200/80 bg-white dark:border-slate-800 dark:bg-[#0d1f30]">
        <div className="md:hidden">
          {status === "loading" && items.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-gray-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
                <span>Loading activities from Supabase...</span>
              </span>
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-gray-500 dark:text-slate-400">
              {normalizedQuery || statusFilter !== "ALL"
                ? "No matching activities found."
                : 'No records yet. Press "Add new".'}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 p-3.5">
              {visibleItems.map((item, idx) => {
                const leadId = findDirectoryIdForAssignee(
                  item.responsiblePerson,
                  directoryEntries
                );
                return (
                <article
                  key={item.id}
                  onClick={canManage ? () => openEditModal(item) : undefined}
                  className={`rounded-xl border border-gray-200/80 bg-gray-50/60 p-4 transition-colors dark:border-slate-800 dark:bg-[#091723] ${
                    canManage
                      ? "cursor-pointer hover:border-gray-300 dark:hover:border-slate-700"
                      : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-medium text-gray-400 dark:text-slate-500">
                          #{idx + 1}
                        </span>
                        <h3 className="truncate text-sm font-semibold text-gray-900 dark:text-slate-100">
                          {item.title}
                        </h3>
                      </div>
                      {item.description && (
                        <p className="mt-1 line-clamp-2 text-xs text-gray-500 dark:text-slate-400">
                          {item.description}
                        </p>
                      )}
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-[10px] font-medium capitalize ${
                        STATUS_STYLES[item.status] || STATUS_STYLES.planned
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5 border-t border-gray-200/70 pt-3 text-xs text-gray-600 dark:border-slate-800 dark:text-slate-300">
                    <div className="flex items-center gap-2">
                      <Tag className="h-3.5 w-3.5 shrink-0 text-violet-600 dark:text-violet-400" />
                      <span>Category: {item.category || "-"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                      <span>
                        Planned: {formatDate(item.scheduledDate)} · Actual:{" "}
                        {formatDate(item.actualDate)}
                      </span>
                    </div>
                    <div className="flex items-start gap-2">
                      <User className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <div className="min-w-0">
                        <p className="truncate">
                          Lead: {item.responsiblePerson || "-"}
                        </p>
                        {leadId && (
                          <p className="font-mono text-[11px] text-gray-500 dark:text-slate-400">
                            ID: {leadId}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {canManage && (
                    <div className="mt-3 flex items-center justify-end gap-4 border-t border-gray-200/70 pt-2.5 dark:border-slate-800">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditModal(item);
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 transition-opacity hover:opacity-75 disabled:opacity-40 dark:text-indigo-400"
                      >
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.9} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={(e) => handleDelete(e, item.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-rose-500 transition-opacity hover:opacity-75 disabled:opacity-40 dark:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.9} />
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </article>
                );
              })}
            </div>
          )}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200/80 text-xs font-semibold text-gray-500 dark:border-slate-800 dark:text-slate-400">
                <th className="w-12 px-4 py-3.5">#</th>
                <th className="min-w-[190px] px-4 py-3.5">Activity Name</th>
                <th className="min-w-[130px] px-4 py-3.5">Category</th>
                <th className="min-w-[130px] px-4 py-3.5">Planned Date</th>
                <th className="min-w-[130px] px-4 py-3.5">Actual Date</th>
                <th className="min-w-[160px] px-4 py-3.5">
                  Responsible Person
                </th>
                <th className="w-28 px-4 py-3.5">Status</th>
                {canManage && (
                  <th className="w-24 px-4 py-3.5 text-right">Action</th>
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
                      <span>Loading activities from Supabase...</span>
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
                      ? "No matching activities found."
                      : canManage
                        ? 'No records yet. Press "Add new".'
                        : "No records yet."}
                  </td>
                </tr>
              ) : (
                visibleItems.map((item, idx) => {
                  const leadId = findDirectoryIdForAssignee(
                    item.responsiblePerson,
                    directoryEntries
                  );
                  return (
                  <tr
                    key={item.id}
                    onClick={canManage ? () => openEditModal(item) : undefined}
                    className={`transition-colors hover:bg-gray-50/70 dark:hover:bg-slate-800/30 ${
                      canManage ? "cursor-pointer" : ""
                    }`}
                  >
                    <td className="px-4 py-3.5 text-xs font-medium text-gray-500 dark:text-slate-400">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-gray-900 dark:text-slate-100">
                        {item.title}
                      </p>
                      {item.description && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-gray-500 dark:text-slate-400">
                          {item.description}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-gray-600 dark:text-slate-300">
                      {item.category || "-"}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-gray-600 dark:text-slate-300">
                      {formatDate(item.scheduledDate)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-gray-600 dark:text-slate-300">
                      {formatDate(item.actualDate)}
                    </td>
                    <td className="px-4 py-3.5 text-gray-600 dark:text-slate-300">
                      <p className="font-medium text-gray-800 dark:text-slate-200">
                        {item.responsiblePerson || "-"}
                      </p>
                      {leadId && (
                        <p className="font-mono text-[11px] text-gray-500 dark:text-slate-400">
                          ID: {leadId}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                          STATUS_STYLES[item.status] || STATUS_STYLES.planned
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    {canManage && (
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-3">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditModal(item);
                            }}
                            aria-label={`Edit ${item.title}`}
                            title="Edit"
                            className="text-indigo-600 transition-opacity hover:opacity-75 disabled:opacity-40 dark:text-indigo-400"
                          >
                            <Pencil className="h-4 w-4" strokeWidth={1.9} />
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={(e) => handleDelete(e, item.id)}
                            aria-label={`Delete ${item.title}`}
                            title="Delete"
                            className="text-rose-500 transition-opacity hover:opacity-75 disabled:opacity-40 dark:text-rose-400"
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.9} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {filteredItems.length > PAGE_STEP && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200/80 px-5 py-3 dark:border-slate-800">
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Showing {visibleItems.length} of {filteredItems.length} activities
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
                {editingId ? "Edit Activity" : "Add Activity"}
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
                    Activity Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="e.g. Web Dev Workshop"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Category
                  </label>
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, category: e.target.value }))
                    }
                    placeholder="e.g. Workshop, Seminar"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Planned Date
                  </label>
                  <input
                    type="date"
                    value={form.scheduledDate}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        scheduledDate: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Actual Date
                  </label>
                  <input
                    type="date"
                    value={form.actualDate}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        actualDate: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Responsible Person
                  </label>
                  <input
                    type="text"
                    list="activity-lead-options"
                    value={form.responsiblePerson}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        responsiblePerson: e.target.value,
                      }))
                    }
                    placeholder="e.g. General Secretary"
                    className={inputClass}
                  />
                  <datalist id="activity-lead-options">
                    {directoryEntries
                      .filter((entry) => entry.name)
                      .map((entry) => (
                        <option key={`${entry.group}-${entry.id}`} value={entry.name}>
                          {[entry.designation, entry.clubId ? `ID: ${entry.clubId}` : ""]
                            .filter(Boolean)
                            .join(" · ")}
                        </option>
                      ))}
                  </datalist>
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
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                  Description (optional)
                </label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Short notes about the activity..."
                  className={inputClass}
                />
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
                  <span>{editingId ? "Save Changes" : "Add Activity"}</span>
                </button>
              </div>
            </form>
      </AnimatedModal>
    </div>
  );
}
