import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 text-center text-gray-900 dark:bg-[#091723] dark:text-slate-100">
      <h1 className="text-2xl font-semibold">Page Not Found</h1>
      <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
        The page you are looking for does not exist.
      </p>
      <div className="mt-4 flex items-center gap-3">
        <Link
          to="/"
          className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100 dark:border-slate-700 dark:bg-[#0d1f30] dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Landing Page
        </Link>
        <Link
          to="/dashboard"
          className="rounded-lg bg-[#010737] px-4 py-2 text-xs font-medium text-white hover:bg-[#020c54]"
        >
          President&apos;s Dashboard
        </Link>
      </div>
    </div>
  );
}
