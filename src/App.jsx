import { useEffect } from "react";
import { MotionConfig } from "motion/react";
import { useDispatch, useSelector } from "react-redux";
import { RouterProvider } from "react-router-dom";
import { isSupabaseConfigured, supabase } from "./lib/supabaseClient";
import router from "./routes/routes";
import {
  initializeAuth,
  selectAuthUser,
  setProfileRealtime,
  setSessionFromListener,
  syncCurrentUserProfile,
} from "./store/slices/authSlice";

export default function App() {
  const dispatch = useDispatch();
  const user = useSelector(selectAuthUser);

  useEffect(() => {
    dispatch(initializeAuth());

    if (!isSupabaseConfigured || !supabase) return undefined;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      dispatch(setSessionFromListener(session));
      if (
        session?.user &&
        (event === "SIGNED_IN" ||
          event === "TOKEN_REFRESHED" ||
          event === "USER_UPDATED")
      ) {
        dispatch(syncCurrentUserProfile());
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [dispatch]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !user?.id) return undefined;

    const channel = supabase
      .channel(`user-profile-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "user_profiles",
          filter: `id=eq.${user.id}`,
        },
        (payload) => {
          if (payload?.new) {
            dispatch(setProfileRealtime(payload.new));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [dispatch, user?.id]);

  return (
    <MotionConfig reducedMotion="user">
      <RouterProvider router={router} />
    </MotionConfig>
  );
}
