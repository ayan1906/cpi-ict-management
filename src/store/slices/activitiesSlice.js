import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  deleteTableRow,
  fetchTableRows,
  insertTableRow,
  updateTableRow,
} from "../../lib/supabaseTable";

const TABLE = "activities";

const mapRow = (row) => ({
  id: row.id,
  title: row.title ?? "",
  category: row.category ?? "",
  status: row.status ?? "planned",
  scheduledDate: row.scheduled_date ?? null,
  actualDate: row.actual_date ?? null,
  responsiblePerson: row.responsible_person ?? "",
  description: row.description ?? "",
  createdAt: row.created_at ?? new Date().toISOString(),
});

const toDbPayload = (activity) => ({
  title: String(activity.title || "").trim(),
  category: String(activity.category || "").trim(),
  status: activity.status || "planned",
  scheduled_date: activity.scheduledDate || null,
  actual_date: activity.actualDate || null,
  responsible_person: String(activity.responsiblePerson || "").trim(),
  description: String(activity.description || "").trim(),
});

export const fetchActivities = createAsyncThunk(
  "activities/fetchActivities",
  async (_, { rejectWithValue }) => {
    try {
      const rows = await fetchTableRows(TABLE);
      return rows.map(mapRow);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const createActivity = createAsyncThunk(
  "activities/createActivity",
  async (activity, { rejectWithValue }) => {
    try {
      const row = await insertTableRow(TABLE, toDbPayload(activity));
      return mapRow(row);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const editActivity = createAsyncThunk(
  "activities/editActivity",
  async ({ id, ...activity }, { rejectWithValue }) => {
    try {
      const row = await updateTableRow(TABLE, id, toDbPayload(activity));
      return mapRow(row);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const deleteActivity = createAsyncThunk(
  "activities/deleteActivity",
  async (id, { rejectWithValue }) => {
    try {
      await deleteTableRow(TABLE, id);
      return id;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const activitiesSlice = createSlice({
  name: "activities",
  initialState: {
    items: [],
    status: "idle",
    saving: false,
    error: null,
  },
  reducers: {
    clearActivitiesError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchActivities.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchActivities.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchActivities.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || "Failed to load activities.";
      })
      .addCase(createActivity.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createActivity.fulfilled, (state, action) => {
        state.saving = false;
        if (!state.items.some((item) => item.id === action.payload.id)) {
          state.items.unshift(action.payload);
        }
      })
      .addCase(createActivity.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to add activity.";
      })
      .addCase(editActivity.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(editActivity.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.items.findIndex(
          (item) => item.id === action.payload.id
        );
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(editActivity.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to update activity.";
      })
      .addCase(deleteActivity.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(deleteActivity.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.filter((item) => item.id !== action.payload);
      })
      .addCase(deleteActivity.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to delete activity.";
      });
  },
});

export const { clearActivitiesError } = activitiesSlice.actions;

export const selectActivities = (state) => state.activities.items;
export const selectActivitiesStatus = (state) => state.activities.status;
export const selectActivitiesSaving = (state) => state.activities.saving;
export const selectActivitiesError = (state) => state.activities.error;

export default activitiesSlice.reducer;
