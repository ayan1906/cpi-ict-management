import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  KeyRound,
  Loader2,
  Moon,
  RefreshCw,
  Save,
  Settings as SettingsIcon,
  Sun,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import ScrollReveal from "../components/ScrollReveal";
import { exportToCsv } from "../lib/exportCsv";
import { isSupabaseConfigured } from "../lib/supabaseClient";
import { selectDashboardMetrics } from "../store/selectors/dashboardSelectors";
import { fetchActivities } from "../store/slices/activitiesSlice";
import { fetchAdminUsers } from "../store/slices/adminSlice";
import { fetchAssets } from "../store/slices/assetsSlice";
import { fetchAttendance } from "../store/slices/attendanceSlice";
import {
  selectAuthUser,
  selectIsAdminOrPresident,
  selectUserProfile,
  updateAccountCredentials,
} from "../store/slices/authSlice";
import { fetchCommitteeMembers } from "../store/slices/committeeSlice";
import { fetchCourseFees } from "../store/slices/courseFeesSlice";
import { fetchCourses } from "../store/slices/coursesSlice";
import { fetchDonors } from "../store/slices/donationsSlice";
import { fetchFinance } from "../store/slices/financeSlice";
import { fetchHistory } from "../store/slices/historySlice";
import { fetchMeetings } from "../store/slices/meetingsSlice";
import { fetchMembers } from "../store/slices/membersSlice";
import {
  clearSettingsError,
  fetchSettings,
  saveSettingsInDb,
  selectClubSettings,
  selectSettingsError,
  selectSettingsSaving,
} from "../store/slices/settingsSlice";
import { fetchTasks } from "../store/slices/tasksSlice";
import { fetchTrainers } from "../store/slices/trainersSlice";
import { selectTheme, setTheme } from "../store/slices/uiSlice";

const inputClass =
  "w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-black placeholder-gray-400 outline-none transition-colors focus:border-[#010737] focus:bg-gray-50 dark:border-slate-700 dark:bg-[#091723] dark:text-white dark:placeholder-slate-400 dark:focus:border-indigo-400 dark:focus:bg-[#091723]";

function ClubProfileForm({ initialSettings, saving, canEdit, onSave }) {
  const [form, setForm] = useState(initialSettings);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canEdit) return;
    setSavedNotice(false);
    const ok = await onSave(form);
    if (ok) {
      setSavedNotice(true);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
            Club Name
          </label>
          <input
            type="text"
            required
            disabled={!canEdit}
            value={form.clubName}
            onChange={(e) => {
              setSavedNotice(false);
              setForm((prev) => ({ ...prev, clubName: e.target.value }));
            }}
            placeholder="CPI ICT Club"
            className={`${inputClass} disabled:cursor-not-allowed disabled:opacity-70`}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
            Tagline
          </label>
          <input
            type="text"
            disabled={!canEdit}
            value={form.tagline}
            onChange={(e) => {
              setSavedNotice(false);
              setForm((prev) => ({ ...prev, tagline: e.target.value }));
            }}
            placeholder="Club Management"
            className={`${inputClass} disabled:cursor-not-allowed disabled:opacity-70`}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
            Active Session
          </label>
          <input
            type="text"
            disabled={!canEdit}
            value={form.session}
            onChange={(e) => {
              setSavedNotice(false);
              setForm((prev) => ({ ...prev, session: e.target.value }));
            }}
            placeholder="e.g. 2025-2026"
            className={`${inputClass} disabled:cursor-not-allowed disabled:opacity-70`}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
            Contact Email
          </label>
          <input
            type="email"
            disabled={!canEdit}
            value={form.email}
            onChange={(e) => {
              setSavedNotice(false);
              setForm((prev) => ({ ...prev, email: e.target.value }));
            }}
            placeholder="club@example.com"
            className={`${inputClass} disabled:cursor-not-allowed disabled:opacity-70`}
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
          Campus / Institute
        </label>
        <input
          type="text"
          disabled={!canEdit}
          value={form.campus}
          onChange={(e) => {
            setSavedNotice(false);
            setForm((prev) => ({ ...prev, campus: e.target.value }));
          }}
          placeholder="Chattogram Polytechnic Institute"
          className={`${inputClass} disabled:cursor-not-allowed disabled:opacity-70`}
        />
      </div>

      {canEdit ? (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {savedNotice ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              <span>Settings saved to Supabase.</span>
            </span>
          ) : (
            <span />
          )}

          <button
            type="submit"
            disabled={saving || !isSupabaseConfigured}
            className="inline-flex items-center gap-1.5 rounded-lg border border-transparent bg-[#010737] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#020c54] disabled:opacity-50 dark:border-slate-700/70"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            <span>Save Settings</span>
          </button>
        </div>
      ) : (
        <p className="pt-1 text-xs text-gray-500 dark:text-slate-400">
          View only. Only Admins and the Main Admin can edit Club Profile.
        </p>
      )}
    </form>
  );
}

