import { useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Building2,
  ChevronDown,
  ChevronUp,
  Download,
  GraduationCap,
  Loader2,
  Mail,
  Pencil,
  Phone,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import AnimatedModal from "../components/AnimatedModal";
import ScrollReveal from "../components/ScrollReveal";
import { exportToCsv } from "../lib/exportCsv";
import { selectIsAdminOrPresident } from "../store/slices/authSlice";
import { selectCourses } from "../store/slices/coursesSlice";
import {
  clearTrainersError,
  createTrainer,
  deleteTrainer,
  editTrainer,
  selectTrainers,
  selectTrainersError,
  selectTrainersSaving,
  selectTrainersStatus,
} from "../store/slices/trainersSlice";

const PAGE_STEP = 10;

const inputClass =
  "w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-black placeholder-gray-400 outline-none transition-colors focus:border-[#010737] focus:bg-gray-50 dark:border-slate-700 dark:bg-[#091723] dark:text-white dark:placeholder-slate-400 dark:focus:border-indigo-400 dark:focus:bg-[#091723]";

const TRAINER_TYPES = ["Internal", "Alumni", "Guest", "Industry"];
const STATUS_OPTIONS = ["Active", "On Leave", "Inactive"];

const SPECIALTY_SUGGESTIONS = [
  "Web Development",
  "Competitive Programming",
  "UI/UX Design",
  "Python & AI",
  "Networking & Cybersecurity",
  "Graphics & Media",
  "IoT & Robotics",
  "Database & Backend",
];

const STATUS_STYLES = {
  Active:
    "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  "On Leave":
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  Inactive:
    "border-gray-300 bg-gray-100 text-gray-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
};

const TYPE_STYLES = {
  Internal: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  Alumni:
    "border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
  Guest:
    "border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300",
  Industry:
    "border-teal-500/30 bg-teal-500/10 text-teal-700 dark:text-teal-300",
};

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
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-indigo-500/30 bg-indigo-500/10 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
      {getInitials(name)}
    </span>
  );
}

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

