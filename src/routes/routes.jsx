import { createBrowserRouter, Navigate } from "react-router-dom";
import MainLayouts from "../layouts/MainLayouts";
import Activities from "../pages/Activities";
import Attendance from "../pages/Attendance";
import Committee from "../pages/Committee";
import CourseFees from "../pages/CourseFees";
import Courses from "../pages/Courses";
import Dashboard from "../pages/Dashboard";
import Finance from "../pages/Finance";
import Meetings from "../pages/Meetings";
import Members from "../pages/Members";
import MonthlyDonation from "../pages/MonthlyDonation";
import NotFound from "../pages/NotFound";
import Settings from "../pages/Settings";
import Tasks from "../pages/Tasks";

const router = createBrowserRouter([
  {
    path: "/",
    element: <MainLayouts />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: "dashboard", element: <Navigate to="/" replace /> },
      { path: "monthly-donation", element: <MonthlyDonation /> },
      { path: "committee", element: <Committee /> },
      { path: "members", element: <Members /> },
      { path: "activities", element: <Activities /> },
      { path: "tasks", element: <Tasks /> },
      { path: "meetings", element: <Meetings /> },
      { path: "finance", element: <Finance /> },
      { path: "courses", element: <Courses /> },
      { path: "course-fees", element: <CourseFees /> },
      { path: "attendance", element: <Attendance /> },
      { path: "settings", element: <Settings /> },
      { path: "*", element: <NotFound /> },
    ],
  },
]);

export { router };
export default router;
