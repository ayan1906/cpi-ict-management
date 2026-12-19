import { useState } from "react";
import {
  AlertCircle,
  Boxes,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Loader2,
  MapPin,
  Package,
  Pencil,
  Plus,
  Search,
  Tag,
  Trash2,
  User,
  Wallet,
  Wrench,
  X,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import AnimatedModal from "../components/AnimatedModal";
import ScrollReveal from "../components/ScrollReveal";
import { exportToCsv } from "../lib/exportCsv";
import { collectDirectoryEntries } from "../lib/memberDirectory";
import {
  clearAssetsError,
  createAsset,
  deleteAsset,
  editAsset,
  selectAssets,
  selectAssetsError,
  selectAssetsSaving,
  selectAssetsStatus,
} from "../store/slices/assetsSlice";
import { selectIsAdminOrPresident } from "../store/slices/authSlice";
import { selectCommitteeMembers } from "../store/slices/committeeSlice";
import { selectMembers } from "../store/slices/membersSlice";

const PAGE_STEP = 10;

const inputClass =
  "w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-black placeholder-gray-400 outline-none transition-colors focus:border-[#010737] focus:bg-gray-50 dark:border-slate-700 dark:bg-[#091723] dark:text-white dark:placeholder-slate-400 dark:focus:border-indigo-400 dark:focus:bg-[#091723]";

const CATEGORY_OPTIONS = [
  "Hardware",
  "Networking",
  "Audio/Visual",
  "Lab Kit",
  "Furniture",
  "Branding",
  "Other",
];

const CONDITION_OPTIONS = ["New", "Good", "Fair", "Needs Repair", "Damaged"];
const STATUS_OPTIONS = ["Available", "In Use", "Maintenance", "Retired"];

const STATUS_STYLES = {
  Available:
    "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  "In Use": "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  Maintenance:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  Retired:
    "border-gray-300 bg-gray-100 text-gray-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300",
};

const CONDITION_STYLES = {
  New: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  Good: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  Fair: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  "Needs Repair":
    "border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-300",
  Damaged:
    "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
};

const formatCurrency = (amount) =>
  `৳${Math.round(Number(amount) || 0).toLocaleString("en-US")}`;

const generateNextAssetCode = (assets) => {
  const existing = new Set(
    assets.map((a) => String(a.assetCode || "").trim().toUpperCase())
  );
  for (let i = 1; i <= 999; i += 1) {
    const code = `ICT-AST-${String(i).padStart(3, "0")}`;
    if (!existing.has(code)) return code;
  }
  return `ICT-AST-${Date.now().toString().slice(-4)}`;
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

export default function Assets() {
  const dispatch = useDispatch();
  const items = useSelector(selectAssets);
  const status = useSelector(selectAssetsStatus);
  const saving = useSelector(selectAssetsSaving);
  const error = useSelector(selectAssetsError);
  const canManage = useSelector(selectIsAdminOrPresident);
  const committeeMembers = useSelector(selectCommitteeMembers);
  const members = useSelector(selectMembers);
  const directoryEntries = collectDirectoryEntries(committeeMembers, members);

  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({
    name: "",
    assetCode: "",
    category: "Hardware",
    quantity: "1",
    unitValue: "",
    condition: "Good",
    status: "Available",
    assignedTo: "",
    location: "",
    purchaseDate: "",
    notes: "",
  });

  const normalizedQuery = searchTerm.trim().toLowerCase();
  const filteredItems = items.filter((item) => {
    if (categoryFilter !== "ALL" && item.category !== categoryFilter) {
      return false;
    }
    if (statusFilter !== "ALL" && item.status !== statusFilter) {
      return false;
    }
    if (!normalizedQuery) return true;
    const haystack = [
      item.name,
      item.assetCode,
      item.category,
      item.condition,
      item.status,
      item.assignedTo,
      item.location,
      item.notes,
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

  const totalUnits = items.reduce((sum, a) => sum + (Number(a.quantity) || 0), 0);
  const availableCount = items.filter(
    (a) => a.status === "Available" || a.status === "In Use"
  ).length;
  const attentionCount = items.filter(
    (a) =>
      a.status === "Maintenance" ||
      a.condition === "Needs Repair" ||
      a.condition === "Damaged"
  ).length;
  const totalEstimatedValue = items.reduce(
    (sum, a) => sum + (Number(a.quantity) || 0) * (Number(a.unitValue) || 0),
    0
  );

  const openAddModal = () => {
    if (!canManage) return;
    setEditingId(null);
    setFormError("");
    dispatch(clearAssetsError());
    setForm({
      name: "",
      assetCode: generateNextAssetCode(items),
      category: "Hardware",
      quantity: "1",
      unitValue: "",
      condition: "Good",
      status: "Available",
      assignedTo: "",
      location: "",
      purchaseDate: "",
      notes: "",
    });
    setModalOpen(true);
  };

  const openEditModal = (asset) => {
    if (!canManage) return;
    setEditingId(asset.id);
    setFormError("");
    dispatch(clearAssetsError());
    setForm({
      name: asset.name || "",
      assetCode: asset.assetCode || "",
      category: asset.category || "Hardware",
      quantity: String(asset.quantity ?? 1),
      unitValue: asset.unitValue ? String(asset.unitValue) : "",
      condition: asset.condition || "Good",
      status: asset.status || "Available",
      assignedTo: asset.assignedTo || "",
      location: asset.location || "",
      purchaseDate: asset.purchaseDate || "",
      notes: asset.notes || "",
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
        await dispatch(editAsset({ id: editingId, ...form })).unwrap();
      } else {
        await dispatch(createAsset(form)).unwrap();
      }
      setModalOpen(false);
      setEditingId(null);
    } catch (err) {
      setFormError(typeof err === "string" ? err : "Failed to save asset.");
    }
  };

  const handleDelete = async (id) => {
    if (!canManage) return;
    try {
      await dispatch(deleteAsset(id)).unwrap();
    } catch {
      // Error surfaced via slice error state
    }
  };

  const summaryCards = [
    {
      label: "Total Assets",
      value: `${items.length} (${totalUnits} units)`,
      icon: Boxes,
      iconColor: "text-blue-600 dark:text-blue-400",
    },
    {
      label: "Active / Ready",
      value: availableCount,
      icon: CheckCircle2,
      iconColor: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Needs Attention",
      value: attentionCount,
      icon: Wrench,
      iconColor: "text-amber-500 dark:text-amber-400",
    },
    {
      label: "Estimated Value",
      value: formatCurrency(totalEstimatedValue),
      icon: Wallet,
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
            Club Assets
          </h1>
          <p className="mt-0.5 text-xs text-gray-500 sm:text-sm dark:text-slate-400">
            Track hardware, lab kits, branding items, and equipment custody
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-medium text-gray-700 dark:border-slate-700 dark:bg-[#0d1f30] dark:text-slate-200">
            <span
              className="h-2 w-2 rounded-full bg-emerald-500"
              aria-hidden="true"
            />
            <span>{items.length} Assets</span>
          </div>

          {canManage && (
            <>
              <button
                type="button"
                disabled={filteredItems.length === 0}
                onClick={() =>
                  exportToCsv(
                    "cpi-ict-assets",
                    [
                      "Asset Code",
                      "Name",
                      "Category",
                      "Quantity",
                      "Unit Value (BDT)",
                      "Total Value (BDT)",
                      "Condition",
                      "Status",
                      "Assigned To",
                      "Location",
                      "Purchase Date",
                      "Notes",
                    ],
                    filteredItems.map((a) => [
                      a.assetCode,
                      a.name,
                      a.category,
                      a.quantity,
                      a.unitValue,
                      a.quantity * a.unitValue,
                      a.condition,
                      a.status,
                      a.assignedTo,
                      a.location,
                      a.purchaseDate || "",
                      a.notes,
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
                <span>Add Asset</span>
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
            onClick={() => dispatch(clearAssetsError())}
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
                Asset Inventory
              </h2>
              {(normalizedQuery ||
                categoryFilter !== "ALL" ||
                statusFilter !== "ALL") && (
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
                  placeholder="Search asset, code, custodian..."
                  aria-label="Search assets"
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
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setVisibleCount(PAGE_STEP);
                }}
                aria-label="Filter by category"
                className="rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs font-medium text-black outline-none transition-colors focus:border-[#010737] dark:border-slate-700 dark:bg-[#091723] dark:text-white dark:focus:border-indigo-400"
              >
                <option value="ALL">All Categories</option>
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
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
                  <span>Loading assets from Supabase...</span>
                </span>
              </div>
            ) : visibleItems.length === 0 ? (
              <div className="px-4 py-10 text-center text-sm text-gray-500 dark:text-slate-400">
                {normalizedQuery ||
                categoryFilter !== "ALL" ||
                statusFilter !== "ALL"
                  ? "No matching assets found."
                  : canManage
                    ? 'No assets yet. Click "Add Asset" to log club equipment.'
                    : "No assets recorded yet."}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 p-3.5">
                {visibleItems.map((asset, idx) => (
                  <article
                    key={asset.id}
                    className="rounded-xl border border-gray-200/80 bg-gray-50/60 p-4 dark:border-slate-800 dark:bg-[#091723]"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-medium text-gray-400 dark:text-slate-500">
                            #{idx + 1}
                          </span>
                          <h3 className="truncate text-sm font-semibold text-gray-900 dark:text-slate-100">
                            {asset.name}
                          </h3>
                        </div>
                        {asset.assetCode && (
                          <p className="mt-0.5 font-mono text-[11px] text-gray-500 dark:text-slate-400">
                            {asset.assetCode}
                          </p>
                        )}
                      </div>

                      <span
                        className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
                          STATUS_STYLES[asset.status] || STATUS_STYLES.Available
                        }`}
                      >
                        {asset.status}
                      </span>
                    </div>

                    <div className="mt-3 space-y-1.5 border-t border-gray-200/70 pt-3 text-xs text-gray-600 dark:border-slate-800 dark:text-slate-300">
                      <div className="flex items-center gap-2">
                        <Tag className="h-3.5 w-3.5 shrink-0 text-sky-600 dark:text-sky-400" />
                        <span>
                          {asset.category} · Qty: {asset.quantity}
                          {asset.unitValue > 0
                            ? ` · ${formatCurrency(asset.quantity * asset.unitValue)}`
                            : ""}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Package className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                        <span>Condition:</span>
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                            CONDITION_STYLES[asset.condition] ||
                            CONDITION_STYLES.Good
                          }`}
                        >
                          {asset.condition}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <User className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span className="truncate">
                          Custodian: {asset.assignedTo || "-"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-400" />
                        <span className="truncate">
                          Location: {asset.location || "-"}
                        </span>
                      </div>
                    </div>

                    {canManage && (
                      <div className="mt-3 flex items-center justify-end gap-4 border-t border-gray-200/70 pt-2.5 dark:border-slate-800">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => openEditModal(asset)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 transition-opacity hover:opacity-75 disabled:opacity-40 dark:text-indigo-400"
                        >
                          <Pencil className="h-3.5 w-3.5" strokeWidth={1.9} />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleDelete(asset.id)}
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
                  <th className="min-w-[210px] px-4 py-3">Asset</th>
                  <th className="min-w-[120px] px-4 py-3">Category</th>
                  <th className="w-28 px-4 py-3">Qty / Value</th>
                  <th className="w-32 px-4 py-3">Condition</th>
                  <th className="min-w-[160px] px-4 py-3">Custodian / Room</th>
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
                        <span>Loading assets from Supabase...</span>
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
                      categoryFilter !== "ALL" ||
                      statusFilter !== "ALL"
                        ? "No matching assets found."
                        : canManage
                          ? 'No assets yet. Click "Add Asset" to log club equipment.'
                          : "No assets recorded yet."}
                    </td>
                  </tr>
                ) : (
                  visibleItems.map((asset, idx) => (
                    <tr
                      key={asset.id}
                      className="transition-colors hover:bg-gray-50/70 dark:hover:bg-slate-800/30"
                    >
                      <td className="px-5 py-3 text-xs font-medium text-gray-500 dark:text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900 dark:text-slate-100">
                          {asset.name}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-gray-500 dark:text-slate-400">
                          {asset.assetCode && (
                            <span className="font-mono">{asset.assetCode}</span>
                          )}
                          {asset.notes && (
                            <span className="line-clamp-1">{asset.notes}</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-700 dark:text-slate-200">
                        {asset.category || "-"}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-medium text-gray-900 dark:text-slate-100">
                          {asset.quantity} pcs
                        </p>
                        {asset.unitValue > 0 && (
                          <p className="text-[11px] text-gray-500 dark:text-slate-400">
                            {formatCurrency(asset.quantity * asset.unitValue)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
                            CONDITION_STYLES[asset.condition] ||
                            CONDITION_STYLES.Good
                          }`}
                        >
                          {asset.condition || "Good"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600 dark:text-slate-300">
                        <p className="font-medium text-gray-800 dark:text-slate-200">
                          {asset.assignedTo || "-"}
                        </p>
                        {asset.location && (
                          <p className="mt-0.5 text-[11px] text-gray-500 dark:text-slate-400">
                            {asset.location}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${
                            STATUS_STYLES[asset.status] ||
                            STATUS_STYLES.Available
                          }`}
                        >
                          {asset.status || "Available"}
                        </span>
                      </td>
                      {canManage && (
                        <td className="px-5 py-3">
                          <div className="flex items-center justify-end gap-3">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => openEditModal(asset)}
                              aria-label={`Edit ${asset.name}`}
                              title="Edit"
                              className="text-indigo-600 transition-opacity hover:opacity-75 disabled:opacity-40 dark:text-indigo-400"
                            >
                              <Pencil className="h-4 w-4" strokeWidth={1.9} />
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleDelete(asset.id)}
                              aria-label={`Delete ${asset.name}`}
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
                Showing {visibleItems.length} of {filteredItems.length} assets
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
            {editingId ? "Edit Asset" : "Add Asset"}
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
                Asset Name
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="e.g. Epson Multimedia Projector"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                Asset Code
              </label>
              <input
                type="text"
                value={form.assetCode}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, assetCode: e.target.value }))
                }
                placeholder="e.g. ICT-AST-001"
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, category: e.target.value }))
                }
                className={inputClass}
              >
                {CATEGORY_OPTIONS.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                Quantity
              </label>
              <input
                type="number"
                min="0"
                required
                value={form.quantity}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, quantity: e.target.value }))
                }
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                Unit Value (BDT)
              </label>
              <input
                type="number"
                min="0"
                value={form.unitValue}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, unitValue: e.target.value }))
                }
                placeholder="e.g. 15000"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                Condition
              </label>
              <select
                value={form.condition}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, condition: e.target.value }))
                }
                className={inputClass}
              >
                {CONDITION_OPTIONS.map((cond) => (
                  <option key={cond} value={cond}>
                    {cond}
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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                Custodian / Assigned To
              </label>
              <input
                type="text"
                list="asset-custodian-options"
                value={form.assignedTo}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, assignedTo: e.target.value }))
                }
                placeholder="e.g. Rafid Hasan"
                className={inputClass}
              />
              <datalist id="asset-custodian-options">
                {directoryEntries
                  .filter((entry) => entry.name)
                  .map((entry) => (
                    <option
                      key={`${entry.group}-${entry.id}`}
                      value={entry.name}
                    >
                      {[entry.designation, entry.clubId ? `ID: ${entry.clubId}` : ""]
                        .filter(Boolean)
                        .join(" · ")}
                    </option>
                  ))}
              </datalist>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                Location / Room
              </label>
              <input
                type="text"
                value={form.location}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, location: e.target.value }))
                }
                placeholder="e.g. ICT Lab 2"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                Purchase Date (optional)
              </label>
              <input
                type="date"
                value={form.purchaseDate}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, purchaseDate: e.target.value }))
                }
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
              Notes (optional)
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, notes: e.target.value }))
              }
              placeholder="Serial number, warranty, accessories..."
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
              <span>{editingId ? "Save Changes" : "Add Asset"}</span>
            </button>
          </div>
        </form>
      </AnimatedModal>
    </div>
  );
}
