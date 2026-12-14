import { useState } from "react";
import {
  AlertCircle,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Download,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useSelector } from "react-redux";
import { exportToCsv } from "../lib/exportCsv";
import {
  collectDirectoryEntries,
  generateUniqueSixDigitId,
  isValidSixDigitId,
  sanitizeSixDigitInput,
} from "../lib/memberDirectory";
import { selectIsAdminOrPresident } from "../store/slices/authSlice";
import { selectCommitteeMembers } from "../store/slices/committeeSlice";
import { selectMembers } from "../store/slices/membersSlice";
import AnimatedModal from "./AnimatedModal";
import ScrollReveal from "./ScrollReveal";

const PAGE_STEP = 10;

const inputClass =
  "w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-black placeholder-gray-400 outline-none transition-colors focus:border-[#010737] focus:bg-gray-50 dark:border-slate-700 dark:bg-[#091723] dark:text-white dark:placeholder-slate-400 dark:focus:border-indigo-400 dark:focus:bg-[#091723]";

const getInitials = (name) => {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

function Avatar({ name, avatarUrl }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (avatarUrl && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        onError={() => setImgFailed(true)}
        className="h-9 w-9 shrink-0 rounded-full border border-gray-200 object-cover dark:border-slate-700"
      />
    );
  }

  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-sky-500/30 bg-sky-500/10 text-xs font-semibold text-sky-700 dark:text-sky-300">
      {getInitials(name)}
    </span>
  );
}

