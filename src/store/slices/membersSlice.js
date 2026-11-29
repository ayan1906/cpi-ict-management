import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  deleteTableRow,
  fetchTableRows,
  insertTableRow,
  updateTableRow,
} from "../../lib/supabaseTable";

const TABLE = "members";

const mapRow = (row) => ({
  id: row.id,
  name: row.name ?? "",
  designation: row.designation || row.department || "General Member",
  studentId: row.student_id ?? "",
  department: row.department ?? "",
  semester: row.semester ?? "",
  phone: row.phone ?? "",
  email: row.email ?? "",
  address: row.address ?? "",
  status: row.status ?? "Active",
  avatarUrl: row.avatar_url ?? "",
  createdAt: row.created_at ?? new Date().toISOString(),
});

const toDbPayload = (member) => ({
  name: String(member.name || "").trim(),
  designation: String(member.designation || "General Member").trim(),
  student_id: String(member.studentId || "").trim(),
  department: String(member.department || "").trim(),
  semester: String(member.semester || "").trim(),
  phone: String(member.phone || "").trim(),
  email: String(member.email || "").trim(),
  address: String(member.address || "").trim(),
  status: member.status || "Active",
  avatar_url: String(member.avatarUrl || "").trim(),
});

export const fetchMembers = createAsyncThunk(
  "members/fetchMembers",
  async (_, { rejectWithValue }) => {
    try {
      const rows = await fetchTableRows(TABLE);
      return rows.map(mapRow);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const createMember = createAsyncThunk(
  "members/createMember",
  async (member, { rejectWithValue }) => {
    try {
      const row = await insertTableRow(TABLE, toDbPayload(member));
      return mapRow(row);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const editMember = createAsyncThunk(
  "members/editMember",
  async ({ id, ...member }, { rejectWithValue }) => {
    try {
      const row = await updateTableRow(TABLE, id, toDbPayload(member));
      return mapRow(row);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const deleteMember = createAsyncThunk(
  "members/deleteMember",
  async (id, { rejectWithValue }) => {
    try {
      await deleteTableRow(TABLE, id);
      return id;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const membersSlice = createSlice({
  name: "members",
  initialState: {
    items: [],
    status: "idle",
    saving: false,
    error: null,
  },
  reducers: {
    clearMembersError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMembers.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchMembers.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchMembers.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || "Failed to load members.";
      })
      .addCase(createMember.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createMember.fulfilled, (state, action) => {
        state.saving = false;
        if (!state.items.some((item) => item.id === action.payload.id)) {
          state.items.unshift(action.payload);
        }
      })
      .addCase(createMember.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to add member.";
      })
      .addCase(editMember.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(editMember.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.items.findIndex(
          (item) => item.id === action.payload.id
        );
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(editMember.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to update member.";
      })
      .addCase(deleteMember.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(deleteMember.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.filter((item) => item.id !== action.payload);
      })
      .addCase(deleteMember.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to delete member.";
      });
  },
});

export const { clearMembersError } = membersSlice.actions;

export const selectMembers = (state) => state.members.items;
export const selectMembersStatus = (state) => state.members.status;
export const selectMembersSaving = (state) => state.members.saving;
export const selectMembersError = (state) => state.members.error;

export default membersSlice.reducer;