function AccountSecuritySection({ user, profile }) {
  const dispatch = useDispatch();
  const [fullName, setFullName] = useState(
    profile?.fullName || user?.fullName || ""
  );
  const [email, setEmail] = useState(profile?.email || user?.email || "");
  const [newPassword, setNewPassword] = useState("");
  const [savingAccount, setSavingAccount] = useState(false);
  const [accountMessage, setAccountMessage] = useState("");
  const [accountError, setAccountError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSavingAccount(true);
    setAccountMessage("");
    setAccountError("");
    try {
      const res = await dispatch(
        updateAccountCredentials({ fullName, email, newPassword })
      ).unwrap();
      setNewPassword("");
      setAccountMessage(
        res.emailChanged
          ? "Credentials updated. Check your new email inbox to confirm the email change if confirmation is enabled."
          : "Account credentials updated in Supabase."
      );
    } catch (err) {
      setAccountError(
        typeof err === "string" ? err : "Failed to update account credentials."
      );
    } finally {
      setSavingAccount(false);
    }
  };

  return (
    <section className="rounded-xl border border-gray-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#0d1f30]">
      <div className="mb-4 flex items-center gap-2">
        <KeyRound
          className="h-4 w-4 text-violet-600 dark:text-violet-400"
          strokeWidth={2}
        />
        <div>
          <h2 className="text-sm font-semibold text-gray-900 dark:text-slate-100">
            Account &amp; Password Security
          </h2>
          <p className="text-xs text-gray-500 dark:text-slate-400">
            Change your display name, login email, or password stored in
            Supabase.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
              Full Name
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your name"
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
              Login Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
              New Password (optional)
            </label>
            <input
              type="password"
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min 6 characters"
              className={inputClass}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            {accountError && (
              <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {accountError}
              </span>
            )}
            {accountMessage && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                <span>{accountMessage}</span>
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={savingAccount || !isSupabaseConfigured}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#010737] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#020c54] disabled:opacity-50 dark:border dark:border-slate-700"
          >
            {savingAccount ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            <span>Update Account</span>
          </button>
        </div>
      </form>
    </section>
  );
}

export default function Settings() {
  const dispatch = useDispatch();
  const settings = useSelector(selectClubSettings);
  const saving = useSelector(selectSettingsSaving);
  const error = useSelector(selectSettingsError);
  const theme = useSelector(selectTheme);
  const metrics = useSelector(selectDashboardMetrics);
  const isAdminOrPresident = useSelector(selectIsAdminOrPresident);
  const user = useSelector(selectAuthUser);
  const profile = useSelector(selectUserProfile);

  const [syncingAll, setSyncingAll] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState("");

  const handleSaveSettings = async (values) => {
    if (!isAdminOrPresident) return false;
    try {
      await dispatch(saveSettingsInDb(values)).unwrap();
      return true;
    } catch {
      return false;
    }
  };

  const handleSyncAll = async () => {
    if (!isSupabaseConfigured) return;
    setSyncingAll(true);
    setSyncFeedback("");
    try {
      const requests = [
        dispatch(fetchDonors()),
        dispatch(fetchCommitteeMembers()),
        dispatch(fetchMembers()),
        dispatch(fetchActivities()),
        dispatch(fetchTasks()),
        dispatch(fetchMeetings()),
        dispatch(fetchCourses()),
        dispatch(fetchCourseFees()),
        dispatch(fetchAttendance()),
        dispatch(fetchFinance()),
        dispatch(fetchTrainers()),
        dispatch(fetchAssets()),
        dispatch(fetchSettings()),
      ];
      if (isAdminOrPresident) {
        requests.push(dispatch(fetchHistory()), dispatch(fetchAdminUsers()));
      }
      await Promise.all(requests);
      setSyncFeedback("All tables synced from Supabase.");
    } finally {
      setSyncingAll(false);
    }
  };

  const handleExportSummaryCsv = () => {
    exportToCsv(
      "cpi-ict-club-overview",
      ["Metric", "Value"],
      [
        ["Club Name", settings.clubName],
        ["Session", settings.session],
        ["Committee Members", metrics.committeeCount],
        ["Registered Members", metrics.registeredMembersCount],
        ["Total Activities", metrics.totalActivities],
        ["Completed Activities", metrics.completedActivities],
        ["Open Tasks", metrics.openTasks],
        ["Total Income (BDT)", metrics.totalIncome],
        ["Total Expense (BDT)", metrics.totalExpense],
        ["Current Balance (BDT)", metrics.currentBalance],
        ["Donations (BDT)", metrics.incomeSources.donation],
        ["Club / Course Fees (BDT)", metrics.incomeSources.clubFee],
        ["Other Income (BDT)", metrics.incomeSources.otherIncome],
      ]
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
            Settings
          </h1>
          <p className="mt-0.5 text-xs text-gray-500 sm:text-sm dark:text-slate-400">
            Configure club profile, appearance mode, and database sync
          </p>
        </div>

        {isAdminOrPresident && (
          <button
            type="button"
            onClick={handleExportSummaryCsv}
            className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:bg-[#0d1f30] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download
              className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
              strokeWidth={2}
            />
            <span>Export CSV</span>
          </button>
        )}
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-rose-300/70 bg-rose-50 px-4 py-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            onClick={() => dispatch(clearSettingsError())}
            className="text-xs font-medium underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="rounded-xl border border-gray-200/80 bg-white p-5 lg:col-span-2 dark:border-slate-800 dark:bg-[#0d1f30]">
          <div className="mb-4 flex items-center gap-2">
            <SettingsIcon
              className="h-4 w-4 text-sky-600 dark:text-sky-400"
              strokeWidth={2}
            />
            <h2 className="text-sm font-semibold text-gray-900 dark:text-slate-100">
              Club Profile
            </h2>
          </div>

          <ClubProfileForm
            key={JSON.stringify(settings)}
            initialSettings={settings}
            saving={saving}
            canEdit={isAdminOrPresident}
            onSave={handleSaveSettings}
          />
        </section>

        <div className="space-y-4">
          <section className="rounded-xl border border-gray-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#0d1f30]">
            <h2 className="mb-3 text-sm font-semibold text-gray-900 dark:text-slate-100">
              Appearance
            </h2>
            <p className="mb-3 text-xs text-gray-500 dark:text-slate-400">
              Choose your preferred color mode.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => dispatch(setTheme("light"))}
                className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                  theme === "light"
                    ? "border-transparent bg-[#010737] text-white"
                    : "border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100 dark:border-slate-700 dark:bg-[#091723] dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                <Sun className="h-4 w-4" />
                <span>Light</span>
              </button>

              <button
                type="button"
                onClick={() => dispatch(setTheme("dark"))}
                className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                  theme === "dark"
                    ? "border-slate-700/70 bg-[#010737] text-white"
                    : "border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100 dark:border-slate-700 dark:bg-[#091723] dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                <Moon className="h-4 w-4" />
                <span>Dark</span>
              </button>
            </div>
          </section>

          <section className="rounded-xl border border-gray-200/80 bg-white p-5 dark:border-slate-800 dark:bg-[#0d1f30]">
            <div className="mb-3 flex items-center gap-2">
              <Database
                className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                strokeWidth={2}
              />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-slate-100">
                Supabase Sync
              </h2>
            </div>

            <div className="mb-3 flex items-center gap-2 text-xs text-gray-600 dark:text-slate-300">
              <span
                className={`h-2 w-2 rounded-full ${
                  isSupabaseConfigured ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              <span>
                {isSupabaseConfigured
                  ? "Connected to Supabase"
                  : "Not configured (.env missing)"}
              </span>
            </div>

            <button
              type="button"
              disabled={!isSupabaseConfigured || syncingAll}
              onClick={handleSyncAll}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-transparent bg-[#010737] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#020c54] disabled:opacity-50 dark:border-slate-700/70"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${syncingAll ? "animate-spin" : ""}`}
              />
              <span>{syncingAll ? "Syncing..." : "Sync All Data Now"}</span>
            </button>

            {syncFeedback && (
              <p className="mt-2.5 text-xs text-emerald-600 dark:text-emerald-400">
                {syncFeedback}
              </p>
            )}
          </section>
        </div>
      </div>

      {user && (
        <ScrollReveal>
          <AccountSecuritySection
            key={user.id}
            user={user}
            profile={profile}
          />
        </ScrollReveal>
      )}
    </div>
  );
}
