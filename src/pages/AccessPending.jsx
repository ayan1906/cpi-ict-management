import { AlertCircle, ArrowLeft, Clock, LogOut, RefreshCw } from "lucide-react";
import { motion } from "motion/react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { EASE_SMOOTH } from "../lib/motionVariants";
import {
  selectAuthUser,
  selectProfileError,
  selectProfileLoading,
  selectUserProfile,
  signOutUser,
  syncCurrentUserProfile,
} from "../store/slices/authSlice";

export default function AccessPending() {
  const dispatch = useDispatch();
  const user = useSelector(selectAuthUser);
  const profile = useSelector(selectUserProfile);
  const profileLoading = useSelector(selectProfileLoading);
  const profileError = useSelector(selectProfileError);

  const displayName =
    profile?.fullName || user?.fullName || user?.email || "Member";
  const displayEmail = profile?.email || user?.email || "";

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 py-12 text-gray-900 dark:bg-[#091723] dark:text-slate-100">
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3, ease: EASE_SMOOTH }}
        className="w-full max-w-md rounded-2xl border border-gray-200/80 bg-white p-7 shadow-xs dark:border-slate-800 dark:bg-[#0d1f30]"
      >
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
            <Clock className="h-6 w-6" />
          </div>

          <h1 className="mt-4 text-xl font-semibold text-gray-900 dark:text-white">
            Dashboard Access Pending
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-gray-500 dark:text-slate-400">
            Your email account is signed in and recorded, but the Main Admin has
            not granted dashboard access to this account yet.
          </p>
        </div>

        <div className="mt-5 flex items-center gap-3 rounded-xl border border-gray-200/80 bg-gray-50 p-3.5 dark:border-slate-800 dark:bg-[#091723]">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#010737] text-sm font-semibold text-white">
            {displayName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
              {displayName}
            </p>
            <p className="truncate text-xs text-gray-500 dark:text-slate-400">
              {displayEmail}
            </p>
          </div>
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
            Pending
          </span>
        </div>

        {profileError && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-rose-300/70 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{profileError}</span>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-2.5">
          <motion.button
            type="button"
            whileTap={{ scale: 0.99 }}
            disabled={profileLoading}
            onClick={() => dispatch(syncCurrentUserProfile())}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#010737] px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-[#020c54] disabled:opacity-50 dark:border dark:border-slate-700"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${profileLoading ? "animate-spin" : ""}`}
            />
            <span>Check Access Status</span>
          </motion.button>

          <div className="grid grid-cols-2 gap-2.5">
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Landing Page</span>
            </Link>

            <button
              type="button"
              onClick={() => dispatch(signOutUser())}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800 dark:text-rose-400 dark:hover:bg-rose-500/10"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
