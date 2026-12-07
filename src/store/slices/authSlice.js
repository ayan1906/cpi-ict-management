import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { logAuditEvent, setAuditActor } from "../../lib/auditLogger";
import {
  isSupabaseConfigured,
  requireSupabase,
  supabase,
} from "../../lib/supabaseClient";

export const MAIN_ADMIN_EMAIL = "adasr0099@gmail.com";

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
  const isMainAdminEmail =
    String(row.email || "").trim().toLowerCase() === MAIN_ADMIN_EMAIL;
  const role = isMainAdminEmail ? "president" : row.role ?? "member";
  return {
    id: row.id,
    email: row.email ?? "",
    fullName: row.full_name ?? "",
    avatarUrl: row.avatar_url ?? "",
    role,
    dashboardAccess: Boolean(row.dashboard_access || role === "president"),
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

export const signInWithEmail = createAsyncThunk(
  "auth/signInWithEmail",
  async ({ email, password }, { dispatch, rejectWithValue }) => {
    try {
      const client = requireSupabase();
      const cleanEmail = String(email || "").trim().toLowerCase();
      if (!cleanEmail || !password) {
        throw new Error("Email and password are required.");
      }

      let { data, error } = await client.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      // Bootstrap the initial Main Admin account in Supabase Auth on first login
      if (
        error &&
        cleanEmail === MAIN_ADMIN_EMAIL &&
        password === "123456" &&
        /invalid login credentials/i.test(error.message || "")
      ) {
        const signUpRes = await client.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { full_name: "Main Admin" },
          },
        });

        if (signUpRes.error) {
          if (/already registered/i.test(signUpRes.error.message || "")) {
            throw new Error("Invalid email or password.");
          }
          throw new Error(signUpRes.error.message);
        }

        if (!signUpRes.data?.session) {
          return {
            needsConfirmation: true,
            email: cleanEmail,
            session: null,
            user: null,
          };
        }

        data = signUpRes.data;
        error = null;
      }

      if (error) throw new Error(error.message);

      const session = data?.session ?? null;
      const user = mapSessionUser(data?.user ?? session?.user);

      if (session && user) {
        const profile = await dispatch(syncCurrentUserProfile()).unwrap();
        setAuditActor(profile);
        await logAuditEvent({
          action: "login",
          entityType: "user_profiles",
          entityId: user.id,
          entityLabel: cleanEmail,
          summary: `Signed in with email (${cleanEmail})`,
        });
      }

      return {
        needsConfirmation: false,
        email: cleanEmail,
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

export const signUpWithEmail = createAsyncThunk(
  "auth/signUpWithEmail",
  async ({ fullName, email, password }, { dispatch, rejectWithValue }) => {
    try {
      const client = requireSupabase();
      const cleanEmail = String(email || "").trim().toLowerCase();
      const cleanName =
        String(fullName || "").trim() || cleanEmail.split("@")[0] || "Member";

      if (!cleanEmail || !password) {
        throw new Error("Email and password are required.");
      }
      if (password.length < 6) {
        throw new Error("Password must be at least 6 characters.");
      }

      const { data, error } = await client.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: { full_name: cleanName },
        },
      });

      if (error) throw new Error(error.message);

      if (!data?.session) {
        return {
          needsConfirmation: true,
          email: cleanEmail,
          session: null,
          user: null,
        };
      }

      const user = mapSessionUser(data.user ?? data.session.user);
      const profile = await dispatch(syncCurrentUserProfile()).unwrap();
      setAuditActor(profile);

      await logAuditEvent({
        action: "login",
        entityType: "user_profiles",
        entityId: user.id,
        entityLabel: cleanEmail,
        summary: `Registered and signed in with email (${cleanEmail})`,
      });

      return {
        needsConfirmation: false,
        email: cleanEmail,
        session: {
          accessToken: data.session.access_token,
          expiresAt: data.session.expires_at,
        },
        user,
      };
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateAccountCredentials = createAsyncThunk(
  "auth/updateAccountCredentials",
  async ({ fullName, email, newPassword }, { dispatch, getState, rejectWithValue }) => {
    try {
      const client = requireSupabase();
      const currentUser = getState().auth.user;
      const updatePayload = {};

      if (fullName && fullName.trim()) {
        updatePayload.data = { full_name: fullName.trim() };
      }
      if (
        email &&
        email.trim().toLowerCase() !==
          String(currentUser?.email || "").trim().toLowerCase()
      ) {
        updatePayload.email = email.trim().toLowerCase();
      }
      if (newPassword) {
        if (newPassword.length < 6) {
          throw new Error("New password must be at least 6 characters.");
        }
        updatePayload.password = newPassword;
      }

      if (Object.keys(updatePayload).length === 0) {
        throw new Error("Nothing to update.");
      }

      const { data, error } = await client.auth.updateUser(updatePayload);
      if (error) throw new Error(error.message);

      if (fullName && fullName.trim() && currentUser?.id) {
        await client
          .from("user_profiles")
          .update({
            full_name: fullName.trim(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", currentUser.id);
      }

      await dispatch(syncCurrentUserProfile());

      await logAuditEvent({
        action: "settings_update",
        entityType: "user_profiles",
        entityId: currentUser?.id || "",
        entityLabel: currentUser?.email || "Account",
        summary: `Updated account credentials (${[
          fullName?.trim() ? "Name" : null,
          updatePayload.email ? "Email" : null,
          newPassword ? "Password" : null,
        ]
          .filter(Boolean)
          .join(", ")})`,
      });

      return {
        user: mapSessionUser(data?.user),
        emailChanged: Boolean(updatePayload.email),
      };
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
  confirmationEmail: "",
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
      state.confirmationEmail = "";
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
      .addCase(signInWithEmail.pending, (state) => {
        state.loading = true;
        state.authError = null;
        state.confirmationEmail = "";
      })
      .addCase(signInWithEmail.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload.needsConfirmation) {
          state.confirmationEmail = action.payload.email;
        } else {
          state.session = action.payload.session;
          state.user = action.payload.user;
        }
      })
      .addCase(signInWithEmail.rejected, (state, action) => {
        state.loading = false;
        state.authError = action.payload || "Email sign-in failed.";
      })
      .addCase(signUpWithEmail.pending, (state) => {
        state.loading = true;
        state.authError = null;
        state.confirmationEmail = "";
      })
      .addCase(signUpWithEmail.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload.needsConfirmation) {
          state.confirmationEmail = action.payload.email;
        } else {
          state.session = action.payload.session;
          state.user = action.payload.user;
        }
      })
      .addCase(signUpWithEmail.rejected, (state, action) => {
        state.loading = false;
        state.authError = action.payload || "Registration failed.";
      })
      .addCase(updateAccountCredentials.fulfilled, (state, action) => {
        if (action.payload.user) {
          state.user = action.payload.user;
        }
      })
      .addCase(signOutUser.fulfilled, (state) => {
        state.session = null;
        state.user = null;
        state.profile = null;
        state.authError = null;
        state.profileError = null;
        state.confirmationEmail = "";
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
export const selectConfirmationEmail = (state) => state.auth.confirmationEmail;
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
