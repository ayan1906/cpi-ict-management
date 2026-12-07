import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  Mail,
  User,
  UserPlus,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useDispatch, useSelector } from "react-redux";
import { Link, Navigate, useLocation } from "react-router-dom";
import { EASE_SMOOTH } from "../lib/motionVariants";
import { isSupabaseConfigured } from "../lib/supabaseClient";
import {
  clearAuthError,
  selectAuthError,
  selectAuthInitialized,
  selectAuthLoading,
  selectAuthUser,
  signInWithEmail,
  signUpWithEmail,
} from "../store/slices/authSlice";
import { selectClubSettings } from "../store/slices/settingsSlice";
import { selectTheme } from "../store/slices/uiSlice";

const inputClass =
  "w-full rounded-lg border border-gray-200 bg-gray-50 py-2.5 pr-3 pl-9 text-sm text-gray-900 placeholder-gray-400 outline-none transition-all focus:border-[#010737] focus:bg-gray-50 focus:ring-2 focus:ring-[#010737]/10 dark:border-slate-700 dark:bg-[#091723] dark:text-slate-100 dark:placeholder-slate-400 dark:focus:border-indigo-400 dark:focus:bg-[#091723] dark:focus:ring-indigo-400/20";

export default function Login() {
  const dispatch = useDispatch();
  const location = useLocation();
  const theme = useSelector(selectTheme);
  const settings = useSelector(selectClubSettings);
  const user = useSelector(selectAuthUser);
  const initialized = useSelector(selectAuthInitialized);
  const loading = useSelector(selectAuthLoading);
  const authError = useSelector(selectAuthError);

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
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: EASE_SMOOTH }}
        className="w-full max-w-md rounded-2xl border border-gray-200/80 bg-white p-7 shadow-xs dark:border-slate-800 dark:bg-[#0d1f30]"
      >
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
            {mode === "signin" ? "Sign In" : "Create Account"}
          </h1>
          <p className="mt-1.5 text-xs text-gray-500 dark:text-slate-400">
            {mode === "signin"
              ? "Enter your email and password to access the club portal."
              : "Register with your name, email, and password."}
          </p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-lg bg-gray-100 p-1 dark:bg-[#091723]">
          {[
            { id: "signin", label: "Sign In" },
            { id: "signup", label: "Create Account" },
          ].map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleModeSwitch(tab.id)}
                className={`relative rounded-md py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "text-gray-900 dark:text-white"
                    : "text-gray-600 hover:text-gray-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="login-mode-pill"
                    transition={{ type: "spring", stiffness: 450, damping: 35 }}
                    className="absolute inset-0 rounded-md bg-white shadow-xs dark:bg-[#0d1f30]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {!isSupabaseConfigured && (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-300/70 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Supabase is not configured. Add{" "}
              <code className="font-semibold">VITE_SUPABASE_URL</code> and{" "}
              <code className="font-semibold">VITE_SUPABASE_ANON_KEY</code> to{" "}
              <code className="font-semibold">.env</code>.
            </span>
          </div>
        )}

        <AnimatePresence>
          {authError && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="mt-4 flex items-start justify-between gap-2 rounded-lg border border-rose-300/70 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
            >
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
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <AnimatePresence initial={false}>
            {mode === "signup" && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2, ease: EASE_SMOOTH }}
                className="overflow-hidden"
              >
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
                    placeholder="Enter your full name"
                    className={inputClass}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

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
                placeholder="you@example.com"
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
                placeholder="Enter your password"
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

          <motion.button
            type="submit"
            whileTap={{ scale: 0.99 }}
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
            <span>{mode === "signin" ? "Sign In" : "Create Account"}</span>
          </motion.button>
        </form>

        <div className="mt-6 border-t border-gray-100 pt-4 text-center dark:border-slate-800">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 dark:text-slate-300 dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Landing Page</span>
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
