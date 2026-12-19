import {
  BookOpen,
  Boxes,
  CalendarDays,
  CheckSquare,
  ClipboardCheck,
  ExternalLink,
  GraduationCap,
  HeartHandshake,
  History,
  LayoutDashboard,
  Receipt,
  Settings,
  ShieldCheck,
  Users,
  UsersRound,
  Video,
  Wallet,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useDispatch, useSelector } from "react-redux";
import { Link, NavLink } from "react-router-dom";
import { navItems } from "../constants/navItems";
import { selectIsAdminOrPresident } from "../store/slices/authSlice";
import { selectClubSettings } from "../store/slices/settingsSlice";
import { closeSidebar, selectSidebarOpen } from "../store/slices/uiSlice";

const NAV_ICONS = {
  "/dashboard": LayoutDashboard,
  "/monthly-donation": HeartHandshake,
  "/committee": ShieldCheck,
  "/members": Users,
  "/activities": CalendarDays,
  "/tasks": CheckSquare,
  "/meetings": Video,
  "/finance": Wallet,
  "/courses": BookOpen,
  "/trainers": GraduationCap,
  "/course-fees": Receipt,
  "/assets": Boxes,
  "/attendance": ClipboardCheck,
  "/history": History,
  "/admin-access": UsersRound,
  "/settings": Settings,
};

export default function Sidebar() {
  const dispatch = useDispatch();
  const isOpen = useSelector(selectSidebarOpen);
  const settings = useSelector(selectClubSettings);
  const isAdminOrPresident = useSelector(selectIsAdminOrPresident);

  const visibleNavItems = navItems.filter(
    (item) => !item.adminOnly || isAdminOrPresident
  );

  const handleClose = () => dispatch(closeSidebar());

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-20 bg-black/40 backdrop-blur-[1px] md:hidden"
            onClick={handleClose}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-64 shrink-0 flex-col border-r border-gray-200 bg-white transition-all duration-200 md:static md:translate-x-0 dark:border-slate-800 dark:bg-[#091723] ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-gray-200 px-4 dark:border-slate-800">
          <Link
            to="/dashboard"
            onClick={handleClose}
            className="flex items-center gap-3 text-lg font-semibold text-gray-900 dark:text-slate-100"
          >
            <img
              className="h-9 w-9 rounded-full object-cover"
              src="/logo.jpg"
              alt="CPI ICT Club"
            />
            <div>
              <h1 className="text-sm leading-tight font-bold">
                {settings.clubName}
              </h1>
              <h6 className="text-xs font-normal text-gray-500 dark:text-slate-400">
                {settings.tagline}
              </h6>
            </div>
          </Link>

          <button
            type="button"
            onClick={handleClose}
            className="rounded p-1 text-gray-500 hover:bg-gray-100 md:hidden dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3">
          <ul className="space-y-1">
            {visibleNavItems.map(({ label, path }) => {
              const Icon = NAV_ICONS[path];
              return (
                <motion.li
                  key={path}
                  whileHover={{ x: 2 }}
                  transition={{ duration: 0.14 }}
                >
                  <NavLink
                    to={path}
                    end={path === "/dashboard"}
                    onClick={handleClose}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-[#010737] text-white shadow-xs"
                          : "text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                      }`
                    }
                  >
                    {Icon && <Icon className="h-4 w-4 shrink-0 opacity-85" />}
                    <span className="truncate">{label}</span>
                  </NavLink>
                </motion.li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-gray-200 p-3 dark:border-slate-800">
          <Link
            to="/"
            onClick={handleClose}
            className="flex items-center justify-between rounded-md px-3 py-2 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <span>Public Landing Page</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </aside>
    </>
  );
}
