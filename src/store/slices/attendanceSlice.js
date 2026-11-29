import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  deleteTableRow,
  fetchTableRows,
  insertTableRow,
  updateTableRow,
} from "../../lib/supabaseTable";

const TABLE = "attendance";

const mapRow = (row) => ({
  id: row.id,
  sessionDate:
    row.session_date ?? (row.created_at ? row.created_at.slice(0, 10) : ""),
  courseActivityId: row.course_activity_id ?? "",
  topic: row.topic ?? "",
  memberId: row.member_id ?? "",
  memberName: row.member_name ?? "",
  department: row.department ?? "",
  status: row.status ?? "Present",
  createdAt: row.created_at ?? new Date().toISOString(),
});

const toDbPayload = (entry) => ({
  session_date: entry.sessionDate || new Date().toISOString().slice(0, 10),
  course_activity_id: String(entry.courseActivityId || "").trim(),
  topic: String(entry.topic || "").trim(),
  member_id: String(entry.memberId || "").trim(),
  member_name: String(entry.memberName || "").trim(),
  department: String(entry.department || "").trim(),
  status: entry.status || "Present",
});

export const fetchAttendance = createAsyncThunk(
  "attendance/fetchAttendance",
  async (_, { rejectWithValue }) => {
    try {
      const rows = await fetchTableRows(TABLE);
      return rows.map(mapRow);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const createAttendance = createAsyncThunk(
  "attendance/createAttendance",
  async (entry, { rejectWithValue }) => {
    try {
      const row = await insertTableRow(TABLE, toDbPayload(entry));
      return mapRow(row);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const editAttendance = createAsyncThunk(
  "attendance/editAttendance",
  async ({ id, ...entry }, { rejectWithValue }) => {
    try {
      const row = await updateTableRow(TABLE, id, toDbPayload(entry));
      return mapRow(row);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const deleteAttendance = createAsyncThunk(
  "attendance/deleteAttendance",
  async (id, { rejectWithValue }) => {
    try {
      await deleteTableRow(TABLE, id);
      return id;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const attendanceSlice = createSlice({
  name: "attendance",
  initialState: {
    items: [],
    status: "idle",
    saving: false,
    error: null,
  },
  reducers: {
    clearAttendanceError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAttendance.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchAttendance.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchAttendance.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || "Failed to load attendance.";
      })
      .addCase(createAttendance.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createAttendance.fulfilled, (state, action) => {
        state.saving = false;
        if (!state.items.some((item) => item.id === action.payload.id)) {
          state.items.unshift(action.payload);
        }
      })
      .addCase(createAttendance.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to mark attendance.";
      })
      .addCase(editAttendance.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(editAttendance.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.items.findIndex(
          (item) => item.id === action.payload.id
        );
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(editAttendance.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to update attendance.";
      })
      .addCase(deleteAttendance.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(deleteAttendance.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.filter((item) => item.id !== action.payload);
      })
      .addCase(deleteAttendance.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to delete attendance.";
      });
  },
});

export const { clearAttendanceError } = attendanceSlice.actions;

export const selectAttendance = (state) => state.attendance.items;
export const selectAttendanceStatus = (state) => state.attendance.status;
export const selectAttendanceSaving = (state) => state.attendance.saving;
export const selectAttendanceError = (state) => state.attendance.error;

export default attendanceSlice.reducer;
