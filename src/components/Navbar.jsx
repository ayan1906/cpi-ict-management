import { useEffect, useRef, useState } from "react";
import { Home, LogOut, Menu, Moon, Search, Sun, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { navItems } from "../constants/navItems";
import { EASE_SMOOTH } from "../lib/motionVariants";
import {
  selectAuthUser,
  selectIsAdminOrPresident,
  selectUserProfile,
  signOutUser,
} from "../store/slices/authSlice";
import {
  clearSearchQuery,
  openSidebar,
  selectSearchQuery,
  selectTheme,
  setSearchQuery,
  toggleTheme,
} from "../store/slices/uiSlice";

export default function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const theme = useSelector(selectTheme);
  const searchQuery = useSelector(selectSearchQuery);
  const user = useSelector(selectAuthUser);
  const profile = useSelector(selectUserProfile);
  const isAdminOrPresident = useSelector(selectIsAdminOrPresident);

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const searchContainerRef = useRef(null);

  const searchableItems = navItems.filter(
    (item) => !item.adminOnly || isAdminOrPresident
  );

  const currentPage =
    navItems.find((item) => item.path === location.pathname)?.label ??
    "CPI ICT Club";

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredItems = normalizedQuery
    ? searchableItems.filter(
        (item) =>
          item.label.toLowerCase().includes(normalizedQuery) ||
          item.keywords.some((kw) => kw.includes(normalizedQuery))
      )
    : [];

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectPage = (path) => {
    navigate(path);
    setDropdownOpen(false);
  };

  const handleSearchKeyDown = (event) => {
    if (event.key === "Enter" && filteredItems.length > 0) {
      event.preventDefault();
      handleSelectPage(filteredItems[0].path);
    } else if (event.key === "Escape") {
      setDropdownOpen(false);
    }
  };

  const displayName = profile?.fullName || user?.fullName || user?.email || "";
  const avatarUrl = profile?.avatarUrl || user?.avatarUrl || "";
  const roleLabel =
    profile?.role === "president"
      ? "Main Admin"
      : profile?.role === "admin"
        ? "Admin"
        : "Member";

  return (
    <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b border-gray-200 bg-white px-4 transition-colors dark:border-slate-800 dark:bg-[#091723]">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => dispatch(openSidebar())}
          className="rounded-md border border-gray-200 p-1.5 text-gray-700 hover:bg-gray-100 md:hidden dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          aria-label="Open sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>

        <h2 className="hidden text-base font-semibold text-gray-900 sm:block dark:text-slate-100">
          {currentPage}
        </h2>
      </div>

      <div className="flex flex-1 items-center justify-end gap-2.5">
        <div
          ref={searchContainerRef}
          className="relative w-full max-w-[200px] sm:max-w-xs"
        >
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400 dark:text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setDropdownOpen(true)}
            onChange={(e) => {
              dispatch(setSearchQuery(e.target.value));
              setDropdownOpen(true);
            }}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search pages..."
            aria-label="Search"
            className="w-full rounded-4xl border border-gray-200 bg-gray-50 py-1.5 pr-8 pl-9 text-sm text-gray-900 placeholder-gray-400 outline-none transition-colors focus:border-[#010737] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-800"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => dispatch(clearSearchQuery())}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-slate-400 dark:hover:text-slate-200"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}

          <AnimatePresence>
            {dropdownOpen && normalizedQuery && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.16, ease: EASE_SMOOTH }}
                className="absolute right-0 left-0 mt-1.5 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg dark:border-slate-700 dark:bg-[#091723]"
              >
                {filteredItems.length > 0 ? (
                  <ul className="max-h-64 overflow-y-auto py-1">
                    {filteredItems.map((item) => (
                      <li key={item.path}>
                        <button
                          type="button"
                          onClick={() => handleSelectPage(item.path)}
                          className="flex w-full items-center justify-between px-3 py-2 text-left text-sm text-gray-700 transition-colors hover:bg-gray-100 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <span className="font-medium">{item.label}</span>
                          <span className="text-xs text-gray-400 dark:text-slate-400">
                            {item.path}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-3 py-2.5 text-sm text-gray-500 dark:text-slate-400">
                    No matching pages found.
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <Link
          to="/"
          className="hidden h-9 items-center justify-center rounded-lg border border-gray-200 bg-white px-2.5 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-100 sm:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          title="Public Landing Page"
        >
          <Home className="h-4 w-4" />
        </Link>

        <button
          type="button"
          onClick={() => dispatch(toggleTheme())}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-700 transition-colors hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300 dark:hover:bg-slate-700"
          aria-label={
            theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
          }
          title={
            theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
          }
        >
          {theme === "dark" ? (
            <Sun className="h-4 w-4" />
          ) : (
            <Moon className="h-4 w-4" />
          )}
        </button>

        {user && (
          <div className="flex items-center gap-2 border-l border-gray-200 pl-2.5 dark:border-slate-800">
            <div className="hidden items-center gap-2 lg:flex">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="h-7 w-7 rounded-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#010737] text-[11px] font-semibold text-white">
                  {(displayName || "U").charAt(0).toUpperCase()}
                </div>
              )}
              <div className="leading-tight">
                <p className="max-w-[120px] truncate text-xs font-medium text-gray-900 dark:text-slate-100">
                  {displayName}
                </p>
                <p className="text-[10px] font-semibold text-sky-600 uppercase dark:text-sky-400">
                  {roleLabel}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => dispatch(signOutUser())}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
