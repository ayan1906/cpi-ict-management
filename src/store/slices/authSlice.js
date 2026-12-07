import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { setAuditActor } from "../../lib/auditLogger";
import {
  isSupabaseConfigured,
  requireSupabase,
  supabase,
} from "../../lib/supabaseClient";

const mapSessionUser = (user) => {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email ?? "",
    fullName:
      user.user_metadata?.full_name ||
      user.user_metadata?.name ||
      user.email?.split("@")[0] ||
      "User",
    avatarUrl:
      user.user_metadata?.avatar_url || user.user_metadata?.picture || "",
  };
};

const mapProfileRow = (row) => {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email ?? "",
    fullName: row.full_name ?? "",
    avatarUrl: row.avatar_url ?? "",
    role: row.role ?? "member",
    dashboardAccess: Boolean(row.dashboard_access || row.role === "president"),
    lastSignInAt: row.last_sign_in_at ?? null,
    createdAt: row.created_at ?? new Date().toISOString(),
  };
};

export const syncCurrentUserProfile = createAsyncThunk(
  "auth/syncCurrentUserProfile",
  async (_, { rejectWithValue }) => {
    try {
      const client = requireSupabase();
      const { data: rpcData, error: rpcError } = await client.rpc(
        "ensure_user_profile"
      );

      if (!rpcError && rpcData) {
        const mapped = mapProfileRow(rpcData);
        setAuditActor(mapped);
        return mapped;
      }

      // Fallback query if RPC is unavailable
      const { data: userRes } = await client.auth.getUser();
      const authUser = userRes?.user;
      if (!authUser) throw new Error("No active session found.");

      const { data: row, error: selectErr } = await client
        .from("user_profiles")
        .select("*")
        .eq("id", authUser.id)
        .maybeSingle();

      if (selectErr) {
        throw new Error(
          `${selectErr.message}. Run the latest supabase/schema.sql in Supabase SQL Editor.`
        );
      }
      if (!row) {
        throw new Error(
          "User profile not found. Run the latest supabase/schema.sql in Supabase SQL Editor."
        );
      }

      const mapped = mapProfileRow(row);
      setAuditActor(mapped);
      return mapped;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const initializeAuth = createAsyncThunk(
  "auth/initializeAuth",
  async (_, { dispatch, rejectWithValue }) => {
    if (!isSupabaseConfigured || !supabase) {
      setAuditActor(null);
      return { session: null, user: null };
    }

    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) throw new Error(error.message);

      const session = data?.session ?? null;
      const user = mapSessionUser(session?.user);

      if (user) {
        await dispatch(syncCurrentUserProfile());
      } else {
        setAuditActor(null);
      }

      return {
        session: session
          ? {
              accessToken: session.access_token,
              expiresAt: session.expires_at,
            }
          : null,
        user,
      };
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const signInWithGoogle = createAsyncThunk(
  "auth/signInWithGoogle",
  async (redirectPath = "/dashboard", { rejectWithValue }) => {
    try {
      const client = requireSupabase();
      const normalizedPath = redirectPath.startsWith("/")
        ? redirectPath
        : `/${redirectPath}`;
      const { error } = await client.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}${normalizedPath}`,
          queryParams: {
            prompt: "select_account",
          },
        },
      });
      if (error) throw new Error(error.message);
      return true;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const signOutUser = createAsyncThunk(
  "auth/signOutUser",
  async (_, { rejectWithValue }) => {
    try {
      if (supabase) {
        const { error } = await supabase.auth.signOut();
        if (error) throw new Error(error.message);
      }
      setAuditActor(null);
      return true;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const initialState = {
  session: null,
  user: null,
  profile: null,
  initialized: false,
  loading: false,
  profileLoading: false,
  authError: null,
  profileError: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setSessionFromListener(state, action) {
      const session = action.payload;
      if (!session?.user) {
        state.session = null;
        state.user = null;
        state.profile = null;
        state.profileError = null;
        setAuditActor(null);
      } else {
        state.session = {
          accessToken: session.access_token,
          expiresAt: session.expires_at,
        };
        state.user = mapSessionUser(session.user);
      }
      state.initialized = true;
    },
    setProfileRealtime(state, action) {
      const mapped = mapProfileRow(action.payload);
      state.profile = mapped;
      setAuditActor(mapped);
    },
    clearAuthError(state) {
      state.authError = null;
      state.profileError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(initializeAuth.pending, (state) => {
        state.loading = true;
        state.authError = null;
      })
      .addCase(initializeAuth.fulfilled, (state, action) => {
        state.loading = false;
        state.initialized = true;
        state.session = action.payload.session;
        state.user = action.payload.user;
      })
      .addCase(initializeAuth.rejected, (state, action) => {
        state.loading = false;
        state.initialized = true;
        state.authError = action.payload || "Failed to initialize session.";
      })
      .addCase(syncCurrentUserProfile.pending, (state) => {
        state.profileLoading = true;
        state.profileError = null;
      })
      .addCase(syncCurrentUserProfile.fulfilled, (state, action) => {
        state.profileLoading = false;
        state.profile = action.payload;
      })
      .addCase(syncCurrentUserProfile.rejected, (state, action) => {
        state.profileLoading = false;
        state.profileError =
          action.payload || "Failed to load user access profile.";
      })
      .addCase(signInWithGoogle.pending, (state) => {
        state.loading = true;
        state.authError = null;
      })
      .addCase(signInWithGoogle.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(signInWithGoogle.rejected, (state, action) => {
        state.loading = false;
        state.authError = action.payload || "Google sign-in failed.";
      })
      .addCase(signOutUser.fulfilled, (state) => {
        state.session = null;
        state.user = null;
        state.profile = null;
        state.authError = null;
        state.profileError = null;
      })
      .addCase(signOutUser.rejected, (state, action) => {
        state.authError = action.payload || "Failed to sign out.";
      });
  },
});

export const {
  setSessionFromListener,
  setProfileRealtime,
  clearAuthError,
} = authSlice.actions;

export const selectAuthSession = (state) => state.auth.session;
export const selectAuthUser = (state) => state.auth.user;
export const selectUserProfile = (state) => state.auth.profile;
export const selectAuthInitialized = (state) => state.auth.initialized;
export const selectAuthLoading = (state) => state.auth.loading;
export const selectProfileLoading = (state) => state.auth.profileLoading;
export const selectAuthError = (state) => state.auth.authError;
export const selectProfileError = (state) => state.auth.profileError;
export const selectUserRole = (state) => state.auth.profile?.role ?? "member";
export const selectIsPresident = (state) =>
  state.auth.profile?.role === "president";
export const selectHasDashboardAccess = (state) =>
  Boolean(
    state.auth.profile &&
      (state.auth.profile.dashboardAccess ||
        state.auth.profile.role === "president")
  );
export const selectIsAdminOrPresident = (state) =>
  Boolean(
    state.auth.profile &&
      (state.auth.profile.role === "president" ||
        (state.auth.profile.role === "admin" &&
          state.auth.profile.dashboardAccess))
  );

export default authSlice.reducer;
