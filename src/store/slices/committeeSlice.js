import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  deleteTableRow,
  fetchTableRows,
  insertTableRow,
  updateTableRow,
} from "../../lib/supabaseTable";

const TABLE = "committee_members";

const mapRow = (row) => ({
  id: row.id,
  name: row.name ?? "",
  designation: row.role ?? "Member",
  email: row.email ?? "",
  phone: row.phone ?? "",
  address: row.address ?? "",
  status: row.status ?? "Active",
  avatarUrl: row.avatar_url ?? "",
  session: row.session ?? "",
  createdAt: row.created_at ?? new Date().toISOString(),
});

const toDbPayload = (member) => ({
  name: String(member.name || "").trim(),
  role: String(member.designation || member.role || "Member").trim(),
  email: String(member.email || "").trim(),
  phone: String(member.phone || "").trim(),
  address: String(member.address || "").trim(),
  status: member.status || "Active",
  avatar_url: String(member.avatarUrl || "").trim(),
  session: String(member.session || "").trim(),
});

export const fetchCommitteeMembers = createAsyncThunk(
  "committee/fetchCommitteeMembers",
  async (_, { rejectWithValue }) => {
    try {
      const rows = await fetchTableRows(TABLE);
      return rows.map(mapRow);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const createCommitteeMember = createAsyncThunk(
  "committee/createCommitteeMember",
  async (member, { rejectWithValue }) => {
    try {
      const row = await insertTableRow(TABLE, toDbPayload(member));
      return mapRow(row);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const editCommitteeMember = createAsyncThunk(
  "committee/editCommitteeMember",
  async ({ id, ...member }, { rejectWithValue }) => {
    try {
      const row = await updateTableRow(TABLE, id, toDbPayload(member));
      return mapRow(row);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const deleteCommitteeMember = createAsyncThunk(
  "committee/deleteCommitteeMember",
  async (id, { rejectWithValue }) => {
    try {
      await deleteTableRow(TABLE, id);
      return id;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const committeeSlice = createSlice({
  name: "committee",
  initialState: {
    items: [],
    status: "idle",
    saving: false,
    error: null,
  },
  reducers: {
    clearCommitteeError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCommitteeMembers.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchCommitteeMembers.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchCommitteeMembers.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || "Failed to load committee members.";
      })
      .addCase(createCommitteeMember.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createCommitteeMember.fulfilled, (state, action) => {
        state.saving = false;
        if (!state.items.some((item) => item.id === action.payload.id)) {
          state.items.unshift(action.payload);
        }
      })
      .addCase(createCommitteeMember.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to add committee member.";
      })
      .addCase(editCommitteeMember.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(editCommitteeMember.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.items.findIndex(
          (item) => item.id === action.payload.id
        );
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(editCommitteeMember.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to update committee member.";
      })
      .addCase(deleteCommitteeMember.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(deleteCommitteeMember.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.filter((item) => item.id !== action.payload);
      })
      .addCase(deleteCommitteeMember.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to delete committee member.";
      });
  },
});

export const { clearCommitteeError } = committeeSlice.actions;

export const selectCommitteeMembers = (state) => state.committee.items;
export const selectCommitteeStatus = (state) => state.committee.status;
export const selectCommitteeSaving = (state) => state.committee.saving;
export const selectCommitteeError = (state) => state.committee.error;

export default committeeSlice.reducer;
