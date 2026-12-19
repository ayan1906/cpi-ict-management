import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Banknote,
  ClipboardCheck,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { EASE_SMOOTH } from "../lib/motionVariants";
import {
  dismissToast,
  markNotificationRead,
  selectNotificationToasts,
} from "../store/slices/notificationsSlice";

const TOAST_DURATION_MS = 6500;

const PRIORITY_BADGE = {
  High: "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  Medium:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  Low: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300",
};

function ToastItem({ toast }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return undefined;
    const timer = window.setTimeout(() => {
      dispatch(dismissToast(toast.id));
    }, TOAST_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [dispatch, paused, toast.id]);

  const isMoney = toast.kind === "money";

  const handleOpen = () => {
    dispatch(markNotificationRead(toast.id));
    dispatch(dismissToast(toast.id));
    if (toast.linkTo) {
      navigate(toast.linkTo);
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 56, scale: 0.94 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 48, scale: 0.94 }}
      transition={{ type: "spring", stiffness: 380, damping: 28 }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      role="status"
      aria-live="polite"
      className={`pointer-events-auto relative overflow-hidden rounded-2xl border bg-white/95 p-3.5 shadow-[0_18px_40px_-14px_rgba(1,7,55,0.28)] backdrop-blur-md transition-colors dark:bg-[#0d1f30]/95 dark:shadow-[0_20px_44px_-14px_rgba(0,0,0,0.7)] ${
        isMoney
          ? "border-emerald-200/90 dark:border-emerald-500/30"
          : "border-indigo-200/90 dark:border-sky-500/30"
      }`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${
          isMoney
            ? "from-emerald-400 via-teal-500 to-cyan-400"
            : "from-sky-400 via-indigo-500 to-violet-500"
        }`}
      />

      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={handleOpen}
          className="flex min-w-0 flex-1 items-start gap-3 text-left"
        >
          <div
            className={`relative mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm ${
              isMoney
                ? "bg-gradient-to-br from-emerald-500 to-teal-600"
                : "bg-gradient-to-br from-[#010737] to-indigo-600 dark:from-sky-500 dark:to-indigo-600"
            }`}
          >
            {isMoney ? (
              <Banknote className="h-5 w-5" strokeWidth={2} />
            ) : (
              <ClipboardCheck className="h-5 w-5" strokeWidth={2} />
            )}
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span
                className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${
                  isMoney ? "bg-emerald-400" : "bg-sky-400"
                }`}
              />
              <span
                className={`relative inline-flex h-3 w-3 rounded-full border-2 border-white dark:border-[#0d1f30] ${
                  isMoney ? "bg-emerald-500" : "bg-sky-500"
                }`}
              />
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase ${
                  isMoney
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                    : "bg-indigo-50 text-indigo-700 dark:bg-sky-500/15 dark:text-sky-300"
                }`}
              >
                <Sparkles className="h-2.5 w-2.5" />
                <span>{toast.badge}</span>
              </span>

              {!isMoney && toast.priority && (
                <span
                  className={`inline-flex items-center rounded-full border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                    PRIORITY_BADGE[toast.priority] || PRIORITY_BADGE.Medium
                  }`}
                >
                  {toast.priority}
                </span>
              )}

              {isMoney && typeof toast.amount === "number" && (
                <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  +৳{Math.round(toast.amount).toLocaleString("en-US")}
                </span>
              )}
            </div>

            <p className="mt-1.5 truncate text-sm font-semibold text-gray-900 dark:text-slate-100">
              {toast.title}
            </p>

            {toast.subtitle && (
              <p className="mt-0.5 line-clamp-2 text-xs text-gray-600 dark:text-slate-300">
                {toast.subtitle}
              </p>
            )}

            <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-gray-500 dark:text-slate-400">
              <span className="inline-flex min-w-0 items-center gap-1 truncate">
                <User className="h-3 w-3 shrink-0" />
                <span className="truncate">
                  {toast.actorName ? `By ${toast.actorName}` : "Club Portal"}
                </span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-0.5 font-medium text-sky-600 dark:text-sky-400">
                <span>View</span>
                <ArrowUpRight className="h-3 w-3" />
              </span>
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => dispatch(dismissToast(toast.id))}
          aria-label="Dismiss notification"
          className="rounded-lg p-1 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {!paused && (
        <motion.div
          key={`bar-${toast.id}`}
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{
            duration: TOAST_DURATION_MS / 1000,
            ease: EASE_SMOOTH,
          }}
          style={{ transformOrigin: "left" }}
          className={`mt-2.5 h-0.5 w-full rounded-full ${
            isMoney
              ? "bg-emerald-500/70 dark:bg-emerald-400/70"
              : "bg-indigo-500/70 dark:bg-sky-400/70"
          }`}
        />
      )}
    </motion.div>
  );
}

export default function NotificationCenter() {
  const toasts = useSelector(selectNotificationToasts);

  return (
    <div
      aria-label="Live notifications"
      className="pointer-events-none fixed top-4 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} />
        ))}
      </AnimatePresence>
    </div>
  );
}
