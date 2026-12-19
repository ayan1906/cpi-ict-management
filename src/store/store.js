import { configureStore } from "@reduxjs/toolkit";
import activitiesReducer from "./slices/activitiesSlice";
import adminReducer from "./slices/adminSlice";
import assetsReducer from "./slices/assetsSlice";
import attendanceReducer from "./slices/attendanceSlice";
import authReducer from "./slices/authSlice";
import committeeReducer from "./slices/committeeSlice";
import courseFeesReducer from "./slices/courseFeesSlice";
import coursesReducer from "./slices/coursesSlice";
import donationsReducer from "./slices/donationsSlice";
import financeReducer from "./slices/financeSlice";
import historyReducer from "./slices/historySlice";
import meetingsReducer from "./slices/meetingsSlice";
import membersReducer from "./slices/membersSlice";
import notificationsReducer from "./slices/notificationsSlice";
import settingsReducer from "./slices/settingsSlice";
import tasksReducer from "./slices/tasksSlice";
import trainersReducer from "./slices/trainersSlice";
import uiReducer from "./slices/uiSlice";

export const store = configureStore({
  reducer: {
    ui: uiReducer,
    auth: authReducer,
    admin: adminReducer,
    history: historyReducer,
    settings: settingsReducer,
    committee: committeeReducer,
    members: membersReducer,
    activities: activitiesReducer,
    tasks: tasksReducer,
    meetings: meetingsReducer,
    courses: coursesReducer,
    courseFees: courseFeesReducer,
    attendance: attendanceReducer,
    finance: financeReducer,
    donations: donationsReducer,
    trainers: trainersReducer,
    assets: assetsReducer,
    notifications: notificationsReducer,
  },
});

export default store;
