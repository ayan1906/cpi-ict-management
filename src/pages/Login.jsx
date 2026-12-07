import { useEffect, useState } from "react";
import { AlertCircle, ArrowLeft, ShieldCheck } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { Link, Navigate } from "react-router-dom";
import GoogleSignInButton from "../components/GoogleSignInButton";
import { isSupabaseConfigured } from "../lib/supabaseClient";
import {
  clearAuthError,
  selectAuthError,
  selectAuthInitialized,
  selectAuthUser,
} from "../store/slices/authSlice";
import { selectClubSettings } from "../store/slices/settingsSlice";
import { selectTheme } from "../store/slices/uiSlice";

export default function Login() {
  const dispatch = useDispatch();
  const theme = useSelector(selectTheme);
  const settings = useSelector(selectClubSettings);
  const user = useSelector(selectAuthUser);
  const initialized = useSelector(selectAuthInitialized);
  const authError = useSelector(selectAuthError);
  const [configNotice, setConfigNotice] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.style.colorScheme = theme;
  }, [theme]);

  if (initialized && user) {
    return <Navigate to="/dashboard" replace />;
  }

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
            Sign in to Club Dashboard
          </h1>
          <p className="mt-1.5 text-xs text-gray-500 dark:text-slate-400">
            Authenticate with your Google account via Supabase. Dashboard access
            and admin roles are managed by the Club President.
          </p>
        </div>

        {(authError || configNotice || !isSupabaseConfigured) && (
          <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-amber-300/70 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="flex-1">
              {authError ? (
                <div className="flex items-center justify-between gap-2">
                  <span>{authError}</span>
                  <button
                    type="button"
                    onClick={() => dispatch(clearAuthError())}
                    className="underline"
                  >
                    Dismiss
                  </button>
                </div>
              ) : (
                <span>
                  Supabase is not configured. Add{" "}
                  <code className="font-semibold">VITE_SUPABASE_URL</code> and{" "}
                  <code className="font-semibold">VITE_SUPABASE_ANON_KEY</code>{" "}
                  to <code className="font-semibold">.env</code> and enable
                  Google OAuth in Supabase.
                </span>
              )}
            </div>
          </div>
        )}

        <div className="mt-6">
          <GoogleSignInButton
            redirectPath="/dashboard"
            label="Continue with Google"
            className="w-full py-2.5"
            onUnavailable={() => setConfigNotice(true)}
          />
        </div>

        <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-gray-500 dark:text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>First user to sign in becomes Main President automatically</span>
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
