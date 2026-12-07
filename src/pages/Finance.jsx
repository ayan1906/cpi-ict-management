import { useState } from "react";
import {
  AlertCircle,
  Banknote,
  Calendar,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Download,
  Link2,
  Loader2,
  Pencil,
  Plus,
  Scale,
  Search,
  Tag,
  Trash2,
  User,
  Wallet,
  X,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import AnimatedModal from "../components/AnimatedModal";
import ScrollReveal from "../components/ScrollReveal";
import { exportToCsv } from "../lib/exportCsv";
import { selectFinanceLedger } from "../store/selectors/dashboardSelectors";
import { selectIsAdminOrPresident } from "../store/slices/authSlice";
import {
  deleteCourseFee,
  editCourseFee,
  selectCourseFeesError,
  selectCourseFeesSaving,
  selectCourseFeesStatus,
} from "../store/slices/courseFeesSlice";
import {
  deleteDonorInDb,
  selectDonationsError,
  selectDonationsSaving,
  selectDonationsStatus,
  updateDonorInDb,
} from "../store/slices/donationsSlice";
import {
  clearFinanceError,
  createExpenseInDb,
  createIncomeInDb,
  deleteExpenseInDb,
  deleteIncomeInDb,
  editExpenseInDb,
  editIncomeInDb,
  selectFinanceError,
  selectFinanceSaving,
  selectFinanceStatus,
} from "../store/slices/financeSlice";

const PAGE_STEP = 10;

const inputClass =
  "w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-black placeholder-gray-400 outline-none transition-colors focus:border-[#010737] focus:bg-gray-50 dark:border-slate-700 dark:bg-[#091723] dark:text-white dark:placeholder-slate-400 dark:focus:border-indigo-400 dark:focus:bg-[#091723]";

const INCOME_CATEGORIES = [
  "Club Fee",
  "Sponsorship",
  "Event Income",
  "Donation",
  "Other Income",
];

const EXPENSE_CATEGORIES = [
  "Event",
  "Refreshment",
  "Printing",
  "Equipment",
  "Transport",
  "General",
];

const getTodayKey = () => new Date().toISOString().slice(0, 10);
const getCurrentMonthKey = () => new Date().toISOString().slice(0, 7);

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

export default function Finance() {
  const dispatch = useDispatch();
  const { entries, totalIncome, totalExpense, currentBalance } =
    useSelector(selectFinanceLedger);

  const financeStatus = useSelector(selectFinanceStatus);
  const donationsStatus = useSelector(selectDonationsStatus);
  const courseFeesStatus = useSelector(selectCourseFeesStatus);
  const financeSaving = useSelector(selectFinanceSaving);
  const donationsSaving = useSelector(selectDonationsSaving);
  const courseFeesSaving = useSelector(selectCourseFeesSaving);
  const financeError = useSelector(selectFinanceError);
  const canManage = useSelector(selectIsAdminOrPresident);
  const donationsError = useSelector(selectDonationsError);
  const courseFeesError = useSelector(selectCourseFeesError);

  const isLoading =
    (financeStatus === "loading" ||
      donationsStatus === "loading" ||
      courseFeesStatus === "loading") &&
    entries.length === 0;
  const saving = financeSaving || donationsSaving || courseFeesSaving;
  const combinedError = financeError || donationsError || courseFeesError;

  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [formError, setFormError] = useState("");

  const [form, setForm] = useState({
    date: getTodayKey(),
    type: "Income",
    category: "Other Income",
    description: "",
    amount: "",
    party: "",
    donorMonth: getCurrentMonthKey(),
  });

  const normalizedQuery = searchTerm.trim().toLowerCase();
  const filteredEntries = entries.filter((entry) => {
    if (typeFilter !== "ALL" && entry.type !== typeFilter) {
      return false;
    }
    if (!normalizedQuery) return true;
    const haystack = [
      entry.type,
      entry.category,
      entry.description,
      entry.party,
      entry.date,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  const visibleEntries = filteredEntries.slice(0, visibleCount);
  const hasMore = visibleCount < filteredEntries.length;
  const isExpanded =
    visibleCount > PAGE_STEP && filteredEntries.length > PAGE_STEP;

  const openAddModal = () => {
    if (!canManage) return;
    setEditingEntry(null);
    setFormError("");
    dispatch(clearFinanceError());
    setForm({
      date: getTodayKey(),
      type: "Income",
      category: "Other Income",
      description: "",
      amount: "",
      party: "",
      donorMonth: getCurrentMonthKey(),
    });
    setModalOpen(true);
  };

  const openEditModal = (entry) => {
    if (!canManage) return;
    setEditingEntry(entry);
    setFormError("");
    dispatch(clearFinanceError());

    if (entry.isLinkedDonation && entry.rawDonor) {
      setForm({
        date: entry.date || getTodayKey(),
        type: "Income",
        category: "Monthly Donation",
        description: entry.rawDonor.note || "",
        amount: String(entry.rawDonor.amount),
        party: entry.rawDonor.name,
        donorMonth: entry.rawDonor.month || getCurrentMonthKey(),
      });
    } else if (entry.isLinkedCourseFee && entry.rawCourseFee) {
      setForm({
        date: entry.rawCourseFee.paymentDate || getTodayKey(),
        type: "Income",
        category: "Course Fee",
        description: entry.rawCourseFee.courseName || "",
        amount: String(entry.rawCourseFee.amountPaid),
        party: entry.rawCourseFee.studentName || "",
        donorMonth: getCurrentMonthKey(),
      });
    } else {
      setForm({
        date: entry.date || getTodayKey(),
        type: entry.type,
        category:
          entry.category ||
          (entry.type === "Income" ? "Other Income" : "General"),
        description: entry.description === "-" ? "" : entry.description,
        amount: String(entry.amount),
        party: entry.party === "-" ? "" : entry.party,
        donorMonth: getCurrentMonthKey(),
      });
    }
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingEntry(null);
    setFormError("");
  };

  const handleTypeChange = (nextType) => {
    setForm((prev) => ({
      ...prev,
      type: nextType,
      category: nextType === "Income" ? "Other Income" : "General",
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    try {
      if (editingEntry?.isLinkedDonation) {
        if (!form.party.trim()) {
          setFormError("Donor name is required.");
          return;
        }
        await dispatch(
          updateDonorInDb({
            id: editingEntry.id,
            name: form.party,
            amount: form.amount,
            month: form.donorMonth,
            note: form.description,
          })
        ).unwrap();
      } else if (editingEntry?.isLinkedCourseFee && editingEntry.rawCourseFee) {
        if (!form.party.trim()) {
          setFormError("Student name is required.");
          return;
        }
        const paid = Math.max(0, Number(form.amount) || 0);
        const totalFee = editingEntry.rawCourseFee.fee || paid;
        const nextStatus =
          totalFee > 0 && paid >= totalFee
            ? "Paid"
            : paid > 0
              ? "Partial"
              : "Pending";
        await dispatch(
          editCourseFee({
            id: editingEntry.id,
            studentName: form.party,
            courseName:
              form.description || editingEntry.rawCourseFee.courseName,
            fee: totalFee,
            amountPaid: paid,
            paymentStatus: nextStatus,
            paymentDate: form.date,
          })
        ).unwrap();
      } else if (editingEntry) {
        if (editingEntry.type === "Income") {
          await dispatch(
            editIncomeInDb({
              id: editingEntry.id,
              date: form.date,
              category: form.category,
              description: form.description,
              amount: form.amount,
              party: form.party,
            })
          ).unwrap();
        } else {
          await dispatch(
            editExpenseInDb({
              id: editingEntry.id,
              date: form.date,
              category: form.category,
              description: form.description,
              amount: form.amount,
              party: form.party,
            })
          ).unwrap();
        }
      } else if (form.type === "Income") {
        await dispatch(
          createIncomeInDb({
            date: form.date,
            category: form.category,
            description: form.description,
            amount: form.amount,
            party: form.party,
          })
        ).unwrap();
      } else {
        await dispatch(
          createExpenseInDb({
            date: form.date,
            category: form.category,
            description: form.description,
            amount: form.amount,
            party: form.party,
          })
        ).unwrap();
      }
      setModalOpen(false);
      setEditingEntry(null);
    } catch (err) {
      setFormError(
        typeof err === "string" ? err : "Failed to save transaction."
      );
    }
  };

  const handleDelete = async (entry) => {
    if (!canManage) return;
    try {
      if (entry.isLinkedDonation) {
        await dispatch(deleteDonorInDb(entry.id)).unwrap();
      } else if (entry.isLinkedCourseFee) {
        await dispatch(deleteCourseFee(entry.id)).unwrap();
      } else if (entry.type === "Income") {
        await dispatch(deleteIncomeInDb(entry.id)).unwrap();
      } else {
        await dispatch(deleteExpenseInDb(entry.id)).unwrap();
      }
    } catch {
      // Error surfaced via slice error state
    }
  };

  const summaryCards = [
    {
      label: "Total Income",
      value: formatCurrency(totalIncome),
      icon: Wallet,
      iconColor: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Total Expense",
      value: formatCurrency(totalExpense),
      icon: CreditCard,
      iconColor: "text-rose-500 dark:text-rose-400",
    },
    {
      label: "Current Balance",
      value: formatCurrency(currentBalance),
      icon: Scale,
      iconColor: "text-indigo-600 dark:text-indigo-400",
    },
  ];

  const categoryChoices =
    form.type === "Income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-sky-600 uppercase dark:text-sky-400">
            CPI ICT CLUB
          </p>
          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl dark:text-slate-100">
            Finance Ledger
          </h1>
          <p className="mt-0.5 text-xs text-gray-500 sm:text-sm dark:text-slate-400">
            Club income and expenses synced automatically with Monthly Donators
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-medium text-gray-700 dark:border-slate-700 dark:bg-[#0d1f30] dark:text-slate-200">
            <span
              className="h-2 w-2 rounded-full bg-emerald-500"
              aria-hidden="true"
            />
            <span>{entries.length} Transactions</span>
          </div>

          {canManage && (
            <>
              <button
                type="button"
                disabled={filteredEntries.length === 0}
                onClick={() =>
                  exportToCsv(
                    "cpi-ict-finance",
                    [
                      "Date",
                      "Type",
                      "Category",
                      "Description",
                      "Amount (BDT)",
                      "Paid To / Received From",
                    ],
                    filteredEntries.map((entry) => [
                      entry.date || "",
                      entry.type,
                      entry.category,
                      entry.description,
                      entry.amount,
                      entry.party,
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
                <span>Add Entry</span>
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

      {combinedError && !modalOpen && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-rose-300/70 bg-rose-50 px-4 py-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{combinedError}</span>
          </span>
          <button
            type="button"
            onClick={() => dispatch(clearFinanceError())}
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
              All Transactions
            </h2>
            {(normalizedQuery || typeFilter !== "ALL") && (
              <span className="text-xs text-gray-500 dark:text-slate-400">
                ({filteredEntries.length} found)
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
                placeholder="Search category, description, person..."
                aria-label="Search transactions"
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
              aria-label="Filter by type"
              className="rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs font-medium text-black outline-none transition-colors focus:border-[#010737] dark:border-slate-700 dark:bg-[#091723] dark:text-white dark:focus:border-indigo-400"
            >
              <option value="ALL">All Types</option>
              <option value="Income">Income</option>
              <option value="Expense">Expense</option>
            </select>
          </div>
        </div>

        <div className="md:hidden">
          {isLoading ? (
            <div className="px-4 py-10 text-center text-sm text-gray-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
                <span>Loading finance ledger from Supabase...</span>
              </span>
            </div>
          ) : visibleEntries.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-gray-500 dark:text-slate-400">
              {normalizedQuery || typeFilter !== "ALL"
                ? "No matching transactions found."
                : 'No transactions yet. Click "Add Entry" or add a donor in Monthly Donators.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 p-3.5">
              {visibleEntries.map((entry, idx) => {
                const isIncome = entry.type === "Income";
                return (
                  <article
                    key={`${entry.sourceTable}-${entry.id}`}
                    className="rounded-xl border border-gray-200/80 bg-gray-50/60 p-4 dark:border-slate-800 dark:bg-[#091723]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-medium text-gray-400 dark:text-slate-500">
                            #{idx + 1}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
                              isIncome
                                ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                            }`}
                          >
                            {entry.type}
                          </span>
                          {(entry.isLinkedDonation ||
                            entry.isLinkedCourseFee) && (
                            <span
                              title={
                                entry.isLinkedDonation
                                  ? "Linked with Monthly Donators"
                                  : "Linked with Course Fees"
                              }
                              className="inline-flex items-center gap-1 text-[10px] font-medium text-sky-600 dark:text-sky-400"
                            >
                              <Link2 className="h-3 w-3" />
                              <span>
                                {entry.isLinkedDonation
                                  ? "Donators"
                                  : "Course Fees"}
                              </span>
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-sm font-semibold text-gray-900 dark:text-slate-100">
                          {entry.description}
                        </p>
                      </div>

                      <p
                        className={`shrink-0 text-sm font-semibold ${
                          isIncome
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {isIncome ? "+" : "-"}
                        {formatCurrency(entry.amount)}
                      </p>
                    </div>

                    <div className="mt-3 space-y-1.5 border-t border-gray-200/70 pt-3 text-xs text-gray-600 dark:border-slate-800 dark:text-slate-300">
                      <div className="flex items-center gap-2">
                        <Tag className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                        <span>Category: {entry.category}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                        <span>Date: {formatDate(entry.date)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <User className="h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-400" />
                        <span className="truncate">
                          {isIncome ? "Received From" : "Paid To"}:{" "}
                          {entry.party || "-"}
                        </span>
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
                          onClick={() => handleDelete(entry)}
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
                <th className="min-w-[120px] px-4 py-3">Date</th>
                <th className="w-28 px-4 py-3">Type</th>
                <th className="min-w-[160px] px-4 py-3">Category</th>
                <th className="min-w-[200px] px-4 py-3">Description</th>
                <th className="min-w-[130px] px-4 py-3 text-right">
                  Amount (BDT)
                </th>
                <th className="min-w-[175px] px-4 py-3">
                  Paid To / Received From
                </th>
                {canManage && (
                  <th className="w-24 px-5 py-3 text-right">Action</th>
                )}
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={canManage ? 8 : 7}
                    className="px-5 py-10 text-center text-sm text-gray-500 dark:text-slate-400"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
                      <span>Loading finance ledger from Supabase...</span>
                    </span>
                  </td>
                </tr>
              ) : visibleEntries.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManage ? 8 : 7}
                    className="px-5 py-10 text-center text-sm text-gray-500 dark:text-slate-400"
                  >
                    {normalizedQuery || typeFilter !== "ALL"
                      ? "No matching transactions found."
                      : canManage
                        ? 'No transactions yet. Click "Add Entry" or add a donor in Monthly Donators.'
                        : "No transactions recorded yet."}
                  </td>
                </tr>
              ) : (
                visibleEntries.map((entry, idx) => {
                  const isIncome = entry.type === "Income";
                  return (
                    <tr
                      key={`${entry.sourceTable}-${entry.id}`}
                      className="transition-colors hover:bg-gray-50/70 dark:hover:bg-slate-800/30"
                    >
                      <td className="px-5 py-3 text-xs font-medium text-gray-500 dark:text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-600 dark:text-slate-300">
                        {formatDate(entry.date)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
                            isIncome
                              ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
                          }`}
                        >
                          {entry.type}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 text-gray-800 dark:text-slate-200">
                          <span>{entry.category}</span>
                          {(entry.isLinkedDonation ||
                            entry.isLinkedCourseFee) && (
                            <Link2
                              title={
                                entry.isLinkedDonation
                                  ? "Synced with Monthly Donators"
                                  : "Synced with Course Fees"
                              }
                              className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400"
                            />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-600 dark:text-slate-300">
                        {entry.description}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-semibold whitespace-nowrap ${
                          isIncome
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        <span className="inline-flex items-center gap-1">
                          <Banknote className="h-3.5 w-3.5 opacity-75" />
                          <span>
                            {isIncome ? "+" : "-"}
                            {formatCurrency(entry.amount)}
                          </span>
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-900 dark:text-slate-100">
                        {entry.party}
                      </td>
                      {canManage && (
                        <td className="px-5 py-3">
                          <div className="flex items-center justify-end gap-3">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => openEditModal(entry)}
                              aria-label={`Edit ${entry.category}`}
                              title={
                                entry.isLinkedDonation
                                  ? "Edit linked donation"
                                  : "Edit"
                              }
                              className="text-indigo-600 transition-opacity hover:opacity-75 disabled:opacity-40 dark:text-indigo-400"
                            >
                              <Pencil className="h-4 w-4" strokeWidth={1.9} />
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleDelete(entry)}
                              aria-label={`Delete ${entry.category}`}
                              title={
                                entry.isLinkedDonation
                                  ? "Remove from Finance & Monthly Donators"
                                  : "Delete"
                              }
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

        {filteredEntries.length > PAGE_STEP && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200/80 px-5 py-3 dark:border-slate-800">
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Showing {visibleEntries.length} of {filteredEntries.length}{" "}
              transactions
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
                {editingEntry?.isLinkedDonation
                  ? "Edit Linked Donation"
                  : editingEntry?.isLinkedCourseFee
                    ? "Edit Linked Course Fee"
                    : editingEntry
                      ? "Edit Transaction"
                      : "Add Transaction"}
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

            {(editingEntry?.isLinkedDonation ||
              editingEntry?.isLinkedCourseFee) && (
              <p className="mb-3 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs text-sky-700 dark:text-sky-300">
                {editingEntry.isLinkedDonation
                  ? "This entry is linked to Monthly Donators. Saving changes here updates both Finance and Monthly Donators."
                  : "This entry is linked to Course Fees. Saving changes here updates both Finance and Course Fees."}
              </p>
            )}

            {formError && (
              <div className="mb-3 flex items-center gap-2 rounded-lg border border-rose-300/70 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {editingEntry?.isLinkedDonation ? (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                      Donation Month
                    </label>
                    <input
                      type="month"
                      required
                      value={form.donorMonth}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          donorMonth: e.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                  </div>
                ) : (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                      Date
                    </label>
                    <input
                      type="date"
                      required
                      value={form.date}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, date: e.target.value }))
                      }
                      className={inputClass}
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Type
                  </label>
                  <select
                    value={form.type}
                    disabled={Boolean(editingEntry)}
                    onChange={(e) => handleTypeChange(e.target.value)}
                    className={`${inputClass} disabled:opacity-60`}
                  >
                    <option value="Income">Income</option>
                    <option value="Expense">Expense</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Category
                  </label>
                  {editingEntry?.isLinkedDonation ||
                  editingEntry?.isLinkedCourseFee ? (
                    <input
                      type="text"
                      disabled
                      value={
                        editingEntry.isLinkedDonation
                          ? "Monthly Donation"
                          : "Course Fee"
                      }
                      className={`${inputClass} opacity-60`}
                    />
                  ) : (
                    <>
                      <input
                        type="text"
                        required
                        list="finance-category-list"
                        value={form.category}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            category: e.target.value,
                          }))
                        }
                        placeholder="Select or type category"
                        className={inputClass}
                      />
                      <datalist id="finance-category-list">
                        {categoryChoices.map((cat) => (
                          <option key={cat} value={cat} />
                        ))}
                      </datalist>
                    </>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Amount (BDT)
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.amount}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, amount: e.target.value }))
                    }
                    placeholder="500"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                  {form.type === "Income" ? "Received From" : "Paid To"}
                </label>
                <input
                  type="text"
                  required={Boolean(
                    editingEntry?.isLinkedDonation ||
                      editingEntry?.isLinkedCourseFee
                  )}
                  value={form.party}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, party: e.target.value }))
                  }
                  placeholder={
                    form.type === "Income"
                      ? "e.g. Ahmed Rahman / Sponsor Name"
                      : "e.g. Print Shop / Vendor"
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                  {editingEntry?.isLinkedDonation
                    ? "Note (optional)"
                    : editingEntry?.isLinkedCourseFee
                      ? "Course Name"
                      : "Description"}
                </label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Short note or details..."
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
                  <span>{editingEntry ? "Save Changes" : "Add Entry"}</span>
                </button>
              </div>
            </form>
      </AnimatedModal>
    </div>
  );
}
