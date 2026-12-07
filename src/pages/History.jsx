import { useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  History as HistoryIcon,
  RefreshCw,
  Search,
  Shield,
  Users,
} from "lucide-react";
import { motion } from "motion/react";
import { useDispatch, useSelector } from "react-redux";
import ScrollReveal from "../components/ScrollReveal";
import { ENTITY_META } from "../lib/auditLogger";
import { exportToCsv } from "../lib/exportCsv";
import { fadeUpItem, staggerContainer } from "../lib/motionVariants";
import {
  clearHistoryError,
  fetchHistory,
  selectHistory,
  selectHistoryError,
  selectHistoryStatus,
} from "../store/slices/historySlice";

const PAGE_STEP = 15;

const ACTION_BADGES = {
  create: {
    label: "Created",
    classes:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
  },
  update: {
    label: "Updated",
    classes:
      "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30",
  },
  delete: {
    label: "Deleted",
    classes:
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30",
  },
  access_change: {
    label: "Access Changed",
    classes:
      "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30",
  },
  settings_update: {
    label: "Settings Updated",
    classes:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
  },
  login: {
    label: "Email Login",
    classes:
      "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30",
  },
};

const formatDateTime = (iso) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getModuleName = (entityType) =>
  ENTITY_META[entityType]?.module ||
  String(entityType || "System")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

function StatCard({ icon, iconColor, label, value }) {
  const Icon = icon;
  return (
    <motion.div
      variants={fadeUpItem}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.16 }}
      className="flex items-center gap-3.5 rounded-xl border border-gray-200/80 bg-white px-4 py-3.5 dark:border-slate-800 dark:bg-[#0d1f30]"
    >
      <Icon className={`h-6 w-6 shrink-0 ${iconColor}`} strokeWidth={1.9} />
      <div className="min-w-0">
        <p className="truncate text-xs text-gray-500 dark:text-slate-400">
          {label}
        </p>
        <p className="mt-0.5 truncate text-lg font-semibold text-gray-900 dark:text-slate-100">
          {value}
        </p>
      </div>
    </motion.div>
  );
}

function ChangeDetails({ changes }) {
  if (!Array.isArray(changes) || changes.length === 0) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {changes.slice(0, 6).map((c, idx) => (
        <span
          key={`${c.field || idx}-${idx}`}
          className="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-gray-50 px-2 py-0.5 text-[11px] text-gray-600 dark:border-slate-700 dark:bg-[#091723] dark:text-slate-300"
        >
          <span className="font-medium text-gray-800 dark:text-slate-100">
            {c.label}:
          </span>
          <span className="max-w-[110px] truncate line-through opacity-70">
            {c.from}
          </span>
          <span>&rarr;</span>
          <span className="max-w-[120px] truncate font-medium text-sky-700 dark:text-sky-300">
            {c.to}
          </span>
        </span>
      ))}
    </div>
  );
}

