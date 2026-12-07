import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { Link, Navigate, useLocation } from "react-router-dom";
import { isSupabaseConfigured } from "../lib/supabaseClient";
import {
  clearAuthError,
  MAIN_ADMIN_EMAIL,
  selectAuthError,
  selectAuthInitialized,
  selectAuthLoading,
  selectAuthUser,
  selectConfirmationEmail,
  signInWithEmail,
  signUpWithEmail,
} from "../store/slices/authSlice";
import { selectClubSettings } from "../store/slices/settingsSlice";
import { selectTheme } from "../store/slices/uiSlice";

const inputClass =
  "w-full rounded-lg border border-gray-200 bg-gray-50 py-2.5 pr-3 pl-9 text-sm text-gray-900 placeholder-gray-400 outline-none transition-colors focus:border-[#010737] focus:bg-white dark:border-slate-700 dark:bg-[#091723] dark:text-slate-100 dark:placeholder-slate-400 dark:focus:border-indigo-400";

export default function Login() {
  const dispatch = useDispatch();
  const location = useLocation();
  const theme = useSelector(selectTheme);
  const settings = useSelector(selectClubSettings);
  const user = useSelector(selectAuthUser);
  const initialized = useSelector(selectAuthInitialized);
  const loading = useSelector(selectAuthLoading);
  const authError = useSelector(selectAuthError);
  const confirmationEmail = useSelector(selectConfirmationEmail);

  const [mode, setMode] = useState("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const redirectTo = location.state?.from?.pathname || "/dashboard";

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.style.colorScheme = theme;
  }, [theme]);

  if (initialized && user) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleModeSwitch = (nextMode) => {
    setMode(nextMode);
    dispatch(clearAuthError());
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isSupabaseConfigured) return;

    if (mode === "signup") {
      await dispatch(signUpWithEmail({ fullName, email, password }));
    } else {
      await dispatch(signInWithEmail({ email, password }));
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 py-12 text-gray-900 dark:bg-[#091723] dark:text-slate-100">
      <div className="w-full max-w-md rounded-2xl border border-gray-200/80 bg-white p-7 shadow-xs dark:border-slate-800 dark:bg-[#0d1f30]">
        <div className="flex flex-col items-center text-center">
          <img
            src="/logo.jpg"
            alt={settings.clubName}
            className="h-14 w-14 rounded-full object-cover ring-2 ring-gray-100 dark:ring-slate-800"
          />
          <p className="mt-4 text-[11px] font-semibold tracking-wider text-sky-600 uppercase dark:text-sky-400">
            {settings.clubName}
          </p>
          <h1 className="mt-1 text-xl font-semibold text-gray-900 dark:text-white">
            {mode === "signin"
              ? "Sign in with Email"
              : "Create Member Account"}
          </h1>
          <p className="mt-1.5 text-xs text-gray-500 dark:text-slate-400">
            All logins and accounts are saved in Supabase. The Main Admin can
            see who signed in and manage dashboard access.
          </p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-lg bg-gray-100 p-1 dark:bg-[#091723]">
          <button
            type="button"
            onClick={() => handleModeSwitch("signin")}
            className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
              mode === "signin"
                ? "bg-white text-gray-900 shadow-xs dark:bg-[#0d1f30] dark:text-white"
                : "text-gray-600 hover:text-gray-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch("signup")}
            className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
              mode === "signup"
                ? "bg-white text-gray-900 shadow-xs dark:bg-[#0d1f30] dark:text-white"
                : "text-gray-600 hover:text-gray-900 dark:text-slate-400 dark:hover:text-white"
            }`}
          >
            Create Account
          </button>
        </div>

        {!isSupabaseConfigured && (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-300/70 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Supabase is not configured. Add{" "}
              <code className="font-semibold">VITE_SUPABASE_URL</code> and{" "}
              <code className="font-semibold">VITE_SUPABASE_ANON_KEY</code> to{" "}
              <code className="font-semibold">.env</code> and run{" "}
              <code className="font-semibold">supabase/schema.sql</code>.
            </span>
          </div>
        )}

        {authError && (
          <div className="mt-4 flex items-start justify-between gap-2 rounded-lg border border-rose-300/70 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
            <span className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{authError}</span>
            </span>
            <button
              type="button"
              onClick={() => dispatch(clearAuthError())}
              className="shrink-0 underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {confirmationEmail && (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-emerald-300/70 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Account created for <strong>{confirmationEmail}</strong>. Check
              your inbox to confirm your email (or disable &ldquo;Confirm
              email&rdquo; in Supabase Auth &rarr; Providers &rarr; Email), then
              sign in.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {mode === "signup" && (
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className={inputClass}
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={MAIN_ADMIN_EMAIL}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-slate-300">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete={
                  mode === "signin" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password (min 6 chars)"
                className={`${inputClass} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !isSupabaseConfigured}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#010737] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#020c54] disabled:cursor-not-allowed disabled:opacity-50 dark:border dark:border-slate-700"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : mode === "signin" ? (
              <LogIn className="h-4 w-4" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            <span>
              {mode === "signin" ? "Sign In" : "Create Account"}
            </span>
          </button>
        </form>

        <div className="mt-5 rounded-lg border border-sky-200/70 bg-sky-50/70 px-3.5 py-2.5 text-[11px] text-sky-800 dark:border-sky-500/25 dark:bg-sky-500/10 dark:text-sky-300">
          <div className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">
                Main Admin Account: {MAIN_ADMIN_EMAIL}
              </p>
              <p className="mt-0.5 opacity-90">
                You can update the Main Admin password or email anytime in
                Settings after signing in.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 border-t border-gray-100 pt-4 text-center dark:border-slate-800">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 dark:text-slate-300 dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Landing Page</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