export default function DirectoryPage({
  eyebrow = "CPI ICT CLUB",
  title,
  subtitle,
  sectionLabel,
  countLabel,
  addButtonLabel,
  designationLabel = "Designation",
  designationPlaceholder = "e.g. President",
  designationSuggestions = [],
  idFieldKey,
  idFieldLabel = "ID (6-digit)",
  idFieldPlaceholder = "e.g. 123456",
  extraFieldLabel,
  extraFieldKey,
  extraFieldPlaceholder,
  items,
  status,
  saving,
  error,
  onClearError,
  onCreate,
  onUpdate,
  onDelete,
}) {
  const canManage = useSelector(selectIsAdminOrPresident);
  const allCommitteeMembers = useSelector(selectCommitteeMembers);
  const allMembers = useSelector(selectMembers);
  const allDirectoryEntries = collectDirectoryEntries(
    allCommitteeMembers,
    allMembers
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    name: "",
    clubId: "",
    designation: "",
    email: "",
    phone: "",
    address: "",
    status: "Active",
    avatarUrl: "",
    extraValue: "",
  });

  const normalizedQuery = searchTerm.trim().toLowerCase();
  const filteredItems = items.filter((item) => {
    const matchesStatus =
      statusFilter === "ALL" ||
      String(item.status || "Active").toLowerCase() ===
        statusFilter.toLowerCase();

    if (!matchesStatus) return false;
    if (!normalizedQuery) return true;

    const haystack = [
      item.name,
      idFieldKey ? item[idFieldKey] : "",
      item.designation,
      item.email,
      item.phone,
      item.address,
      extraFieldKey ? item[extraFieldKey] : "",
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
    onClearError?.();
    setForm({
      name: "",
      clubId: idFieldKey ? generateUniqueSixDigitId(allDirectoryEntries) : "",
      designation: "",
      email: "",
      phone: "",
      address: "",
      status: "Active",
      avatarUrl: "",
      extraValue: "",
    });
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    if (!canManage) return;
    setEditingId(item.id);
    setFormError("");
    onClearError?.();
    setForm({
      name: item.name || "",
      clubId: idFieldKey ? item[idFieldKey] || "" : "",
      designation: item.designation || "",
      email: item.email || "",
      phone: item.phone || "",
      address: item.address || "",
      status: item.status || "Active",
      avatarUrl: item.avatarUrl || "",
      extraValue: extraFieldKey ? item[extraFieldKey] || "" : "",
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
    if (!form.name.trim()) return;
    setFormError("");

    const trimmedId = String(form.clubId || "").trim();
    if (idFieldKey) {
      if (!isValidSixDigitId(trimmedId)) {
        setFormError("ID must be exactly 6 digits (e.g. 123456).");
        return;
      }
      const duplicate = allDirectoryEntries.find(
        (entry) => entry.clubId === trimmedId && entry.id !== editingId
      );
      if (duplicate) {
        setFormError(
          `ID ${trimmedId} is already assigned to ${duplicate.name || "another member"}.`
        );
        return;
      }
    }

    const payload = {
      name: form.name,
      designation: form.designation,
      email: form.email,
      phone: form.phone,
      address: form.address,
      status: form.status,
      avatarUrl: form.avatarUrl,
      ...(idFieldKey ? { [idFieldKey]: trimmedId } : {}),
      ...(extraFieldKey ? { [extraFieldKey]: form.extraValue } : {}),
    };

    try {
      if (editingId) {
        await onUpdate({ id: editingId, ...payload });
      } else {
        await onCreate(payload);
      }
      setModalOpen(false);
      setEditingId(null);
    } catch (err) {
      setFormError(typeof err === "string" ? err : "Failed to save record.");
    }
  };

  const handleDelete = async (id) => {
    if (!canManage) return;
    try {
      await onDelete(id);
    } catch {
      // Error surfaced via slice error state
    }
  };

  const handleExportCsv = () => {
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const headers = [
      "Name",
      ...(idFieldKey ? ["ID"] : []),
      designationLabel,
      "Email",
      "Phone",
      "Address",
      "Status",
      ...(extraFieldKey ? [extraFieldLabel || extraFieldKey] : []),
    ];
    const rows = filteredItems.map((item) => [
      item.name,
      ...(idFieldKey ? [item[idFieldKey] || ""] : []),
      item.designation,
      item.email,
      item.phone,
      item.address,
      item.status,
      ...(extraFieldKey ? [item[extraFieldKey] || ""] : []),
    ]);
    exportToCsv(`cpi-ict-${slug}`, headers, rows);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-sky-600 uppercase dark:text-sky-400">
            {eyebrow}
          </p>
          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl dark:text-slate-100">
            {title}
          </h1>
          <p className="mt-0.5 text-xs text-gray-500 sm:text-sm dark:text-slate-400">
            {subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-medium text-gray-700 dark:border-slate-700 dark:bg-[#0d1f30] dark:text-slate-200">
            <span
              className="h-2 w-2 rounded-full bg-emerald-500"
              aria-hidden="true"
            />
            <span>
              {items.length} {countLabel}
            </span>
          </div>

          {canManage && (
            <>
              <button
                type="button"
                disabled={filteredItems.length === 0}
                onClick={handleExportCsv}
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
                <span>{addButtonLabel}</span>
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
            onClick={onClearError}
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
              {sectionLabel}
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
                placeholder="Search name, role, phone..."
                aria-label={`Search ${title}`}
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
              aria-label="Filter by status"
              className="rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs font-medium text-black outline-none transition-colors focus:border-[#010737] dark:border-slate-700 dark:bg-[#091723] dark:text-white dark:focus:border-indigo-400"
            >
              <option value="ALL">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="md:hidden">
          {status === "loading" && items.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-gray-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
                <span>Loading directory from Supabase...</span>
              </span>
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-gray-500 dark:text-slate-400">
              {normalizedQuery || statusFilter !== "ALL"
                ? "No matching records found."
                : `No entries yet. Click "${addButtonLabel}" to add the first record.`}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 p-3.5">
              {visibleItems.map((item, idx) => {
                const isActive =
                  String(item.status || "Active").toLowerCase() === "active";
                return (
                  <article
                    key={item.id}
                    className="rounded-xl border border-gray-200/80 bg-gray-50/60 p-4 dark:border-slate-800 dark:bg-[#091723]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <Avatar
                          key={item.avatarUrl || item.id}
                          name={item.name}
                          avatarUrl={item.avatarUrl}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-gray-900 dark:text-slate-100">
                            {item.name}
                          </p>
                          {idFieldKey && item[idFieldKey] && (
                            <p className="truncate font-mono text-[11px] text-gray-500 dark:text-slate-400">
                              ID: {item[idFieldKey]}
                            </p>
                          )}
                          <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-gray-600 dark:text-slate-300">
                            <Briefcase className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                            <span className="truncate">
                              {item.designation || "-"}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
                            isActive
                              ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "border-gray-300 bg-gray-100 text-gray-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {item.status || "Active"}
                        </span>
                        <span className="text-[11px] text-gray-400 dark:text-slate-500">
                          #{idx + 1}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 space-y-1.5 border-t border-gray-200/70 pt-3 text-xs text-gray-600 dark:border-slate-800 dark:text-slate-300">
                      <div className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                        <span className="truncate">{item.email || "-"}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>{item.phone || "-"}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-400" />
                        <span className="truncate">{item.address || "-"}</span>
                      </div>
                    </div>

                    {(canManage || (extraFieldKey && item[extraFieldKey])) && (
                      <div className="mt-3 flex items-center justify-between border-t border-gray-200/70 pt-2.5 dark:border-slate-800">
                        <span className="text-[11px] text-gray-500 dark:text-slate-400">
                          {extraFieldKey && item[extraFieldKey]
                            ? item[extraFieldKey]
                            : ""}
                        </span>
                        {canManage && (
                          <div className="flex items-center gap-4">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => openEditModal(item)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 transition-opacity hover:opacity-75 disabled:opacity-40 dark:text-indigo-400"
                            >
                              <Pencil className="h-3.5 w-3.5" strokeWidth={1.9} />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleDelete(item.id)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-rose-500 transition-opacity hover:opacity-75 disabled:opacity-40 dark:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.9} />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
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
              <tr className="border-b border-gray-200/80 text-[11px] font-semibold tracking-wider text-gray-500 uppercase dark:border-slate-800 dark:text-slate-400">
                <th className="w-14 px-5 py-3">#</th>
                <th className="min-w-[210px] px-4 py-3">Name</th>
                <th className="min-w-[140px] px-4 py-3">{designationLabel}</th>
                <th className="min-w-[170px] px-4 py-3">Email</th>
                <th className="min-w-[140px] px-4 py-3">Phone</th>
                <th className="min-w-[150px] px-4 py-3">Address</th>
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
                    colSpan={canManage ? 8 : 7}
                    className="px-5 py-10 text-center text-sm text-gray-500 dark:text-slate-400"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
                      <span>Loading directory from Supabase...</span>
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
                      : `No entries yet. Click "${addButtonLabel}" to add the first record.`}
                  </td>
                </tr>
              ) : (
                visibleItems.map((item, idx) => {
                  const isActive =
                    String(item.status || "Active").toLowerCase() === "active";
                  return (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-gray-50/70 dark:hover:bg-slate-800/30"
                    >
                      <td className="px-5 py-3 text-xs font-medium text-gray-500 dark:text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar
                            key={item.avatarUrl || item.id}
                            name={item.name}
                            avatarUrl={item.avatarUrl}
                          />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-gray-900 dark:text-slate-100">
                              {item.name}
                            </p>
                            {idFieldKey && item[idFieldKey] && (
                              <p className="truncate font-mono text-[11px] text-gray-500 dark:text-slate-400">
                                ID: {item[idFieldKey]}
                              </p>
                            )}
                            {extraFieldKey && item[extraFieldKey] && (
                              <p className="truncate text-[11px] text-gray-500 dark:text-slate-400">
                                {item[extraFieldKey]}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-700 dark:text-slate-200">
                        {item.designation || "-"}
                      </td>
                      <td className="px-4 py-3 text-gray-600 dark:text-slate-300">
                        {item.email || "-"}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-600 dark:text-slate-300">
                        {item.phone || "-"}
                      </td>
                      <td className="px-4 py-3 text-gray-600 dark:text-slate-300">
                        {item.address || "-"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
                            isActive
                              ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "border-gray-300 bg-gray-100 text-gray-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {item.status || "Active"}
                        </span>
                      </td>
                      {canManage && (
                        <td className="px-5 py-3">
                          <div className="flex items-center justify-end gap-3">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => openEditModal(item)}
                              aria-label={`Edit ${item.name}`}
                              title="Edit"
                              className="text-indigo-600 transition-opacity hover:opacity-75 disabled:opacity-40 dark:text-indigo-400"
                            >
                              <Pencil className="h-4 w-4" strokeWidth={1.9} />
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleDelete(item.id)}
                              aria-label={`Delete ${item.name}`}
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
                {editingId ? `Edit ${countLabel.slice(0, -1)}` : addButtonLabel}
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
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="e.g. Apon Ahmed"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    {designationLabel}
                  </label>
                  <input
                    type="text"
                    required
                    list={
                      designationSuggestions.length > 0
                        ? "directory-designation-options"
                        : undefined
                    }
                    value={form.designation}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        designation: e.target.value,
                      }))
                    }
                    placeholder={designationPlaceholder}
                    className={inputClass}
                  />
                  {designationSuggestions.length > 0 && (
                    <datalist id="directory-designation-options">
                      {designationSuggestions.map((role) => (
                        <option key={role} value={role} />
                      ))}
                    </datalist>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Email
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, email: e.target.value }))
                    }
                    placeholder="email@example.com"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    placeholder="+880 1700-000000"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Address
                  </label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, address: e.target.value }))
                    }
                    placeholder="e.g. Mirpur, Dhaka"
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
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {idFieldKey && (
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="block text-xs font-medium text-gray-600 dark:text-slate-300">
                        {idFieldLabel}
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            clubId: generateUniqueSixDigitId(allDirectoryEntries),
                          }))
                        }
                        className="text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                      >
                        Auto
                      </button>
                    </div>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      maxLength={6}
                      pattern="\d{6}"
                      value={form.clubId}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          clubId: sanitizeSixDigitInput(e.target.value),
                        }))
                      }
                      placeholder={idFieldPlaceholder}
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                )}

                {extraFieldKey && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                      {extraFieldLabel}
                    </label>
                    <input
                      type="text"
                      value={form.extraValue}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          extraValue: e.target.value,
                        }))
                      }
                      placeholder={extraFieldPlaceholder}
                      className={inputClass}
                    />
                  </div>
                )}

                <div
                  className={
                    idFieldKey && extraFieldKey
                      ? "sm:col-span-2"
                      : idFieldKey || extraFieldKey
                        ? ""
                        : "sm:col-span-2"
                  }
                >
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Photo URL (optional)
                  </label>
                  <input
                    type="url"
                    value={form.avatarUrl}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        avatarUrl: e.target.value,
                      }))
                    }
                    placeholder="https://..."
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
                  <span>{editingId ? "Save Changes" : addButtonLabel}</span>
                </button>
              </div>
            </form>
      </AnimatedModal>
    </div>
  );
}
