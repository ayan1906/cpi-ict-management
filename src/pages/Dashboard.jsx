import {
  ArrowRight,
  BarChart3,
  Boxes,
  Calendar,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  ClipboardList,
  Clock,
  CreditCard,
  Crown,
  Download,
  GraduationCap,
  History,
  Scale,
  ShieldCheck,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import { motion } from "motion/react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import ScrollReveal from "../components/ScrollReveal";
import { exportToCsv } from "../lib/exportCsv";
import {
  EASE_SMOOTH,
  fadeUpItem,
  staggerContainer,
  VIEWPORT_CONFIG,
} from "../lib/motionVariants";
import { selectDashboardMetrics } from "../store/selectors/dashboardSelectors";
import {
  selectAdminSaving,
  selectAdminUsers,
  updateUserAccessInDb,
} from "../store/slices/adminSlice";
import {
  selectIsAdminOrPresident,
  selectIsPresident,
} from "../store/slices/authSlice";
import { selectHistory } from "../store/slices/historySlice";
import { selectLastUpdated } from "../store/slices/uiSlice";

const formatCurrency = (amount) =>
  `৳${Number(amount || 0).toLocaleString("en-US")}`;

const formatLastUpdated = (iso) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Just now";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

function StatCard({ icon, iconColor, value, label, to }) {
  const Icon = icon;
  return (
    <motion.div
      variants={fadeUpItem}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.16 }}
    >
      <Link
        to={to}
        className="group flex items-center justify-between gap-3 rounded-xl border border-gray-200/80 bg-white px-4 py-3.5 transition-colors hover:border-gray-300 dark:border-slate-800 dark:bg-[#0d1f30] dark:hover:border-slate-700"
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <Icon className={`h-6 w-6 shrink-0 ${iconColor}`} strokeWidth={1.9} />
          <div className="min-w-0">
            <p className="truncate text-lg leading-tight font-semibold text-gray-900 dark:text-slate-100">
              {value}
            </p>
            <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-slate-400">
              {label}
            </p>
          </div>
        </div>

        <ArrowRight
          className={`h-4 w-4 shrink-0 opacity-75 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100 ${iconColor}`}
          strokeWidth={2}
        />
      </Link>
    </motion.div>
  );
}

function StatusCard({ icon, iconColor, title, subtitle, to }) {
  const Icon = icon;
  return (
    <motion.div
      variants={fadeUpItem}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.16 }}
    >
      <Link
        to={to}
        className="group flex items-center justify-between gap-3 rounded-xl border border-gray-200/80 bg-white px-4 py-3.5 transition-colors hover:border-gray-300 dark:border-slate-800 dark:bg-[#0d1f30] dark:hover:border-slate-700"
      >
        <div className="flex min-w-0 items-center gap-3">
          <Icon className={`h-5 w-5 shrink-0 ${iconColor}`} strokeWidth={2} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-gray-900 dark:text-slate-100">
              {title}
            </p>
            <p className="truncate text-xs text-gray-500 dark:text-slate-400">
              {subtitle}
            </p>
          </div>
        </div>

        <ArrowRight
          className={`h-4 w-4 shrink-0 opacity-75 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100 ${iconColor}`}
          strokeWidth={2}
        />
      </Link>
    </motion.div>
  );
}

