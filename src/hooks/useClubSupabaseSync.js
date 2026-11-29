import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { isSupabaseConfigured, supabase } from "../lib/supabaseClient";
import { fetchActivities } from "../store/slices/activitiesSlice";
import { fetchAttendance } from "../store/slices/attendanceSlice";
import { fetchCommitteeMembers } from "../store/slices/committeeSlice";
import { fetchCourseFees } from "../store/slices/courseFeesSlice";
import { fetchCourses } from "../store/slices/coursesSlice";
import { fetchDonors } from "../store/slices/donationsSlice";
import { fetchFinance } from "../store/slices/financeSlice";
import { fetchMeetings } from "../store/slices/meetingsSlice";
import { fetchMembers } from "../store/slices/membersSlice";
import { fetchSettings } from "../store/slices/settingsSlice";
import { fetchTasks } from "../store/slices/tasksSlice";

export function useClubSupabaseSync() {
  const dispatch = useDispatch();

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined;

    dispatch(fetchDonors());
    dispatch(fetchCommitteeMembers());
    dispatch(fetchMembers());
    dispatch(fetchActivities());
    dispatch(fetchTasks());
    dispatch(fetchMeetings());
    dispatch(fetchCourses());
    dispatch(fetchCourseFees());
    dispatch(fetchAttendance());
    dispatch(fetchFinance());
    dispatch(fetchSettings());

    const tableHandlers = [
      ["donors", () => dispatch(fetchDonors())],
      ["committee_members", () => dispatch(fetchCommitteeMembers())],
      ["members", () => dispatch(fetchMembers())],
      ["activities", () => dispatch(fetchActivities())],
      ["tasks", () => dispatch(fetchTasks())],
      ["meetings", () => dispatch(fetchMeetings())],
      ["courses", () => dispatch(fetchCourses())],
      ["course_fees", () => dispatch(fetchCourseFees())],
      ["attendance", () => dispatch(fetchAttendance())],
      ["finance_incomes", () => dispatch(fetchFinance())],
      ["finance_expenses", () => dispatch(fetchFinance())],
      ["club_settings", () => dispatch(fetchSettings())],
    ];

    const channel = supabase.channel("club-db-realtime");
    for (const [table, handler] of tableHandlers) {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        handler
      );
    }
    channel.subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [dispatch]);
}
