import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  deleteTableRow,
  fetchTableRows,
  insertTableRow,
  updateTableRow,
} from "../../lib/supabaseTable";

const TABLE = "meetings";

const mapRow = (row) => ({
  id: row.id,
  meetingDate: row.meeting_date ?? null,
  meetingType: row.meeting_type ?? "General",
  agenda: row.agenda ?? "",
  decisions: row.decisions ?? "",
  followUpTasks: row.follow_up_tasks ?? "",
  nextMeeting: row.next_meeting ?? null,
  createdAt: row.created_at ?? new Date().toISOString(),
});

const toDbPayload = (meeting) => ({
  meeting_date: meeting.meetingDate || null,
  meeting_type: String(meeting.meetingType || "General").trim(),
  agenda: String(meeting.agenda || "").trim(),
  decisions: String(meeting.decisions || "").trim(),
  follow_up_tasks: String(meeting.followUpTasks || "").trim(),
  next_meeting: meeting.nextMeeting || null,
});

export const fetchMeetings = createAsyncThunk(
  "meetings/fetchMeetings",
  async (_, { rejectWithValue }) => {
    try {
      const rows = await fetchTableRows(TABLE);
      return rows.map(mapRow);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const createMeeting = createAsyncThunk(
  "meetings/createMeeting",
  async (meeting, { rejectWithValue }) => {
    try {
      const row = await insertTableRow(TABLE, toDbPayload(meeting));
      return mapRow(row);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const editMeeting = createAsyncThunk(
  "meetings/editMeeting",
  async ({ id, ...meeting }, { rejectWithValue }) => {
    try {
      const row = await updateTableRow(TABLE, id, toDbPayload(meeting));
      return mapRow(row);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const deleteMeeting = createAsyncThunk(
  "meetings/deleteMeeting",
  async (id, { rejectWithValue }) => {
    try {
      await deleteTableRow(TABLE, id);
      return id;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const meetingsSlice = createSlice({
  name: "meetings",
  initialState: {
    items: [],
    status: "idle",
    saving: false,
    error: null,
  },
  reducers: {
    clearMeetingsError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMeetings.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchMeetings.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchMeetings.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || "Failed to load meetings.";
      })
      .addCase(createMeeting.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createMeeting.fulfilled, (state, action) => {
        state.saving = false;
        if (!state.items.some((item) => item.id === action.payload.id)) {
          state.items.unshift(action.payload);
        }
      })
      .addCase(createMeeting.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to add meeting.";
      })
      .addCase(editMeeting.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(editMeeting.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.items.findIndex(
          (item) => item.id === action.payload.id
        );
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(editMeeting.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to update meeting.";
      })
      .addCase(deleteMeeting.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(deleteMeeting.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.filter((item) => item.id !== action.payload);
      })
      .addCase(deleteMeeting.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to delete meeting.";
      });
  },
});

export const { clearMeetingsError } = meetingsSlice.actions;

export const selectMeetings = (state) => state.meetings.items;
export const selectMeetingsStatus = (state) => state.meetings.status;
export const selectMeetingsSaving = (state) => state.meetings.saving;
export const selectMeetingsError = (state) => state.meetings.error;

export default meetingsSlice.reducer;