function MonthlyDonationChart({ data, chartMax }) {
  const width = 920;
  const height = 180;
  const padLeft = 48;
  const padRight = 24;
  const padTop = 16;
  const padBottom = 28;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const midTick = Math.round(chartMax * 0.357);
  const highTick = Math.round(chartMax * 0.714);
  const yTicks = [0, midTick, highTick, chartMax];

  const points = data.map((item, idx) => {
    const x =
      data.length > 1
        ? padLeft + (idx / (data.length - 1)) * plotWidth
        : padLeft + plotWidth / 2;
    const y = padTop + plotHeight - (item.amount / chartMax) * plotHeight;
    return { ...item, x, y };
  });

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-44 w-full min-w-[600px]"
        role="img"
        aria-label="Donation collected per month"
      >
        {yTicks.map((tick) => {
          const y = padTop + plotHeight - (tick / chartMax) * plotHeight;
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                className={
                  tick === 0
                    ? "stroke-gray-400 dark:stroke-slate-600"
                    : "stroke-gray-100 dark:stroke-slate-800"
                }
                strokeWidth="1"
              />
              <text
                x={padLeft - 10}
                y={y + 4}
                textAnchor="end"
                className="fill-gray-500 text-[11px] dark:fill-slate-400"
              >
                {tick.toLocaleString("en-US")}
              </text>
            </g>
          );
        })}

        <line
          x1={padLeft}
          y1={padTop}
          x2={padLeft}
          y2={padTop + plotHeight}
          className="stroke-gray-200 dark:stroke-slate-800"
          strokeWidth="1"
        />

        <motion.polyline
          fill="none"
          points={polylinePoints}
          className="stroke-blue-600 dark:stroke-blue-400"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0.4 }}
          whileInView={{ pathLength: 1, opacity: 1 }}
          viewport={VIEWPORT_CONFIG}
          transition={{ duration: 0.85, ease: EASE_SMOOTH }}
        />

        {points.map((pt, idx) => (
          <g key={pt.key}>
            <motion.circle
              cx={pt.x}
              cy={pt.y}
              r="3.5"
              initial={{ scale: 0, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={VIEWPORT_CONFIG}
              transition={{ delay: 0.12 + idx * 0.03, duration: 0.25 }}
              className="fill-blue-600 dark:fill-blue-400"
            >
              <title>{`${pt.label}: ${formatCurrency(pt.amount)}`}</title>
            </motion.circle>
            <text
              x={pt.x}
              y={height - 6}
              textAnchor="middle"
              className="fill-gray-500 text-[11px] dark:fill-slate-400"
            >
              {pt.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function Dashboard() {
  const dispatch = useDispatch();
  const metrics = useSelector(selectDashboardMetrics);
  const lastUpdated = useSelector(selectLastUpdated);
  const isPresident = useSelector(selectIsPresident);
  const isAdminOrPresident = useSelector(selectIsAdminOrPresident);
  const adminUsers = useSelector(selectAdminUsers);
  const adminSaving = useSelector(selectAdminSaving);
  const historyItems = useSelector(selectHistory);

  const manageableUsers = adminUsers.filter((u) => u.role !== "president");
  const pendingAccessUsers = manageableUsers.filter((u) => !u.dashboardAccess);
  const activeAdminCount = adminUsers.filter((u) => u.role === "admin").length;
  const activeAccessCount = adminUsers.filter((u) => u.dashboardAccess).length;
  const recentHistory = historyItems.slice(0, 5);

  const topStats = [
    {
      label: "Committee Members",
      value: metrics.committeeCount,
      icon: Users,
      iconColor: "text-blue-600 dark:text-blue-400",
      to: "/committee",
    },
    {
      label: "Registered Members",
      value: metrics.registeredMembersCount,
      icon: UserPlus,
      iconColor: "text-emerald-600 dark:text-emerald-400",
      to: "/members",
    },
    {
      label: "Total Activities",
      value: metrics.totalActivities,
      icon: CalendarDays,
      iconColor: "text-violet-600 dark:text-violet-400",
      to: "/activities",
    },
    {
      label: "Completed Activities",
      value: metrics.completedActivities,
      icon: CheckCircle2,
      iconColor: "text-amber-500 dark:text-amber-400",
      to: "/activities",
    },
    {
      label: "Open Tasks",
      value: metrics.openTasks,
      icon: ClipboardList,
      iconColor: "text-teal-600 dark:text-teal-400",
      to: "/tasks",
    },
  ];

  const financeStats = [
    {
      label: "Total Income",
      value: formatCurrency(metrics.totalIncome),
      icon: Wallet,
      iconColor: "text-rose-500 dark:text-rose-400",
      to: "/finance",
    },
    {
      label: "Total Expense",
      value: formatCurrency(metrics.totalExpense),
      icon: CreditCard,
      iconColor: "text-cyan-600 dark:text-cyan-400",
      to: "/finance",
    },
    {
      label: "Current Balance",
      value: formatCurrency(metrics.currentBalance),
      icon: Scale,
      iconColor: "text-indigo-600 dark:text-indigo-400",
      to: "/finance",
    },
    {
      label: "Created on Today",
      value: metrics.createdToday,
      icon: TrendingUp,
      iconColor: "text-purple-600 dark:text-purple-400",
      to: "/activities",
    },
  ];

  const incomeRows = [
    { label: "Donation", amount: metrics.incomeSources.donation },
    { label: "Club Fee", amount: metrics.incomeSources.clubFee },
    { label: "Other Income", amount: metrics.incomeSources.otherIncome },
  ];

  const statusCards = [
    {
      title: "Activity Status",
      subtitle: metrics.activityStatusText,
      icon: CheckCircle2,
      iconColor: "text-emerald-600 dark:text-emerald-400",
      to: "/activities",
    },
    {
      title: "Tasks by Status",
      subtitle: metrics.tasksStatusText,
      icon: CheckSquare,
      iconColor: "text-violet-600 dark:text-violet-400",
      to: "/tasks",
    },
    {
      title: "Weekly Check Overdue Tasks",
      subtitle:
        metrics.overdueTasksCount === 0
          ? "Nothing overdue!"
          : `${metrics.overdueTasksCount} overdue task${
              metrics.overdueTasksCount > 1 ? "s" : ""
            }`,
      icon: Clock,
      iconColor: "text-amber-500 dark:text-amber-400",
      to: "/tasks",
    },
    {
      title: "Activities in Next 7 Days",
      subtitle:
        metrics.upcomingActivitiesCount === 0
          ? "None planned!"
          : `${metrics.upcomingActivitiesCount} upcoming activit${
              metrics.upcomingActivitiesCount > 1 ? "ies" : "y"
            }`,
      icon: CalendarClock,
      iconColor: "text-cyan-600 dark:text-cyan-400",
      to: "/activities",
    },
    {
      title: "Club Trainers",
      subtitle:
        metrics.trainersCount === 0
          ? "No trainers added yet"
          : `${metrics.activeTrainersCount} Active • ${metrics.trainersCount} Total`,
      icon: GraduationCap,
      iconColor: "text-indigo-600 dark:text-indigo-400",
      to: "/trainers",
    },
    {
      title: "Club Assets & Equipment",
      subtitle:
        metrics.assetsCount === 0
          ? "No assets logged yet"
          : `${metrics.assetsCount} Items • ${metrics.totalAssetsUnits} Units`,
      icon: Boxes,
      iconColor: "text-sky-600 dark:text-sky-400",
      to: "/assets",
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-sky-600 uppercase dark:text-sky-400">
            CPI ICT CLUB
          </p>
          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl dark:text-slate-100">
            Dashboard
          </h1>
          <p className="mt-0.5 text-xs text-gray-500 sm:text-sm dark:text-slate-400">
            Live summary of club activities and overall progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAdminOrPresident && (
            <button
              type="button"
              onClick={() =>
                exportToCsv(
                  "cpi-ict-dashboard-summary",
                  ["Metric", "Value"],
                  [
                    ["Committee Members", metrics.committeeCount],
                    ["Registered Members", metrics.registeredMembersCount],
                    ["Total Activities", metrics.totalActivities],
                    ["Completed Activities", metrics.completedActivities],
                    ["Open Tasks", metrics.openTasks],
                    ["Total Income (BDT)", metrics.totalIncome],
                    ["Total Expense (BDT)", metrics.totalExpense],
                    ["Current Balance (BDT)", metrics.currentBalance],
                    ["Created on Today", metrics.createdToday],
                    ["Donation Income (BDT)", metrics.incomeSources.donation],
                    ["Club Fee Income (BDT)", metrics.incomeSources.clubFee],
                    ["Other Income (BDT)", metrics.incomeSources.otherIncome],
                    ["Overdue Tasks", metrics.overdueTasksCount],
                    ["Activities in Next 7 Days", metrics.upcomingActivitiesCount],
                    ["Total Trainers", metrics.trainersCount],
                    ["Active Trainers", metrics.activeTrainersCount],
                    ["Club Asset Entries", metrics.assetsCount],
                    ["Total Asset Units", metrics.totalAssetsUnits],
                  ]
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200/80 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-800 dark:bg-[#0d1f30] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download
                className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                strokeWidth={2}
              />
              <span>Export CSV</span>
            </button>
          )}

          <div className="inline-flex w-fit items-center gap-2 rounded-lg border border-gray-200/80 bg-white px-3 py-1.5 text-xs text-gray-600 dark:border-slate-800 dark:bg-[#0d1f30] dark:text-slate-300">
            <Calendar className="h-3.5 w-3.5 text-gray-500 dark:text-slate-400" />
            <span>Last Updated: {formatLastUpdated(lastUpdated)}</span>
          </div>
        </div>
      </div>

      <motion.section
        variants={staggerContainer(0.05, 0.02)}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5"
      >
        {topStats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </motion.section>

      <motion.section
        variants={staggerContainer(0.05, 0.1)}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
      >
        {financeStats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </motion.section>

      <section className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
        <ScrollReveal direction="left">
          <div className="h-full rounded-xl border border-gray-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#0d1f30]">
            <div className="mb-3 flex items-center gap-2">
              <TrendingUp
                className="h-4 w-4 text-blue-600 dark:text-blue-400"
                strokeWidth={2}
              />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-slate-100">
                Income Sources
              </h2>
            </div>

            <div className="space-y-2.5 text-sm">
              {incomeRows.map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between text-gray-600 dark:text-slate-300"
                >
                  <span>{row.label}</span>
                  <span className="font-medium text-gray-900 dark:text-slate-100">
                    {formatCurrency(row.amount)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </ScrollReveal>

        <ScrollReveal direction="right" delay={0.05}>
          <div className="h-full rounded-xl border border-gray-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#0d1f30]">
            <div className="mb-3 flex items-center gap-2">
              <Crown
                className="h-4 w-4 text-amber-500 dark:text-amber-400"
                strokeWidth={2}
              />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-slate-100">
                Expense by Category
              </h2>
            </div>

            {metrics.expenseByCategory.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-slate-400">
                No data yet!
              </p>
            ) : (
              <div className="space-y-2.5 text-sm">
                {metrics.expenseByCategory.map((item) => (
                  <div
                    key={item.category}
                    className="flex items-center justify-between text-gray-600 dark:text-slate-300"
                  >
                    <span>{item.category}</span>
                    <span className="font-medium text-gray-900 dark:text-slate-100">
                      {formatCurrency(item.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </ScrollReveal>
      </section>

      <ScrollReveal>
        <section className="rounded-xl border border-gray-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#0d1f30]">
          <div className="mb-3 flex items-center gap-2">
            <BarChart3
              className="h-4 w-4 text-sky-600 dark:text-sky-400"
              strokeWidth={2}
            />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-slate-100">
              Donation Collected per Month (Max:{" "}
              {metrics.chartMax.toLocaleString("en-US")})
            </h2>
          </div>

          <MonthlyDonationChart
            data={metrics.monthlyDonations}
            chartMax={metrics.chartMax}
          />
        </section>
      </ScrollReveal>

      <motion.section
        variants={staggerContainer(0.07, 0.05)}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_CONFIG}
        className="grid grid-cols-1 gap-3.5 lg:grid-cols-2"
      >
        {statusCards.map((card) => (
          <StatusCard key={card.title} {...card} />
        ))}
      </motion.section>

      {isAdminOrPresident && (
        <section className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
          <ScrollReveal direction="left">
            <div className="h-full rounded-xl border border-gray-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#0d1f30]">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck
                  className="h-4 w-4 text-violet-600 dark:text-violet-400"
                  strokeWidth={2}
                />
                <h2 className="text-sm font-semibold text-gray-900 dark:text-slate-100">
                  Admin &amp; Dashboard Access Control
                </h2>
              </div>

              <Link
                to="/admin-access"
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:underline dark:text-sky-400"
              >
                <span>Manage All</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mb-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-gray-50 px-2.5 py-2 dark:bg-[#091723]">
                <p className="text-base font-semibold text-gray-900 dark:text-white">
                  {activeAdminCount}
                </p>
                <p className="text-[11px] text-gray-500 dark:text-slate-400">
                  Admins
                </p>
              </div>
              <div className="rounded-lg bg-gray-50 px-2.5 py-2 dark:bg-[#091723]">
                <p className="text-base font-semibold text-emerald-600 dark:text-emerald-400">
                  {activeAccessCount}
                </p>
                <p className="text-[11px] text-gray-500 dark:text-slate-400">
                  Active Access
                </p>
              </div>
              <div className="rounded-lg bg-gray-50 px-2.5 py-2 dark:bg-[#091723]">
                <p className="text-base font-semibold text-amber-600 dark:text-amber-400">
                  {pendingAccessUsers.length}
                </p>
                <p className="text-[11px] text-gray-500 dark:text-slate-400">
                  Pending
                </p>
              </div>
            </div>

            {manageableUsers.length === 0 ? (
              <p className="text-xs text-gray-500 dark:text-slate-400">
                No other email accounts have signed in yet. You can also
                pre-authorize emails in{" "}
                <Link
                  to="/admin-access"
                  className="font-medium text-sky-600 hover:underline dark:text-sky-400"
                >
                  Admin Access
                </Link>
                .
              </p>
            ) : (
              <div className="space-y-2">
                {manageableUsers.slice(0, 4).map((u) => {
                  const canEditRole = isPresident;
                  const canEditAccess = isPresident || u.role === "member";
                  return (
                    <div
                      key={u.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-100 bg-gray-50/60 px-3 py-2 text-xs dark:border-slate-800 dark:bg-[#091723]"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-gray-900 dark:text-slate-100">
                          {u.fullName || u.email}
                        </p>
                        <p className="truncate text-[11px] text-gray-500 dark:text-slate-400">
                          {u.email}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {canEditRole ? (
                          <button
                            type="button"
                            disabled={adminSaving}
                            onClick={() =>
                              dispatch(
                                updateUserAccessInDb({
                                  userId: u.id,
                                  role: u.role === "admin" ? "member" : "admin",
                                  dashboardAccess:
                                    u.role === "admin" ? u.dashboardAccess : true,
                                  targetUser: u,
                                })
                              )
                            }
                            className={`rounded border px-2 py-1 text-[11px] font-medium transition-colors disabled:opacity-50 ${
                              u.role === "admin"
                                ? "border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-100 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-300"
                                : "border-gray-200 bg-white text-gray-700 hover:bg-gray-100 dark:border-slate-700 dark:bg-[#0d1f30] dark:text-slate-200"
                            }`}
                          >
                            {u.role === "admin" ? "Admin" : "Make Admin"}
                          </button>
                        ) : (
                          <span className="rounded border border-gray-200 px-2 py-1 text-[11px] text-gray-500 dark:border-slate-700 dark:text-slate-400">
                            {u.role === "admin" ? "Admin" : "Member"}
                          </span>
                        )}

                        {canEditAccess && (
                          <button
                            type="button"
                            disabled={adminSaving}
                            onClick={() =>
                              dispatch(
                                updateUserAccessInDb({
                                  userId: u.id,
                                  role: u.role,
                                  dashboardAccess: !u.dashboardAccess,
                                  targetUser: u,
                                })
                              )
                            }
                            className={`rounded px-2 py-1 text-[11px] font-medium transition-colors disabled:opacity-50 ${
                              u.dashboardAccess
                                ? "bg-emerald-600 text-white hover:bg-emerald-700"
                                : "border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
                            }`}
                          >
                            {u.dashboardAccess ? "Access ON" : "Grant Access"}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          </ScrollReveal>

        <ScrollReveal direction="right" delay={0.05}>
          <div className="h-full rounded-xl border border-gray-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#0d1f30]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <History
                className="h-4 w-4 text-sky-600 dark:text-sky-400"
                strokeWidth={2}
              />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-slate-100">
                Recent Change History
              </h2>
            </div>

            <Link
              to="/history"
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:underline dark:text-sky-400"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentHistory.length === 0 ? (
            <p className="text-xs text-gray-500 dark:text-slate-400">
              No changes recorded yet. Updates made by any user will appear
              here.
            </p>
          ) : (
            <div className="space-y-2">
              {recentHistory.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-gray-100 bg-gray-50/60 px-3 py-2 text-xs dark:border-slate-800 dark:bg-[#091723]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-gray-900 dark:text-slate-100">
                      {item.summary}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-gray-500 dark:text-slate-400">
                      by {item.userName}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-gray-400 dark:text-slate-500">
                    {formatLastUpdated(item.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
        </ScrollReveal>
        </section>
      )}
    </div>
  );
}
