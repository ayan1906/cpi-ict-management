import { Loader2 } from "lucide-react";
import { useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";
import AccessPending from "../pages/AccessPending";
import {
  selectAuthInitialized,
  selectAuthUser,
  selectHasDashboardAccess,
  selectProfileLoading,
  selectUserProfile,
} from "../store/slices/authSlice";

export default function ProtectedRoute() {
  const initialized = useSelector(selectAuthInitialized);
  const user = useSelector(selectAuthUser);
  const profile = useSelector(selectUserProfile);
  const profileLoading = useSelector(selectProfileLoading);
  const hasDashboardAccess = useSelector(selectHasDashboardAccess);

  if (!initialized || (user && profileLoading && !profile)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-gray-50 text-gray-700 dark:bg-[#091723] dark:text-slate-200">
        <Loader2 className="h-7 w-7 animate-spin text-sky-600 dark:text-sky-400" />
        <p className="text-xs font-medium">Verifying Google session...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!hasDashboardAccess) {
    return <AccessPending />;
  }

  return <Outlet />;
}
