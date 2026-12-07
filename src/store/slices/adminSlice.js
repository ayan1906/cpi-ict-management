import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { logAuditEvent } from "../../lib/auditLogger";
import { requireSupabase } from "../../lib/supabaseClient";

const mapUserRow = (row) => ({
  id: row.id,
  email: row.email ?? "",
  fullName: row.full_name ?? "",
  avatarUrl: row.avatar_url ?? "",
  role: row.role ?? "member",
  dashboardAccess: Boolean(row.dashboard_access || row.role === "president"),
  lastSignInAt: row.last_sign_in_at ?? null,
  createdAt: row.created_at ?? new Date().toISOString(),
  updatedAt: row.updated_at ?? row.created_at ?? new Date().toISOString(),
});

const mapInviteRow = (row) => ({
  id: row.id,
  email: row.email ?? "",
  role: row.role ?? "member",
  dashboardAccess: Boolean(row.dashboard_access),
  createdAt: row.created_at ?? new Date().toISOString(),
});

const ROLE_SORT_ORDER = {
  president: 0,
  admin: 1,
  member: 2,
};

const sortUsers = (users) =>
  [...users].sort((a, b) => {
    const roleDiff =
      (ROLE_SORT_ORDER[a.role] ?? 9) - (ROLE_SORT_ORDER[b.role] ?? 9);
    if (roleDiff !== 0) return roleDiff;
    if (a.dashboardAccess !== b.dashboardAccess) {
      return a.dashboardAccess ? -1 : 1;
    }
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

export const fetchAdminUsers = createAsyncThunk(
  "admin/fetchAdminUsers",
  async (_, { rejectWithValue }) => {
    try {
      const client = requireSupabase();
      const [usersRes, invitesRes] = await Promise.all([
        client
          .from("user_profiles")
          .select("*")
          .order("created_at", { ascending: true }),
        client
          .from("access_invites")
          .select("*")
          .order("created_at", { ascending: false }),
      ]);

      if (usersRes.error) throw new Error(usersRes.error.message);
      if (invitesRes.error) throw new Error(invitesRes.error.message);

      return {
        users: sortUsers((usersRes.data ?? []).map(mapUserRow)),
        invites: (invitesRes.data ?? []).map(mapInviteRow),
      };
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateUserAccessInDb = createAsyncThunk(
  "admin/updateUserAccessInDb",
  async ({ userId, role, dashboardAccess, targetUser }, { rejectWithValue }) => {
    try {
      const client = requireSupabase();
      const { data, error } = await client.rpc("update_user_access", {
        target_user_id: userId,
        new_role: role,
        new_dashboard_access: Boolean(dashboardAccess),
      });

      if (error) throw new Error(error.message);

      const mapped = mapUserRow(data);
      const label = mapped.fullName || mapped.email || "User";
      const prevRole = targetUser?.role ?? mapped.role;
      const prevAccess =
        targetUser?.dashboardAccess ?? mapped.dashboardAccess;

      const changes = [];
      if (prevRole !== mapped.role) {
        changes.push({
          field: "role",
          label: "Role",
          from: prevRole === "admin" ? "Admin" : "Member",
          to: mapped.role === "admin" ? "Admin" : "Member",
        });
      }
      if (prevAccess !== mapped.dashboardAccess) {
        changes.push({
          field: "dashboard_access",
          label: "Dashboard Access",
          from: prevAccess ? "Granted" : "No Access",
          to: mapped.dashboardAccess ? "Granted" : "No Access",
        });
      }

      const roleText = mapped.role === "admin" ? "Admin" : "Member";
      const accessText = mapped.dashboardAccess ? "Granted" : "Revoked";
      await logAuditEvent({
        action: "access_change",
        entityType: "user_profiles",
        entityId: mapped.id,
        entityLabel: label,
        summary: `Updated "${label}" (${roleText}, Dashboard Access: ${accessText})`,
        changes,
        oldData: targetUser
          ? {
              email: targetUser.email,
              role: targetUser.role,
              dashboard_access: targetUser.dashboardAccess,
            }
          : null,
        newData: {
          email: mapped.email,
          role: mapped.role,
          dashboard_access: mapped.dashboardAccess,
        },
      });

      return mapped;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const createAccessInviteInDb = createAsyncThunk(
  "admin/createAccessInviteInDb",
  async ({ email, role, dashboardAccess = true }, { rejectWithValue }) => {
    try {
      const client = requireSupabase();
      const normalizedEmail = String(email || "").trim().toLowerCase();
      if (!normalizedEmail) throw new Error("Email address is required.");

      const { data: userRes } = await client.auth.getUser();
      const { data, error } = await client
        .from("access_invites")
        .upsert(
          {
            email: normalizedEmail,
            role: role === "admin" ? "admin" : "member",
            dashboard_access: Boolean(dashboardAccess),
            invited_by: userRes?.user?.id ?? null,
          },
          { onConflict: "email" }
        )
        .select()
        .single();

      if (error) throw new Error(error.message);

      const mapped = mapInviteRow(data);
      await logAuditEvent({
        action: "access_change",
        entityType: "access_invites",
        entityId: mapped.id,
        entityLabel: mapped.email,
        summary: `Pre-authorized "${mapped.email}" as ${
          mapped.role === "admin" ? "Admin" : "Member"
        } (Dashboard Access: ${mapped.dashboardAccess ? "Yes" : "No"})`,
        newData: data,
      });

      return mapped;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const deleteAccessInviteInDb = createAsyncThunk(
  "admin/deleteAccessInviteInDb",
  async ({ id, email }, { rejectWithValue }) => {
    try {
      const client = requireSupabase();
      const { error } = await client
        .from("access_invites")
        .delete()
        .eq("id", id);

      if (error) throw new Error(error.message);

      await logAuditEvent({
        action: "access_change",
        entityType: "access_invites",
        entityId: id,
        entityLabel: email || "Invite",
        summary: `Removed pre-authorized invite for "${email || id}"`,
      });

      return id;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const adminSlice = createSlice({
  name: "admin",
  initialState: {
    users: [],
    invites: [],
    status: "idle",
    saving: false,
    error: null,
  },
  reducers: {
    clearAdminError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminUsers.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchAdminUsers.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.users = action.payload.users;
        state.invites = action.payload.invites;
      })
      .addCase(fetchAdminUsers.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || "Failed to load users.";
      })
      .addCase(updateUserAccessInDb.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateUserAccessInDb.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.users.findIndex((u) => u.id === action.payload.id);
        if (idx !== -1) {
          state.users[idx] = action.payload;
        } else {
          state.users.push(action.payload);
        }
        state.users = sortUsers(state.users);
      })
      .addCase(updateUserAccessInDb.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to update user access.";
      })
      .addCase(createAccessInviteInDb.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createAccessInviteInDb.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.invites.findIndex(
          (i) => i.id === action.payload.id || i.email === action.payload.email
        );
        if (idx !== -1) {
          state.invites[idx] = action.payload;
        } else {
          state.invites.unshift(action.payload);
        }
      })
      .addCase(createAccessInviteInDb.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to add invite.";
      })
      .addCase(deleteAccessInviteInDb.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(deleteAccessInviteInDb.fulfilled, (state, action) => {
        state.saving = false;
        state.invites = state.invites.filter((i) => i.id !== action.payload);
      })
      .addCase(deleteAccessInviteInDb.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to remove invite.";
      });
  },
});

export const { clearAdminError } = adminSlice.actions;

export const selectAdminUsers = (state) => state.admin.users;
export const selectAdminInvites = (state) => state.admin.invites;
export const selectAdminStatus = (state) => state.admin.status;
export const selectAdminSaving = (state) => state.admin.saving;
export const selectAdminError = (state) => state.admin.error;

export default adminSlice.reducer;