export default function History() {
  const dispatch = useDispatch();
  const items = useSelector(selectHistory);
  const status = useSelector(selectHistoryStatus);
  const error = useSelector(selectHistoryError);

  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("all");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [userFilter, setUserFilter] = useState("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);

  const moduleOptions = useMemo(() => {
    const set = new Set(items.map((item) => item.entityType).filter(Boolean));
    return Array.from(set).sort();
  }, [items]);

  const userOptions = useMemo(() => {
    const map = new Map();
    for (const item of items) {
      const key = item.userEmail || item.userName;
      if (key && !map.has(key)) {
        map.set(key, item.userName || key);
      }
    }
    return Array.from(map.entries());
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (actionFilter !== "all" && item.action !== actionFilter) return false;
      if (moduleFilter !== "all" && item.entityType !== moduleFilter)
        return false;
      const userKey = item.userEmail || item.userName;
      if (userFilter !== "all" && userKey !== userFilter) return false;
      if (!q) return true;
      return (
        item.summary.toLowerCase().includes(q) ||
        item.entityLabel.toLowerCase().includes(q) ||
        item.userName.toLowerCase().includes(q) ||
        item.userEmail.toLowerCase().includes(q) ||
        getModuleName(item.entityType).toLowerCase().includes(q)
      );
    });
  }, [items, search, actionFilter, moduleFilter, userFilter]);

  const stats = useMemo(() => {
    const todayKey = new Date().toISOString().slice(0, 10);
    const changesToday = items.filter((i) =>
      String(i.createdAt || "").startsWith(todayKey)
    ).length;
    const uniqueUsers = new Set(
      items.map((i) => i.userEmail || i.userName).filter(Boolean)
    ).size;
    const accessEvents = items.filter(
      (i) => i.action === "access_change" || i.action === "settings_update"
    ).length;

    return {
      total: items.length,
      changesToday,
      uniqueUsers,
      accessEvents,
    };
  }, [items]);

  const visibleItems = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;
  const isExpanded = visibleCount > PAGE_STEP && filtered.length > PAGE_STEP;

  const handleExportCsv = () => {
    exportToCsv(
      "cpi-ict-change-history",
      ["Time", "User Name", "User Email", "Role", "Action", "Module", "Item", "Summary"],
      filtered.map((row) => [
        formatDateTime(row.createdAt),
        row.userName,
        row.userEmail,
        row.userRole || "-",
        ACTION_BADGES[row.action]?.label || row.action,
        getModuleName(row.entityType),
        row.entityLabel,
        row.summary,
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-sky-600 uppercase dark:text-sky-400">
            CPI ICT CLUB
          </p>
          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl dark:text-slate-100">
            Change History
          </h1>
          <p className="mt-0.5 text-xs text-gray-500 sm:text-sm dark:text-slate-400">
            Live audit log showing every change made by every user across the
            club portal
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => dispatch(fetchHistory())}
            disabled={status === "loading"}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-slate-700 dark:bg-[#0d1f30] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${status === "loading" ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-slate-700 dark:bg-[#0d1f30] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-rose-300/70 bg-rose-50 px-4 py-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            onClick={() => dispatch(clearHistoryError())}
            className="text-xs font-medium underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <motion.section
        variants={staggerContainer(0.05, 0.02)}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
      >
        <StatCard
          icon={HistoryIcon}
          iconColor="text-sky-600 dark:text-sky-400"
          label="Total Logged Changes"
          value={stats.total}
        />
        <StatCard
          icon={Clock}
          iconColor="text-emerald-600 dark:text-emerald-400"
          label="Changes Today"
          value={stats.changesToday}
        />
        <StatCard
          icon={Users}
          iconColor="text-indigo-600 dark:text-indigo-400"
          label="Active Contributors"
          value={stats.uniqueUsers}
        />
        <StatCard
          icon={Shield}
          iconColor="text-violet-600 dark:text-violet-400"
          label="Access & Settings Logs"
          value={stats.accessEvents}
        />
      </motion.section>

      <ScrollReveal>
        <section className="rounded-xl border border-gray-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#0d1f30]">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="relative md:col-span-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisibleCount(PAGE_STEP);
              }}
              placeholder="Search user, item, summary..."
              className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pr-3 pl-9 text-xs text-gray-900 placeholder-gray-400 outline-none transition-all focus:border-[#010737] focus:bg-gray-50 focus:ring-2 focus:ring-[#010737]/10 dark:border-slate-700 dark:bg-[#091723] dark:text-slate-100 dark:placeholder-slate-400 dark:focus:border-indigo-400 dark:focus:bg-[#091723] dark:focus:ring-indigo-400/20"
            />
          </div>

          <select
            value={moduleFilter}
            onChange={(e) => {
              setModuleFilter(e.target.value);
              setVisibleCount(PAGE_STEP);
            }}
            className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 outline-none focus:border-[#010737] focus:bg-gray-50 dark:border-slate-700 dark:bg-[#091723] dark:text-slate-100 dark:focus:border-indigo-400 dark:focus:bg-[#091723]"
          >
            <option value="all">All Modules</option>
            {moduleOptions.map((mod) => (
              <option key={mod} value={mod}>
                {getModuleName(mod)}
              </option>
            ))}
          </select>

          <select
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setVisibleCount(PAGE_STEP);
            }}
            className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 outline-none focus:border-[#010737] focus:bg-gray-50 dark:border-slate-700 dark:bg-[#091723] dark:text-slate-100 dark:focus:border-indigo-400 dark:focus:bg-[#091723]"
          >
            <option value="all">All Actions</option>
            <option value="login">Email Logins</option>
            <option value="create">Created</option>
            <option value="update">Updated</option>
            <option value="delete">Deleted</option>
            <option value="access_change">Access Changed</option>
            <option value="settings_update">Settings Updated</option>
          </select>

          <select
            value={userFilter}
            onChange={(e) => {
              setUserFilter(e.target.value);
              setVisibleCount(PAGE_STEP);
            }}
            className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 outline-none focus:border-[#010737] focus:bg-gray-50 dark:border-slate-700 dark:bg-[#091723] dark:text-slate-100 dark:focus:border-indigo-400 dark:focus:bg-[#091723]"
          >
            <option value="all">All Users</option>
            {userOptions.map(([key, name]) => (
              <option key={key} value={key}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 py-12 text-center dark:border-slate-800">
              <Activity className="h-8 w-8 text-gray-300 dark:text-slate-600" />
              <p className="mt-2 text-sm font-medium text-gray-700 dark:text-slate-300">
                No history entries yet
              </p>
              <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                When any user adds, edits, deletes records, or changes access,
                it will appear here automatically.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-gray-200/80 text-[11px] font-semibold tracking-wider text-gray-500 uppercase dark:border-slate-800 dark:text-slate-400">
                      <th className="py-2.5 pr-4">User</th>
                      <th className="py-2.5 pr-4">Action</th>
                      <th className="py-2.5 pr-4">Module</th>
                      <th className="py-2.5 pr-4">Change Details</th>
                      <th className="py-2.5 text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
                    {visibleItems.map((entry) => {
                      const badge = ACTION_BADGES[entry.action] || {
                        label: entry.action,
                        classes:
                          "bg-gray-100 text-gray-700 border-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
                      };
                      return (
                        <tr
                          key={entry.id}
                          className="align-top transition-colors hover:bg-gray-50/70 dark:hover:bg-slate-800/30"
                        >
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-2.5">
                              {entry.userAvatar ? (
                                <img
                                  src={entry.userAvatar}
                                  alt={entry.userName}
                                  className="h-7 w-7 shrink-0 rounded-full object-cover"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#010737] text-[11px] font-semibold text-white">
                                  {entry.userName.charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="truncate font-medium text-gray-900 dark:text-slate-100">
                                  {entry.userName}
                                </p>
                                {entry.userEmail && (
                                  <p className="truncate text-[11px] text-gray-500 dark:text-slate-400">
                                    {entry.userEmail}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="py-3 pr-4 whitespace-nowrap">
                            <span
                              className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${badge.classes}`}
                            >
                              {badge.label}
                            </span>
                          </td>

                          <td className="py-3 pr-4 whitespace-nowrap font-medium text-gray-700 dark:text-slate-300">
                            {getModuleName(entry.entityType)}
                          </td>

                          <td className="py-3 pr-4">
                            <p className="font-medium text-gray-900 dark:text-slate-100">
                              {entry.summary}
                            </p>
                            <ChangeDetails changes={entry.changes} />
                          </td>

                          <td className="py-3 text-right whitespace-nowrap text-gray-500 dark:text-slate-400">
                            {formatDateTime(entry.createdAt)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="space-y-3 md:hidden">
                {visibleItems.map((entry) => {
                  const badge = ACTION_BADGES[entry.action] || {
                    label: entry.action,
                    classes:
                      "bg-gray-100 text-gray-700 border-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
                  };
                  return (
                    <div
                      key={entry.id}
                      className="rounded-xl border border-gray-200/80 bg-gray-50/50 p-3.5 dark:border-slate-800 dark:bg-[#091723]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          {entry.userAvatar ? (
                            <img
                              src={entry.userAvatar}
                              alt={entry.userName}
                              className="h-7 w-7 rounded-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#010737] text-[11px] font-semibold text-white">
                              {entry.userName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <p className="text-xs font-semibold text-gray-900 dark:text-slate-100">
                              {entry.userName}
                            </p>
                            <p className="text-[11px] text-gray-500 dark:text-slate-400">
                              {formatDateTime(entry.createdAt)}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-medium ${badge.classes}`}
                        >
                          {badge.label}
                        </span>
                      </div>

                      <p className="mt-2.5 text-xs font-medium text-gray-800 dark:text-slate-100">
                        <span className="text-sky-600 dark:text-sky-400">
                          [{getModuleName(entry.entityType)}]
                        </span>{" "}
                        {entry.summary}
                      </p>

                      <ChangeDetails changes={entry.changes} />
                    </div>
                  );
                })}
              </div>

              {(hasMore || isExpanded) && (
                <div className="mt-4 flex justify-center gap-3">
                  {hasMore && (
                    <button
                      type="button"
                      onClick={() => setVisibleCount((c) => c + PAGE_STEP)}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:bg-[#091723] dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                      <span>
                        See more ({filtered.length - visibleCount} remaining)
                      </span>
                    </button>
                  )}
                  {isExpanded && (
                    <button
                      type="button"
                      onClick={() => setVisibleCount(PAGE_STEP)}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:bg-[#091723] dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                      <span>Show less</span>
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
        </section>
      </ScrollReveal>
    </div>
  );
}
