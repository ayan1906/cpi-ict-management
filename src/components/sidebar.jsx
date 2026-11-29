import { X } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { NavLink } from "react-router-dom";
import { navItems } from "../constants/navItems";
import { selectClubSettings } from "../store/slices/settingsSlice";
import { closeSidebar, selectSidebarOpen } from "../store/slices/uiSlice";

export default function Sidebar() {
  const dispatch = useDispatch();
  const isOpen = useSelector(selectSidebarOpen);
  const settings = useSelector(selectClubSettings);

  const handleClose = () => dispatch(closeSidebar());

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/40 md:hidden"
          onClick={handleClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-64 shrink-0 flex-col border-r border-gray-200 bg-white transition-all duration-200 md:static md:translate-x-0 dark:border-slate-800 dark:bg-[#091723] ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-14 items-center justify-between border-b border-gray-200 px-4 dark:border-slate-800">
          <span className="flex items-center gap-3 text-lg font-semibold text-gray-900 dark:text-slate-100">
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
          </span>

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
            {navItems.map(({ label, path }) => (
              <li key={path}>
                <NavLink
                  to={path}
                  end={path === "/"}
                  onClick={handleClose}
                  className={({ isActive }) =>
                    `block rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-[#010737] text-white"
                        : "text-gray-700 hover:bg-gray-100 hover:text-gray-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                    }`
                  }
                >
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
    </>
  );
}
