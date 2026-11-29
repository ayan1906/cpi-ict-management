import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { isSupabaseConfigured } from "../lib/supabaseClient";
import { selectClubSettings } from "../store/slices/settingsSlice";

export default function Footer() {
  const settings = useSelector(selectClubSettings);
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-gray-200/80 bg-white px-6 py-3.5 text-xs text-gray-500 transition-colors dark:border-slate-800 dark:bg-[#091723] dark:text-slate-400">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p>
          &copy; {year}{" "}
          <span className="font-medium text-gray-700 dark:text-slate-200">
            {settings.clubName}
          </span>{" "}
          &middot; {settings.tagline}
          {settings.session ? ` (${settings.session})` : ""}
        </p>

        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`h-2 w-2 rounded-full ${
                isSupabaseConfigured ? "bg-emerald-500" : "bg-amber-500"
              }`}
              aria-hidden="true"
            />
            <span>
              {isSupabaseConfigured ? "Supabase Synced" : "Setup Pending"}
            </span>
          </span>

          <Link
            to="/settings"
            className="hover:text-gray-900 dark:hover:text-slate-100"
          >
            Settings
          </Link>
        </div>
      </div>
    </footer>
  );
}
