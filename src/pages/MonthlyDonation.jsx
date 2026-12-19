import { useState } from "react";
import {
  AlertCircle,
  Calendar,
  ChevronDown,
  ChevronUp,
  Download,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import AnimatedModal from "../components/AnimatedModal";
import ScrollReveal from "../components/ScrollReveal";
import { exportToCsv } from "../lib/exportCsv";
import { selectMonthlyDonationSummary } from "../store/selectors/dashboardSelectors";
import { selectIsAdminOrPresident } from "../store/slices/authSlice";
import {
  clearDonationError,
  createDonorInDb,
  deleteDonorInDb,
  selectDonationsError,
  selectDonationsSaving,
  selectDonationsStatus,
  updateDonorInDb,
} from "../store/slices/donationsSlice";

const PAGE_STEP = 10;

const modalInputClass =
  "w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-black placeholder-gray-400 outline-none transition-colors focus:border-[#010737] focus:bg-gray-50 dark:border-slate-700 dark:bg-[#091723] dark:text-white dark:placeholder-slate-400 dark:focus:border-indigo-400 dark:focus:bg-[#091723]";

const getCurrentMonthKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

const formatCurrency = (amount) =>
  `৳${Math.round(Number(amount) || 0).toLocaleString("en-US")}`;

const formatMonthLabel = (monthKey) => {
  if (!monthKey) return "-";
  const [yearStr, monthStr] = String(monthKey).split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!year || !month) return monthKey;
  return new Date(year, month - 1, 1).toLocaleString("en-US", {
    month: "short",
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

export default function MonthlyDonation() {
  const dispatch = useDispatch();
  const { donors, totalDonors, totalAmount, thisMonthAmount } = useSelector(
    selectMonthlyDonationSummary
  );
  const status = useSelector(selectDonationsStatus);
  const saving = useSelector(selectDonationsSaving);
  const error = useSelector(selectDonationsError);
  const canManage = useSelector(selectIsAdminOrPresident);

  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    name: "",
    amount: "",
    month: getCurrentMonthKey(),
    note: "",
  });

  const visibleDonors = donors.slice(0, visibleCount);
  const hasMore = visibleCount < donors.length;
  const isExpanded = visibleCount > PAGE_STEP && donors.length > PAGE_STEP;

  const openAddModal = () => {
    if (!canManage) return;
    setEditingId(null);
    setFormError("");
    dispatch(clearDonationError());
    setForm({
      name: "",
      amount: "",
      month: getCurrentMonthKey(),
      note: "",
    });
    setModalOpen(true);
  };

  const openEditModal = (donor) => {
    if (!canManage) return;
    setEditingId(donor.id);
    setFormError("");
    dispatch(clearDonationError());
    setForm({
      name: donor.name,
      amount: String(donor.amount),
      month: donor.month,
      note: donor.note || "",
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
        await dispatch(updateDonorInDb({ id: editingId, ...form })).unwrap();
      } else {
        await dispatch(createDonorInDb(form)).unwrap();
      }
      setModalOpen(false);
      setEditingId(null);
    } catch (err) {
      setFormError(typeof err === "string" ? err : "Failed to save donor.");
    }
  };

  const handleDelete = async (id) => {
    if (!canManage) return;
    try {
      await dispatch(deleteDonorInDb(id)).unwrap();
    } catch {
      // Error state is handled in donationsSlice
    }
  };

  const summaryCards = [
    {
      label: "Total Donors",
      value: totalDonors,
      icon: Users,
      iconColor: "text-blue-600 dark:text-blue-400",
    },
    {
      label: "Total Amount",
      value: formatCurrency(totalAmount),
      icon: Wallet,
      iconColor: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "This Month",
      value: formatCurrency(thisMonthAmount),
      icon: Calendar,
      iconColor: "text-rose-500 dark:text-rose-400",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-sky-600 uppercase dark:text-sky-400">
            CPI ICT CLUB
          </p>
          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl dark:text-slate-100">
            Monthly Donators
          </h1>
          <p className="mt-0.5 text-xs text-gray-500 sm:text-sm dark:text-slate-400">
            Our generous supporters
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-medium text-gray-700 dark:border-slate-700 dark:bg-[#0d1f30] dark:text-slate-200">
            <span
              className="h-2 w-2 rounded-full bg-emerald-500"
              aria-hidden="true"
            />
            <span>{donors.length} Donors</span>
          </div>

          {canManage && (
            <>
              <button
                type="button"
                disabled={donors.length === 0}
                onClick={() =>
                  exportToCsv(
                    "cpi-ict-monthly-donors",
                    ["Name", "Amount (BDT)", "Month", "Note"],
                    donors.map((d) => [
                      d.name,
                      d.amount,
                      formatMonthLabel(d.month),
                      d.note,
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
                <span>Add Donor</span>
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
            onClick={() => dispatch(clearDonationError())}
            aria-label="Dismiss error"
            className="opacity-75 hover:opacity-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        {summaryCards.map((card) => (
          <StatCard key={card.label} {...card} />
        ))}
      </section>

      <ScrollReveal>
        <section className="overflow-hidden rounded-xl border border-gray-200/80 bg-white dark:border-slate-800 dark:bg-[#0d1f30]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200/80 text-xs font-semibold text-gray-500 dark:border-slate-800 dark:text-slate-400">
                <th className="w-14 px-5 py-3.5">#</th>
                <th className="px-4 py-3.5">Name</th>
                <th className="px-4 py-3.5">Amount</th>
                <th className="px-4 py-3.5">Month</th>
                <th className="px-4 py-3.5">Note</th>
                {canManage && (
                  <th className="w-28 px-5 py-3.5 text-right">Action</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
              {status === "loading" && donors.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManage ? 6 : 5}
                    className="px-5 py-10 text-center text-sm text-gray-500 dark:text-slate-400"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-indigo-600 dark:text-indigo-400" />
                      <span>Loading donors from Supabase...</span>
                    </span>
                  </td>
                </tr>
              ) : visibleDonors.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManage ? 6 : 5}
                    className="px-5 py-10 text-center text-sm text-gray-500 dark:text-slate-400"
                  >
                    {canManage
                      ? 'No donors yet. Click "Add Donor" to record a monthly donation.'
                      : "No donors recorded yet."}
                  </td>
                </tr>
              ) : (
                visibleDonors.map((donor, idx) => (
                  <tr
                    key={donor.id}
                    className="transition-colors hover:bg-gray-50/70 dark:hover:bg-slate-800/30"
                  >
                    <td className="px-5 py-3.5 text-xs font-medium text-gray-500 dark:text-slate-400">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-gray-900 dark:text-slate-100">
                      {donor.name}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-gray-900 dark:text-slate-100">
                      {formatCurrency(donor.amount)}
                    </td>
                    <td className="px-4 py-3.5 text-gray-600 dark:text-slate-300">
                      {formatMonthLabel(donor.month)}
                    </td>
                    <td className="px-4 py-3.5 text-gray-500 dark:text-slate-400">
                      {donor.note || "-"}
                    </td>
                    {canManage && (
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-3">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => openEditModal(donor)}
                            aria-label={`Edit ${donor.name}`}
                            title="Edit"
                            className="text-indigo-600 transition-opacity hover:opacity-75 disabled:opacity-40 dark:text-indigo-400"
                          >
                            <Pencil className="h-4 w-4" strokeWidth={1.9} />
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleDelete(donor.id)}
                            aria-label={`Delete ${donor.name}`}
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

        {donors.length > PAGE_STEP && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200/80 px-5 py-3 dark:border-slate-800">
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Showing {visibleDonors.length} of {donors.length} donors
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

      <AnimatedModal open={canManage && modalOpen} onClose={closeModal} maxWidthClass="max-w-md">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-gray-900 dark:text-slate-100">
                {editingId ? "Edit Donor" : "Add Donor"}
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
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                  Name
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g. Ahmed Rahman"
                  className={modalInputClass}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                    className={modalInputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                    Month
                  </label>
                  <input
                    type="month"
                    required
                    value={form.month}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, month: e.target.value }))
                    }
                    className={modalInputClass}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                  Note (optional)
                </label>
                <input
                  type="text"
                  value={form.note}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, note: e.target.value }))
                  }
                  placeholder="e.g. For Event"
                  className={modalInputClass}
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
                  <span>{editingId ? "Save Changes" : "Add Donor"}</span>
                </button>
              </div>
            </form>
      </AnimatedModal>
    </div>
  );
}
