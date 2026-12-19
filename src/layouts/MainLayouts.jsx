import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useSelector } from "react-redux";
import { Outlet, useLocation } from "react-router-dom";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import NotificationCenter from "../components/NotificationCenter";
import ScrollProgressBar from "../components/ScrollProgressBar";
import Sidebar from "../components/sidebar";
import { useClubSupabaseSync } from "../hooks/useClubSupabaseSync";
import { pageTransition } from "../lib/motionVariants";
import { isSupabaseConfigured } from "../lib/supabaseClient";
import { selectTheme } from "../store/slices/uiSlice";

export default function MainLayouts() {
  const theme = useSelector(selectTheme);
  const location = useLocation();
  useClubSupabaseSync();

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    root.style.colorScheme = theme;
    window.localStorage.setItem("theme", theme);
  }, [theme]);

  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-900 transition-colors dark:bg-[#091723] dark:text-slate-100">
      <ScrollProgressBar />
      <NotificationCenter />
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar />

        <main className="flex-1 p-4 sm:p-6">
          {!isSupabaseConfigured && (
            <div className="mb-4 rounded-lg border border-amber-300/70 bg-amber-50 px-4 py-2.5 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
              Supabase is not connected yet. Add{" "}
              <code className="font-semibold">VITE_SUPABASE_URL</code> and{" "}
              <code className="font-semibold">VITE_SUPABASE_ANON_KEY</code> in{" "}
              <code className="font-semibold">.env</code> and run{" "}
              <code className="font-semibold">supabase/schema.sql</code>.
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              variants={pageTransition}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>

        <Footer />
      </div>
    </div>
  );
}
