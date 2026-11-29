import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="space-y-2">
      <h1 className="text-2xl font-semibold">Page Not Found</h1>
      <Link
        to="/"
        className="text-sm text-blue-600 hover:underline dark:text-blue-400"
      >
        Back to Dashboard
      </Link>
    </div>
  );
}
