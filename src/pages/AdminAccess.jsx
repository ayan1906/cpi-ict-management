import { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Crown,
  Loader2,
  LogIn,
  MailPlus,
  RefreshCw,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { motion } from "motion/react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import ScrollReveal from "../components/ScrollReveal";
import { fadeUpItem, staggerContainer } from "../lib/motionVariants";
import {
  clearAdminError,
  createAccessInviteInDb,
  deleteAccessInviteInDb,
  fetchAdminUsers,
  selectAdminError,
  selectAdminInvites,
  selectAdminSaving,
  selectAdminStatus,
  selectAdminUsers,
  updateUserAccessInDb,
} from "../store/slices/adminSlice";
import {
  selectIsAdminOrPresident,
  selectIsPresident,
} from "../store/slices/authSlice";
import { selectHistory } from "../store/slices/historySlice";

const inputClass =
  "w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-900 placeholder-gray-400 outline-none transition-all focus:border-[#010737] focus:bg-gray-50 focus:ring-2 focus:ring-[#010737]/10 dark:border-slate-700 dark:bg-[#091723] dark:text-slate-100 dark:placeholder-slate-400 dark:focus:border-indigo-400 dark:focus:bg-[#091723] dark:focus:ring-indigo-400/20";

const formatDate = (iso) => {
  if (!iso) return "Never";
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

export default function AdminAccess() {
  const dispatch = useDispatch();
  const isPresident = useSelector(selectIsPresident);
  const isAdminOrPresident = useSelector(selectIsAdminOrPresident);
  const users = useSelector(selectAdminUsers);
  const invites = useSelector(selectAdminInvites);
  const status = useSelector(selectAdminStatus);
  const saving = useSelector(selectAdminSaving);
  const error = useSelector(selectAdminError);
  const historyItems = useSelector(selectHistory);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [inviteAccess, setInviteAccess] = useState(true);
  const [notice, setNotice] = useState("");

  const stats = useMemo(() => {
    const admins = users.filter((u) => u.role === "admin").length;
    const withAccess = users.filter((u) => u.dashboardAccess).length;
    const pending = users.filter((u) => !u.dashboardAccess).length;
    return {
      totalUsers: users.length,
      admins,
      withAccess,
      pending,
    };
  }, [users]);

  const pendingUsers = useMemo(
    () => users.filter((u) => !u.dashboardAccess && u.role !== "president"),
    [users]
  );

  const recentEmailLogins = useMemo(() => {
    const loginLogs = historyItems.filter((item) => item.action === "login");
    if (loginLogs.length > 0) return loginLogs.slice(0, 12);
    return [...users]
      .filter((u) => u.lastSignInAt)
      .sort((a, b) => new Date(b.lastSignInAt) - new Date(a.lastSignInAt))
      .slice(0, 12)
      .map((u) => ({
        id: u.id,
        userName: u.fullName || u.email,
        userEmail: u.email,
        userRole: u.role,
        summary: `Last email sign-in (${u.email})`,
        createdAt: u.lastSignInAt,
      }));
  }, [historyItems, users]);

  if (!isAdminOrPresident) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-gray-200/80 bg-white p-6 text-center dark:border-slate-800 dark:bg-[#0d1f30]">
        <Shield className="mx-auto h-10 w-10 text-amber-500" />
        <h1 className="mt-3 text-lg font-semibold text-gray-900 dark:text-white">
          Main Admin &amp; Admin Only
        </h1>
        <p className="mt-1.5 text-xs text-gray-500 dark:text-slate-400">
          Only the Main Admin or an Admin can view email logins and manage user
          roles and dashboard access.
        </p>
        <Link
          to="/dashboard"
          className="mt-4 inline-flex items-center rounded-lg bg-[#010737] px-4 py-2 text-xs font-medium text-white hover:bg-[#020c54]"
        >
          Back to President&apos;s Dashboard
        </Link>
      </div>
    );
  }

  const handleToggleAccess = async (targetUser) => {
    setNotice("");
    const nextAccess = !targetUser.dashboardAccess;
    try {
      await dispatch(
        updateUserAccessInDb({
          userId: targetUser.id,
          role: targetUser.role,
          dashboardAccess: nextAccess,
          targetUser,
        })
      ).unwrap();
      setNotice(
        `${nextAccess ? "Granted" : "Revoked"} dashboard access for ${
          targetUser.fullName || targetUser.email
        }.`
      );
    } catch {
      // handled by slice
    }
  };

  const handleChangeRole = async (targetUser, newRole) => {
    setNotice("");
    const nextAccess = newRole === "admin" ? true : targetUser.dashboardAccess;
    try {
      await dispatch(
        updateUserAccessInDb({
          userId: targetUser.id,
          role: newRole,
          dashboardAccess: nextAccess,
          targetUser,
        })
      ).unwrap();
      setNotice(
        `Updated ${targetUser.fullName || targetUser.email} to ${
          newRole === "admin" ? "Admin" : "Member"
        }.`
      );
    } catch {
      // handled by slice
    }
  };

  const handleInviteSubmit = async (e) => {
    e.preventDefault();
    setNotice("");
    if (!inviteEmail.trim()) return;

    const normalized = inviteEmail.trim().toLowerCase();
    const existingUser = users.find(
      (u) => u.email.toLowerCase() === normalized
    );

    if (existingUser) {
      if (existingUser.role === "president") {
        setNotice("That email belongs to the Main Admin account.");
        return;
      }
      try {
        await dispatch(
          updateUserAccessInDb({
            userId: existingUser.id,
            role: isPresident ? inviteRole : existingUser.role,
            dashboardAccess: inviteAccess,
            targetUser: existingUser,
          })
        ).unwrap();
        setInviteEmail("");
        setNotice(`Updated existing user ${normalized}.`);
      } catch {
        // handled by slice
      }
      return;
    }

    try {
      await dispatch(
        createAccessInviteInDb({
          email: normalized,
          role: isPresident ? inviteRole : "member",
          dashboardAccess: inviteAccess,
        })
      ).unwrap();
      setInviteEmail("");
      setNotice(
        `Pre-authorized ${normalized}. They will receive access automatically upon email sign-in.`
      );
    } catch {
      // handled by slice
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-sky-600 uppercase dark:text-sky-400">
            CPI ICT CLUB &middot; MAIN ADMIN CONTROLS
          </p>
          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-gray-900 sm:text-2xl dark:text-slate-100">
            Admin &amp; Dashboard Access Management
          </h1>
          <p className="mt-0.5 text-xs text-gray-500 sm:text-sm dark:text-slate-400">
            See every user who logged in with email, assign Admin roles, and
            control dashboard access
          </p>
        </div>

        <button
          type="button"
          onClick={() => dispatch(fetchAdminUsers())}
          disabled={status === "loading"}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-slate-700 dark:bg-[#0d1f30] dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${status === "loading" ? "animate-spin" : ""}`}
          />
          <span>Refresh Users</span>
        </button>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-rose-300/70 bg-rose-50 px-4 py-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            onClick={() => dispatch(clearAdminError())}
            className="text-xs font-medium underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-300/70 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </span>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="text-xs font-medium underline"
          >
            Close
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
          icon={Users}
          iconColor="text-sky-600 dark:text-sky-400"
          label="Total Email Accounts"
          value={stats.totalUsers}
        />
        <StatCard
          icon={ShieldCheck}
          iconColor="text-violet-600 dark:text-violet-400"
          label="Active Admins"
          value={stats.admins}
        />
        <StatCard
          icon={UserCheck}
          iconColor="text-emerald-600 dark:text-emerald-400"
          label="Dashboard Access Active"
          value={stats.withAccess}
        />
        <StatCard
          icon={Clock}
          iconColor="text-amber-500 dark:text-amber-400"
          label="Pending Approval"
          value={stats.pending}
        />
      </motion.section>

      {pendingUsers.length > 0 && (
        <section className="rounded-xl border border-amber-300/70 bg-amber-50/70 p-4 dark:border-amber-500/30 dark:bg-amber-500/10">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
              Pending Dashboard Access Requests ({pendingUsers.length})
            </h2>
          </div>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {pendingUsers.map((pending) => (
              <div
                key={pending.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-white p-3 dark:border-slate-800 dark:bg-[#0d1f30]"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-gray-900 dark:text-white">
                    {pending.fullName || pending.email}
                  </p>
                  <p className="truncate text-[11px] text-gray-500 dark:text-slate-400">
                    {pending.email}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleToggleAccess(pending)}
                  className="shrink-0 rounded-md bg-emerald-600 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  Approve Access
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <ScrollReveal>
        <section className="rounded-xl border border-gray-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#0d1f30]">
          <div className="mb-3 flex items-center gap-2">
            <MailPlus className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-slate-100">
              Pre-Authorize Email Address
            </h2>
          </div>
        <p className="mb-3 text-xs text-gray-500 dark:text-slate-400">
          Assign a role and dashboard access to an email before they register or
          sign in (or update an existing user directly).
        </p>

        <form
          onSubmit={handleInviteSubmit}
          className="grid grid-cols-1 gap-3 sm:grid-cols-12"
        >
          <div className="sm:col-span-5">
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="member@example.com"
              className={inputClass}
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={isPresident ? inviteRole : "member"}
              disabled={!isPresident}
              onChange={(e) => setInviteRole(e.target.value)}
              className={inputClass}
            >
              <option value="member">Role: Member</option>
              {isPresident && <option value="admin">Role: Admin</option>}
            </select>
          </div>

          <div className="sm:col-span-2">
            <select
              value={inviteAccess ? "granted" : "pending"}
              onChange={(e) => setInviteAccess(e.target.value === "granted")}
              className={inputClass}
            >
              <option value="granted">Access: Granted</option>
              <option value="pending">Access: None</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#010737] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#020c54] disabled:opacity-50 dark:border dark:border-slate-700"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <MailPlus className="h-3.5 w-3.5" />
              )}
              <span>Authorize</span>
            </button>
          </div>
        </form>

        {invites.length > 0 && (
          <div className="mt-4 border-t border-gray-100 pt-3 dark:border-slate-800">
            <p className="mb-2 text-[11px] font-semibold tracking-wider text-gray-500 uppercase dark:text-slate-400">
              Pending Pre-Authorized Emails ({invites.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {invites.map((inv) => {
                const canDelete = isPresident || inv.role === "member";
                return (
                  <div
                    key={inv.id}
                    className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#091723]"
                  >
                    <span className="font-medium text-gray-800 dark:text-slate-100">
                      {inv.email}
                    </span>
                    <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700 uppercase dark:bg-sky-500/20 dark:text-sky-300">
                      {inv.role}
                    </span>
                    {canDelete && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          dispatch(
                            deleteAccessInviteInDb({
                              id: inv.id,
                              email: inv.email,
                            })
                          )
                        }
                        className="text-gray-400 hover:text-rose-600 dark:hover:text-rose-400"
                        title="Remove invite"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
        </section>
      </ScrollReveal>

      <ScrollReveal delay={0.04}>
        <section className="rounded-xl border border-gray-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#0d1f30]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-slate-100">
                Registered Email Accounts ({users.length})
              </h2>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              {isPresident
                ? "As Main Admin, you can see everyone who logged in with email, assign Admin roles, and grant or revoke Dashboard Access."
                : "As Admin, you can grant or revoke Dashboard Access for Members. Only the Main Admin can assign or remove Admins."}
            </p>
          </div>
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-gray-200/80 text-[11px] font-semibold tracking-wider text-gray-500 uppercase dark:border-slate-800 dark:text-slate-400">
                <th className="py-2.5 pr-4">User / Email</th>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5 pr-4">Dashboard Access</th>
                <th className="py-2.5 pr-4">Last Email Login</th>
                <th className="py-2.5 text-right">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
              {users.map((u) => {
                const isMainAdminRow = u.role === "president";
                const canChangeRole = isPresident && !isMainAdminRow;
                const canToggleAccess =
                  !isMainAdminRow && (isPresident || u.role === "member");

                return (
                  <tr key={u.id}>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#010737] text-xs font-semibold text-white">
                          {(u.fullName || u.email || "U")
                            .charAt(0)
                            .toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-slate-100">
                            {u.fullName || u.email}
                          </p>
                          <p className="text-[11px] text-gray-500 dark:text-slate-400">
                            {u.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 pr-4">
                      {isMainAdminRow ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
                          <Crown className="h-3 w-3" />
                          <span>Main Admin</span>
                        </span>
                      ) : canChangeRole ? (
                        <select
                          value={u.role}
                          disabled={saving}
                          onChange={(e) => handleChangeRole(u, e.target.value)}
                          className="rounded-md border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-800 outline-none focus:border-[#010737] dark:border-slate-700 dark:bg-[#091723] dark:text-slate-100"
                        >
                          <option value="member">Member</option>
                          <option value="admin">Admin</option>
                        </select>
                      ) : (
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                            u.role === "admin"
                              ? "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-300"
                              : "border-gray-200 bg-gray-50 text-gray-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {u.role === "admin" ? "Admin" : "Member"}
                        </span>
                      )}
                    </td>

                    <td className="py-3 pr-4">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                          u.dashboardAccess
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                            : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
                        }`}
                      >
                        {u.dashboardAccess ? "Granted" : "No Access"}
                      </span>
                    </td>

                    <td className="py-3 pr-4 text-gray-500 dark:text-slate-400">
                      {formatDate(u.lastSignInAt)}
                    </td>

                    <td className="py-3 text-right">
                      {isMainAdminRow ? (
                        <span className="text-[11px] text-gray-400 dark:text-slate-500">
                          Protected
                        </span>
                      ) : canToggleAccess ? (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleToggleAccess(u)}
                          className={`rounded-md px-3 py-1.5 text-[11px] font-medium transition-colors disabled:opacity-50 ${
                            u.dashboardAccess
                              ? "border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
                              : "bg-emerald-600 text-white hover:bg-emerald-700"
                          }`}
                        >
                          {u.dashboardAccess ? "Revoke Access" : "Grant Access"}
                        </button>
                      ) : (
                        <span className="text-[11px] text-gray-400 dark:text-slate-500">
                          Main Admin Only
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="space-y-3 md:hidden">
          {users.map((u) => {
            const isMainAdminRow = u.role === "president";
            const canChangeRole = isPresident && !isMainAdminRow;
            const canToggleAccess =
              !isMainAdminRow && (isPresident || u.role === "member");

            return (
              <div
                key={u.id}
                className="rounded-xl border border-gray-200/80 bg-gray-50/50 p-3.5 dark:border-slate-800 dark:bg-[#091723]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-gray-900 dark:text-white">
                      {u.fullName || u.email}
                    </p>
                    <p className="truncate text-[11px] text-gray-500 dark:text-slate-400">
                      {u.email}
                    </p>
                    <p className="mt-0.5 text-[10px] text-gray-400 dark:text-slate-500">
                      Last login: {formatDate(u.lastSignInAt)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                      u.dashboardAccess
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                        : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
                    }`}
                  >
                    {u.dashboardAccess ? "Access Granted" : "No Access"}
                  </span>
                </div>

                {!isMainAdminRow && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gray-200/70 pt-2.5 dark:border-slate-800">
                    {canChangeRole ? (
                      <select
                        value={u.role}
                        disabled={saving}
                        onChange={(e) => handleChangeRole(u, e.target.value)}
                        className="rounded-md border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-800 dark:border-slate-700 dark:bg-[#0d1f30] dark:text-slate-100"
                      >
                        <option value="member">Member</option>
                        <option value="admin">Admin</option>
                      </select>
                    ) : (
                      <span className="text-xs font-medium text-gray-600 dark:text-slate-300">
                        Role: {u.role === "admin" ? "Admin" : "Member"}
                      </span>
                    )}

                    {canToggleAccess && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleToggleAccess(u)}
                        className={`rounded-md px-3 py-1 text-[11px] font-medium ${
                          u.dashboardAccess
                            ? "border border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300"
                            : "bg-emerald-600 text-white"
                        }`}
                      >
                        {u.dashboardAccess ? "Revoke Access" : "Grant Access"}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        </section>
      </ScrollReveal>

      <ScrollReveal delay={0.05}>
        <section className="rounded-xl border border-gray-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#0d1f30]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <LogIn className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-slate-100">
                Recent Email Logins
              </h2>
            </div>
          <Link
            to="/history"
            className="text-xs font-medium text-sky-600 hover:underline dark:text-sky-400"
          >
            View Full History
          </Link>
        </div>

        {recentEmailLogins.length === 0 ? (
          <p className="text-xs text-gray-500 dark:text-slate-400">
            No email logins recorded yet.
          </p>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-slate-800/80">
            {recentEmailLogins.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-medium text-gray-900 dark:text-slate-100">
                    {entry.userName}{" "}
                    {entry.userEmail ? (
                      <span className="font-normal text-gray-500 dark:text-slate-400">
                        ({entry.userEmail})
                      </span>
                    ) : null}
                  </p>
                  <p className="text-[11px] text-gray-500 dark:text-slate-400">
                    {entry.summary}
                  </p>
                </div>
                <span className="text-[11px] text-gray-400 dark:text-slate-500">
                  {formatDate(entry.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
        </section>
      </ScrollReveal>
    </div>
  );
}