export default function Trainers() {
  const dispatch = useDispatch();
  const items = useSelector(selectTrainers);
  const courses = useSelector(selectCourses);
  const status = useSelector(selectTrainersStatus);
  const saving = useSelector(selectTrainersSaving);
  const error = useSelector(selectTrainersError);
  const canManage = useSelector(selectIsAdminOrPresident);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    name: "",
    specialty: "",
    trainerType: "Internal",
    organization: "",
    email: "",
    phone: "",
    status: "Active",
    avatarUrl: "",
    bio: "",
  });

  const coursesByTrainer = useMemo(() => {
    const map = new Map();
    for (const course of courses) {
      const key = String(course.trainer || "")
        .trim()
        .toLowerCase();
      if (!key) continue;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(course.courseName);
    }
    return map;
  }, [courses]);

  const normalizedQuery = searchTerm.trim().toLowerCase();
  const filteredItems = items.filter((item) => {
    if (statusFilter !== "ALL" && item.status !== statusFilter) {
      return false;
    }
    if (typeFilter !== "ALL" && item.trainerType !== typeFilter) {
      return false;
    }
    if (!normalizedQuery) return true;
    const haystack = [
      item.name,
      item.specialty,
      item.trainerType,
      item.organization,
      item.email,
      item.phone,
      item.bio,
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

  const activeCount = items.filter((t) => t.status === "Active").length;
  const externalCount = items.filter((t) => t.trainerType !== "Internal").length;
  const assignedCoursesCount = items.reduce((sum, t) => {
    const list =
      coursesByTrainer.get(String(t.name || "").trim().toLowerCase()) || [];
    return sum + list.length;
  }, 0);

  const openAddModal = () => {
    if (!canManage) return;
    setEditingId(null);
    setFormError("");
    dispatch(clearTrainersError());
    setForm({
      name: "",
      specialty: "",
      trainerType: "Internal",
      organization: "",
      email: "",
      phone: "",
      status: "Active",
      avatarUrl: "",
      bio: "",
    });
    setModalOpen(true);
  };

  const openEditModal = (trainer) => {
    if (!canManage) return;
    setEditingId(trainer.id);
    setFormError("");
    dispatch(clearTrainersError());
    setForm({
      name: trainer.name || "",
      specialty: trainer.specialty || "",
      trainerType: trainer.trainerType || "Internal",
      organization: trainer.organization || "",
      email: trainer.email || "",
      phone: trainer.phone || "",
      status: trainer.status || "Active",
      avatarUrl: trainer.avatarUrl || "",
      bio: trainer.bio || "",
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

    try {
      if (editingId) {
        await dispatch(editTrainer({ id: editingId, ...form })).unwrap();
      } else {
        await dispatch(createTrainer(form)).unwrap();
      }
      setModalOpen(false);
      setEditingId(null);
    } catch (err) {
      setFormError(typeof err === "string" ? err : "Failed to save trainer.");
    }
  };

  const handleDelete = async (id) => {
    if (!canManage) return;
    try {
      await dispatch(deleteTrainer(id)).unwrap();
    } catch {
      // Error surfaced via slice error state
    }
  };

  const summaryCards = [
    {
      label: "Total Trainers",
      value: items.length,
      icon: Users,
      iconColor: "text-blue-600 dark:text-blue-400",
    },
    {
      label: "Active Trainers",
      value: activeCount,
      icon: UserCheck,
      iconColor: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Assigned Courses",
      value: assignedCoursesCount,
      icon: BookOpen,
      iconColor: "text-indigo-600 dark:text-indigo-400",
    },
    {
      label: "Alumni & Guest",
      value: externalCount,
      icon: GraduationCap,
      iconColor: "text-violet-600 dark:text-violet-400",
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
            Trainer Directory
          </h1>
          <p className="mt-0.5 text-xs text-gray-500 sm:text-sm dark:text-slate-400">
            Manage instructors, mentors, and guest speakers for club courses
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-medium text-gray-700 dark:border-slate-700 dark:bg-[#0d1f30] dark:text-slate-200">
            <span
              className="h-2 w-2 rounded-full bg-emerald-500"
              aria-hidden="true"
            />
            <span>{items.length} Trainers</span>
          </div>

          {canManage && (
            <>
              <button
                type="button"
                disabled={filteredItems.length === 0}
                onClick={() =>
                  exportToCsv(
                    "cpi-ict-trainers",
                    [
                      "Name",
                      "Specialty",
                      "Type",
                      "Organization",
                      "Email",
                      "Phone",
                      "Status",
                      "Bio",
                    ],
                    filteredItems.map((t) => [
                      t.name,
                      t.specialty,
                      t.trainerType,
                      t.organization,
                      t.email,
                      t.phone,
                      t.status,
                      t.bio,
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
                <span>Add Trainer</span>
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
            onClick={() => dispatch(clearTrainersError())}
            aria-label="Dismiss error"
            className="opacity-75 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {summaryCards.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </section>

      <ScrollReveal>
        <section className="overflow-hidden rounded-xl border border-gray-200/80 bg-white dark:border-slate-800 dark:bg-[#0d1f30]">
          <div className="flex flex-col gap-3 border-b border-gray-200/80 px-5 py-3.5 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-gray-900 dark:text-slate-100">
                All Trainers
              </h2>
              {(normalizedQuery ||
                statusFilter !== "ALL" ||
                typeFilter !== "ALL") && (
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
                  placeholder="Search name, specialty, email..."
                  aria-label="Search trainers"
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
                aria-label="Filter by trainer type"
                className="rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs font-medium text-black outline-none transition-colors focus:border-[#010737] dark:border-slate-700 dark:bg-[#091723] dark:text-white dark:focus:border-indigo-400"
              >
                <option value="ALL">All Types</option>
                {TRAINER_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>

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
                  <span>Loading trainers from Supabase...</span>
                </span>
              </div>
            ) : visibleItems.length === 0 ? (
              <div className="px-4 py-10 text-center text-sm text-gray-500 dark:text-slate-400">
                {normalizedQuery ||
                statusFilter !== "ALL" ||
                typeFilter !== "ALL"
                  ? "No matching trainers found."
                  : canManage
                    ? 'No trainers yet. Click "Add Trainer" to register one.'
                    : "No trainers recorded yet."}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 p-3.5">
                {visibleItems.map((trainer, idx) => {
                  const linkedCourses =
                    coursesByTrainer.get(
                      String(trainer.name || "").trim().toLowerCase()
                    ) || [];
                  return (
                    <article
                      key={trainer.id}
                      className="rounded-xl border border-gray-200/80 bg-gray-50/60 p-4 dark:border-slate-800 dark:bg-[#091723]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar
                            key={trainer.avatarUrl || trainer.id}
                            name={trainer.name}
                            avatarUrl={trainer.avatarUrl}
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-gray-900 dark:text-slate-100">
                              {trainer.name}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-gray-600 dark:text-slate-300">
                              <Sparkles className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                              <span className="truncate">
                                {trainer.specialty || "General ICT"}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
                              STATUS_STYLES[trainer.status] ||
                              STATUS_STYLES.Active
                            }`}
                          >
                            {trainer.status || "Active"}
                          </span>
                          <span className="text-[11px] text-gray-400 dark:text-slate-500">
                            #{idx + 1}
                          </span>
                        </div>
                      </div>

                      <div className="mt-3 space-y-1.5 border-t border-gray-200/70 pt-3 text-xs text-gray-600 dark:border-slate-800 dark:text-slate-300">
                        <div className="flex items-center gap-2">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                          <span className="truncate">
                            {trainer.trainerType}
                            {trainer.organization
                              ? ` · ${trainer.organization}`
                              : ""}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Mail className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                          <span className="truncate">
                            {trainer.email || "-"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Phone className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          <span>{trainer.phone || "-"}</span>
                        </div>
                        {linkedCourses.length > 0 && (
                          <div className="flex items-center gap-2">
                            <BookOpen className="h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-400" />
                            <span className="truncate">
                              Courses: {linkedCourses.join(", ")}
                            </span>
                          </div>
                        )}
                      </div>

                      {canManage && (
                        <div className="mt-3 flex items-center justify-end gap-4 border-t border-gray-200/70 pt-2.5 dark:border-slate-800">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => openEditModal(trainer)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 transition-opacity hover:opacity-75 disabled:opacity-40 dark:text-indigo-400"
                          >
                            <Pencil className="h-3.5 w-3.5" strokeWidth={1.9} />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleDelete(trainer.id)}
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
                <tr className="border-b border-gray-200/80 text-[11px] font-semibold tracking-wider text-gray-500 uppercase dark:border-slate-800 dark:text-slate-400">
                  <th className="w-14 px-5 py-3">#</th>
                  <th className="min-w-[210px] px-4 py-3">Trainer</th>
                  <th className="min-w-[160px] px-4 py-3">Specialty</th>
                  <th className="w-28 px-4 py-3">Type</th>
                  <th className="min-w-[170px] px-4 py-3">Contact</th>
                  <th className="min-w-[130px] px-4 py-3">Courses</th>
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
                        <span>Loading trainers from Supabase...</span>
                      </span>
                    </td>
                  </tr>
                ) : visibleItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={canManage ? 8 : 7}
                      className="px-5 py-10 text-center text-sm text-gray-500 dark:text-slate-400"
                    >
                      {normalizedQuery ||
                      statusFilter !== "ALL" ||
                      typeFilter !== "ALL"
                        ? "No matching trainers found."
                        : canManage
                          ? 'No trainers yet. Click "Add Trainer" to register one.'
                          : "No trainers recorded yet."}
                    </td>
                  </tr>
                ) : (
                  visibleItems.map((trainer, idx) => {
                    const linkedCourses =
                      coursesByTrainer.get(
                        String(trainer.name || "").trim().toLowerCase()
                      ) || [];
                    return (
                      <tr
                        key={trainer.id}
                        className="transition-colors hover:bg-gray-50/70 dark:hover:bg-slate-800/30"
                      >
                        <td className="px-5 py-3 text-xs font-medium text-gray-500 dark:text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar
                              key={trainer.avatarUrl || trainer.id}
                              name={trainer.name}
                              avatarUrl={trainer.avatarUrl}
                            />
                            <div className="min-w-0">
                              <p className="truncate font-medium text-gray-900 dark:text-slate-100">
                                {trainer.name}
                              </p>
                              {trainer.organization && (
                                <p className="truncate text-[11px] text-gray-500 dark:text-slate-400">
                                  {trainer.organization}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-slate-200">
                          <p className="font-medium">
                            {trainer.specialty || "-"}
                          </p>
                          {trainer.bio && (
                            <p className="mt-0.5 line-clamp-1 text-xs text-gray-500 dark:text-slate-400">
                              {trainer.bio}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
                              TYPE_STYLES[trainer.trainerType] ||
                              TYPE_STYLES.Internal
                            }`}
                          >
                            {trainer.trainerType || "Internal"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-600 dark:text-slate-300">
                          <p className="truncate">{trainer.email || "-"}</p>
                          {trainer.phone && (
                            <p className="mt-0.5 text-[11px] text-gray-500 dark:text-slate-400">
                              {trainer.phone}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {linkedCourses.length > 0 ? (
                            <span
                              title={linkedCourses.join(", ")}
                              className="inline-flex items-center gap-1 rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-medium text-sky-700 dark:text-sky-300"
                            >
                              <BookOpen className="h-3 w-3" />
                              <span>
                                {linkedCourses.length} course
                                {linkedCourses.length > 1 ? "s" : ""}
                              </span>
                            </span>
                          ) : (
                            <span className="text-xs text-gray-400 dark:text-slate-500">
                              Unassigned
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
                              STATUS_STYLES[trainer.status] ||
                              STATUS_STYLES.Active
                            }`}
                          >
                            {trainer.status || "Active"}
                          </span>
                        </td>
                        {canManage && (
                          <td className="px-5 py-3">
                            <div className="flex items-center justify-end gap-3">
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => openEditModal(trainer)}
                                aria-label={`Edit ${trainer.name}`}
                                title="Edit"
                                className="text-indigo-600 transition-opacity hover:opacity-75 disabled:opacity-40 dark:text-indigo-400"
                              >
                                <Pencil className="h-4 w-4" strokeWidth={1.9} />
                              </button>
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => handleDelete(trainer.id)}
                                aria-label={`Delete ${trainer.name}`}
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
                Showing {visibleItems.length} of {filteredItems.length} trainers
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
            {editingId ? "Edit Trainer" : "Add Trainer"}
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
                placeholder="e.g. Tanvir Ahmed"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                Specialty / Track
              </label>
              <input
                type="text"
                required
                list="trainer-specialty-options"
                value={form.specialty}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, specialty: e.target.value }))
                }
                placeholder="e.g. Web Development"
                className={inputClass}
              />
              <datalist id="trainer-specialty-options">
                {SPECIALTY_SUGGESTIONS.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                Trainer Type
              </label>
              <select
                value={form.trainerType}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, trainerType: e.target.value }))
                }
                className={inputClass}
              >
                {TRAINER_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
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
                placeholder="trainer@example.com"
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
                Organization / Batch (optional)
              </label>
              <input
                type="text"
                value={form.organization}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, organization: e.target.value }))
                }
                placeholder="e.g. CPI ICT Club / Alumni"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                Photo URL (optional)
              </label>
              <input
                type="url"
                value={form.avatarUrl}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, avatarUrl: e.target.value }))
                }
                placeholder="https://..."
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
              Bio / Notes (optional)
            </label>
            <textarea
              rows={2}
              value={form.bio}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, bio: e.target.value }))
              }
              placeholder="Skills, mentoring schedule, or experience..."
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
              <span>{editingId ? "Save Changes" : "Add Trainer"}</span>
            </button>
          </div>
        </form>
      </AnimatedModal>
    </div>
  );
}
