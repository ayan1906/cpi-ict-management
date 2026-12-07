import { Loader2, Shield } from "lucide-react";
import { useSelector } from "react-redux";
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import AccessPending from "../pages/AccessPending";
import {
  selectAuthInitialized,
  selectAuthUser,
  selectHasDashboardAccess,
  selectIsAdminOrPresident,
  selectProfileLoading,
  selectUserProfile,
} from "../store/slices/authSlice";

export default function ProtectedRoute({ requireAdmin = false }) {
  const location = useLocation();
  const initialized = useSelector(selectAuthInitialized);
  const user = useSelector(selectAuthUser);
  const profile = useSelector(selectUserProfile);
  const profileLoading = useSelector(selectProfileLoading);
  const hasDashboardAccess = useSelector(selectHasDashboardAccess);
  const isAdminOrPresident = useSelector(selectIsAdminOrPresident);

  if (!initialized || (user && profileLoading && !profile)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-gray-50 text-gray-700 dark:bg-[#091723] dark:text-slate-200">
        <Loader2 className="h-7 w-7 animate-spin text-sky-600 dark:text-sky-400" />
        <p className="text-xs font-medium">Verifying session...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!hasDashboardAccess) {
    return <AccessPending />;
  }

  if (requireAdmin && !isAdminOrPresident) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-gray-200/80 bg-white p-6 text-center dark:border-slate-800 dark:bg-[#0d1f30]">
        <Shield className="mx-auto h-10 w-10 text-amber-500" />
        <h1 className="mt-3 text-lg font-semibold text-gray-900 dark:text-white">
          Main Admin &amp; Admin Only
        </h1>
        <p className="mt-1.5 text-xs text-gray-500 dark:text-slate-400">
          This route is restricted to the Main Admin and approved Admins.
        </p>
        <Link
          to="/dashboard"
          className="mt-4 inline-flex items-center rounded-lg bg-[#010737] px-4 py-2 text-xs font-medium text-white hover:bg-[#020c54]"
        >
          Back to President&apos;s Dashboard
        </Link>
      </div>
    );
  }

  return <Outlet />;
}
