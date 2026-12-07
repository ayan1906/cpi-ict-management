import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { fetchTableRows } from "../../lib/supabaseTable";

const TABLE = "audit_logs";

const mapRow = (row) => ({
  id: row.id,
  userId: row.user_id ?? null,
  userName: row.user_name || "System",
  userEmail: row.user_email || "",
  userAvatar: row.user_avatar || "",
  userRole: row.user_role || "",
  action: row.action || "update",
  entityType: row.entity_type || "",
  entityId: row.entity_id || "",
  entityLabel: row.entity_label || "",
  summary: row.summary || "",
  changes: Array.isArray(row.changes) ? row.changes : [],
  oldData: row.old_data ?? null,
  newData: row.new_data ?? null,
  createdAt: row.created_at ?? new Date().toISOString(),
});

export const fetchHistory = createAsyncThunk(
  "history/fetchHistory",
  async (_, { rejectWithValue }) => {
    try {
      const rows = await fetchTableRows(TABLE, {
        orderBy: "created_at",
        ascending: false,
        limit: 300,
      });
      return rows.map(mapRow);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const historySlice = createSlice({
  name: "history",
  initialState: {
    items: [],
    status: "idle",
    error: null,
  },
  reducers: {
    clearHistoryError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchHistory.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchHistory.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchHistory.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || "Failed to load activity history.";
      });
  },
});

export const { clearHistoryError } = historySlice.actions;

export const selectHistory = (state) => state.history.items;
export const selectHistoryStatus = (state) => state.history.status;
export const selectHistoryError = (state) => state.history.error;

export default historySlice.reducer;
