import { useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  GraduationCap,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  User,
  X,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import AnimatedModal from "../components/AnimatedModal";
import ScrollReveal from "../components/ScrollReveal";
import { exportToCsv } from "../lib/exportCsv";
import { selectIsAdminOrPresident } from "../store/slices/authSlice";
import {
  clearCoursesError,
  createCourse,
  deleteCourse,
  editCourse,
  selectCourses,
  selectCoursesError,
  selectCoursesSaving,
  selectCoursesStatus,
} from "../store/slices/coursesSlice";
import { selectTrainers } from "../store/slices/trainersSlice";

const PAGE_STEP = 10;

const inputClass =
  "w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-black placeholder-gray-400 outline-none transition-colors focus:border-[#010737] focus:bg-gray-50 dark:border-slate-700 dark:bg-[#091723] dark:text-white dark:placeholder-slate-400 dark:focus:border-indigo-400 dark:focus:bg-[#091723]";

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

export default function Courses() {
  const dispatch = useDispatch();
  const items = useSelector(selectCourses);
  const trainers = useSelector(selectTrainers);
  const status = useSelector(selectCoursesStatus);
  const saving = useSelector(selectCoursesSaving);
  const error = useSelector(selectCoursesError);
  const canManage = useSelector(selectIsAdminOrPresident);

  const [searchTerm, setSearchTerm] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    courseName: "",
    trainer: "",
    targetSemester: "",
    startDate: "",
    endDate: "",
    schedule: "",
    fee: "",
  });

  const normalizedQuery = searchTerm.trim().toLowerCase();
  const filteredItems = items.filter((item) => {
    if (!normalizedQuery) return true;
    const haystack = [
      item.courseName,
      item.trainer,
      item.targetSemester,
      item.schedule,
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
    dispatch(clearCoursesError());
    setForm({
      courseName: "",
      trainer: "",
      targetSemester: "",
      startDate: "",
      endDate: "",
      schedule: "",
      fee: "",
    });
    setModalOpen(true);
  };

  const openEditModal = (course) => {
    if (!canManage) return;
    setEditingId(course.id);
    setFormError("");
    dispatch(clearCoursesError());
    setForm({
      courseName: course.courseName || "",
      trainer: course.trainer || "",
      targetSemester: course.targetSemester || "",
      startDate: course.startDate || "",
      endDate: course.endDate || "",
      schedule: course.schedule || "",
      fee: course.fee ? String(course.fee) : "",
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
    if (!form.courseName.trim()) return;
    setFormError("");

    try {
      if (editingId) {
        await dispatch(editCourse({ id: editingId, ...form })).unwrap();
      } else {
        await dispatch(createCourse(form)).unwrap();
      }
      setModalOpen(false);
      setEditingId(null);
    } catch (err) {
      setFormError(typeof err === "string" ? err : "Failed to save course.");
    }
  };

  const handleDelete = async (id) => {
    if (!canManage) return;
    try {
      await dispatch(deleteCourse(id)).unwrap();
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
            Course Directory
          </h1>
          <p className="mt-0.5 text-xs text-gray-500 sm:text-sm dark:text-slate-400">
            Manage training courses, trainers, and schedules of CPI ICT Club
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-medium text-gray-700 dark:border-slate-700 dark:bg-[#0d1f30] dark:text-slate-200">
            <span
              className="h-2 w-2 rounded-full bg-emerald-500"
              aria-hidden="true"
            />
            <span>{items.length} Courses</span>
          </div>

          {canManage && (
            <>
              <button
                type="button"
                disabled={filteredItems.length === 0}
                onClick={() =>
                  exportToCsv(
                    "cpi-ict-courses",
                    [
                      "Course Name",
                      "Trainer",
                      "Target Semester",
                      "Start Date",
                      "End Date",
                      "Schedule",
                      "Fee (BDT)",
                    ],
                    filteredItems.map((c) => [
                      c.courseName,
                      c.trainer,
                      c.targetSemester,
                      c.startDate || "",
                      c.endDate || "",
                      c.schedule,
                      c.fee,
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
                <span>Add Course</span>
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
            onClick={() => dispatch(clearCoursesError())}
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
              All Courses
            </h2>
            {normalizedQuery && (
              <span className="text-xs text-gray-500 dark:text-slate-400">
                ({filteredItems.length} found)
              </span>
            )}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400 dark:text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setVisibleCount(PAGE_STEP);
              }}
              placeholder="Search course, trainer, semester..."
              aria-label="Search courses"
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
        </div>

        <div className="md:hidden">
          {status === "loading" && items.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-gray-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
                <span>Loading courses from Supabase...</span>
              </span>
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-gray-500 dark:text-slate-400">
              {normalizedQuery
                ? "No matching courses found."
                : 'No courses yet. Click "Add Course" to create one.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 p-3.5">
              {visibleItems.map((course, idx) => (
                <article
                  key={course.id}
                  className="rounded-xl border border-gray-200/80 bg-gray-50/60 p-4 dark:border-slate-800 dark:bg-[#091723]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-medium text-gray-400 dark:text-slate-500">
                          #{idx + 1}
                        </span>
                        <h3 className="truncate text-sm font-semibold text-gray-900 dark:text-slate-100">
                          {course.courseName}
                        </h3>
                      </div>
                    </div>

                    {course.targetSemester && (
                      <span className="inline-flex shrink-0 items-center rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                        {course.targetSemester}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 space-y-1.5 border-t border-gray-200/70 pt-3 text-xs text-gray-600 dark:border-slate-800 dark:text-slate-300">
                    <div className="flex items-center gap-2">
                      <User className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>Trainer: {course.trainer || "-"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                      <span>
                        {formatDate(course.startDate)} →{" "}
                        {formatDate(course.endDate)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-400" />
                      <span>Schedule: {course.schedule || "-"}</span>
                    </div>
                    {course.fee > 0 && (
                      <div className="flex items-center gap-2">
                        <BookOpen className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                        <span>Fee: ৳{course.fee.toLocaleString("en-US")}</span>
                      </div>
                    )}
                  </div>

                  {canManage && (
                    <div className="mt-3 flex items-center justify-end gap-4 border-t border-gray-200/70 pt-2.5 dark:border-slate-800">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => openEditModal(course)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 transition-opacity hover:opacity-75 disabled:opacity-40 dark:text-indigo-400"
                      >
                        <Pencil className="h-3.5 w-3.5" strokeWidth={1.9} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleDelete(course.id)}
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
                <th className="min-w-[190px] px-4 py-3">Course Name</th>
                <th className="min-w-[150px] px-4 py-3">Trainer</th>
                <th className="min-w-[140px] px-4 py-3">Target Semester</th>
                <th className="min-w-[125px] px-4 py-3">Start Date</th>
                <th className="min-w-[125px] px-4 py-3">End Date</th>
                <th className="min-w-[165px] px-4 py-3">Schedule</th>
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
                      <span>Loading courses from Supabase...</span>
                    </span>
                  </td>
                </tr>
              ) : visibleItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManage ? 8 : 7}
                    className="px-5 py-10 text-center text-sm text-gray-500 dark:text-slate-400"
                  >
                    {normalizedQuery
                      ? "No matching courses found."
                      : canManage
                        ? 'No courses yet. Click "Add Course" to create one.'
                        : "No courses yet."}
                  </td>
                </tr>
              ) : (
                visibleItems.map((course, idx) => (
                  <tr
                    key={course.id}
                    className="transition-colors hover:bg-gray-50/70 dark:hover:bg-slate-800/30"
                  >
                    <td className="px-5 py-3 text-xs font-medium text-gray-500 dark:text-slate-400">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900 dark:text-slate-100">
                        {course.courseName}
                      </p>
                      {course.fee > 0 && (
                        <p className="text-[11px] text-gray-500 dark:text-slate-400">
                          Fee: ৳{course.fee.toLocaleString("en-US")}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-700 dark:text-slate-200">
                      {course.trainer || "-"}
                    </td>
                    <td className="px-4 py-3">
                      {course.targetSemester ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-medium text-sky-700 dark:text-sky-300">
                          <GraduationCap className="h-3 w-3" />
                          <span>{course.targetSemester}</span>
                        </span>
                      ) : (
                        <span className="text-gray-500 dark:text-slate-400">
                          -
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-gray-600 dark:text-slate-300">
                      {formatDate(course.startDate)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-gray-600 dark:text-slate-300">
                      {formatDate(course.endDate)}
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-slate-300">
                      {course.schedule || "-"}
                    </td>
                    {canManage && (
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-3">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => openEditModal(course)}
                            aria-label={`Edit ${course.courseName}`}
                            title="Edit"
                            className="text-indigo-600 transition-opacity hover:opacity-75 disabled:opacity-40 dark:text-indigo-400"
                          >
                            <Pencil className="h-4 w-4" strokeWidth={1.9} />
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleDelete(course.id)}
                            aria-label={`Delete ${course.courseName}`}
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
              Showing {visibleItems.length} of {filteredItems.length} courses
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
                {editingId ? "Edit Course" : "Add Course"}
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
                    Course Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.courseName}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        courseName: e.target.value,
                      }))
                    }
                    placeholder="e.g. Web Development Bootcamp"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Trainer
                  </label>
                  <input
                    type="text"
                    list="course-trainer-options"
                    value={form.trainer}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, trainer: e.target.value }))
                    }
                    placeholder="e.g. Tanvir Ahmed"
                    className={inputClass}
                  />
                  <datalist id="course-trainer-options">
                    {trainers
                      .filter((t) => t.name)
                      .map((t) => (
                        <option key={t.id} value={t.name}>
                          {[t.specialty, t.trainerType]
                            .filter(Boolean)
                            .join(" · ")}
                        </option>
                      ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Target Semester
                  </label>
                  <input
                    type="text"
                    value={form.targetSemester}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        targetSemester: e.target.value,
                      }))
                    }
                    placeholder="e.g. 1st - 4th Semester"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Course Fee (BDT, optional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.fee}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, fee: e.target.value }))
                    }
                    placeholder="e.g. 500"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={form.startDate}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        startDate: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={form.endDate}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, endDate: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                  Schedule
                </label>
                <input
                  type="text"
                  value={form.schedule}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, schedule: e.target.value }))
                  }
                  placeholder="e.g. Sun & Tue · 3:00 PM - 5:00 PM"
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
                  <span>{editingId ? "Save Changes" : "Add Course"}</span>
                </button>
              </div>
            </form>
      </AnimatedModal>
    </div>
  );
}
