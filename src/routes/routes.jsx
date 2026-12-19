import { createBrowserRouter } from "react-router-dom";
import ProtectedRoute from "../components/ProtectedRoute";
import MainLayouts from "../layouts/MainLayouts";
import Activities from "../pages/Activities";
import AdminAccess from "../pages/AdminAccess";
import Assets from "../pages/Assets";
import Attendance from "../pages/Attendance";
import Committee from "../pages/Committee";
import CourseFees from "../pages/CourseFees";
import Courses from "../pages/Courses";
import Dashboard from "../pages/Dashboard";
import Finance from "../pages/Finance";
import History from "../pages/History";
import Landing from "../pages/Landing";
import Login from "../pages/Login";
import Meetings from "../pages/Meetings";
import Members from "../pages/Members";
import MonthlyDonation from "../pages/MonthlyDonation";
import NotFound from "../pages/NotFound";
import Settings from "../pages/Settings";
import Tasks from "../pages/Tasks";
import Trainers from "../pages/Trainers";

const router = createBrowserRouter([
  { path: "/", element: <Landing /> },
  { path: "/login", element: <Login /> },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <MainLayouts />,
        children: [
          { path: "/dashboard", element: <Dashboard /> },
          { path: "/monthly-donation", element: <MonthlyDonation /> },
          { path: "/committee", element: <Committee /> },
          { path: "/members", element: <Members /> },
          { path: "/activities", element: <Activities /> },
          { path: "/tasks", element: <Tasks /> },
          { path: "/meetings", element: <Meetings /> },
          { path: "/finance", element: <Finance /> },
          { path: "/courses", element: <Courses /> },
          { path: "/trainers", element: <Trainers /> },
          { path: "/course-fees", element: <CourseFees /> },
          { path: "/assets", element: <Assets /> },
          { path: "/attendance", element: <Attendance /> },
          {
            element: <ProtectedRoute requireAdmin />,
            children: [
              { path: "/history", element: <History /> },
              { path: "/admin-access", element: <AdminAccess /> },
            ],
          },
          { path: "/settings", element: <Settings /> },
        ],
      },
    ],
  },
  { path: "*", element: <NotFound /> },
]);

export { router };
export default router;
