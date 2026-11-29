import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  deleteTableRow,
  fetchTableRows,
  insertTableRow,
  updateTableRow,
} from "../../lib/supabaseTable";

const TABLE = "courses";

const mapRow = (row) => ({
  id: row.id,
  courseName: row.course_name ?? "",
  trainer: row.trainer ?? "",
  targetSemester: row.target_semester ?? "",
  startDate: row.start_date ?? null,
  endDate: row.end_date ?? null,
  schedule: row.schedule ?? "",
  fee: Math.max(0, Number(row.fee) || 0),
  createdAt: row.created_at ?? new Date().toISOString(),
});

const toDbPayload = (course) => ({
  course_name: String(course.courseName || "").trim(),
  trainer: String(course.trainer || "").trim(),
  target_semester: String(course.targetSemester || "").trim(),
  start_date: course.startDate || null,
  end_date: course.endDate || null,
  schedule: String(course.schedule || "").trim(),
  fee: Math.max(0, Number(course.fee) || 0),
});

export const fetchCourses = createAsyncThunk(
  "courses/fetchCourses",
  async (_, { rejectWithValue }) => {
    try {
      const rows = await fetchTableRows(TABLE);
      return rows.map(mapRow);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const createCourse = createAsyncThunk(
  "courses/createCourse",
  async (course, { rejectWithValue }) => {
    try {
      const row = await insertTableRow(TABLE, toDbPayload(course));
      return mapRow(row);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const editCourse = createAsyncThunk(
  "courses/editCourse",
  async ({ id, ...course }, { rejectWithValue }) => {
    try {
      const row = await updateTableRow(TABLE, id, toDbPayload(course));
      return mapRow(row);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const deleteCourse = createAsyncThunk(
  "courses/deleteCourse",
  async (id, { rejectWithValue }) => {
    try {
      await deleteTableRow(TABLE, id);
      return id;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const coursesSlice = createSlice({
  name: "courses",
  initialState: {
    items: [],
    status: "idle",
    saving: false,
    error: null,
  },
  reducers: {
    clearCoursesError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCourses.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchCourses.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchCourses.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || "Failed to load courses.";
      })
      .addCase(createCourse.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createCourse.fulfilled, (state, action) => {
        state.saving = false;
        if (!state.items.some((item) => item.id === action.payload.id)) {
          state.items.unshift(action.payload);
        }
      })
      .addCase(createCourse.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to add course.";
      })
      .addCase(editCourse.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(editCourse.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.items.findIndex(
          (item) => item.id === action.payload.id
        );
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(editCourse.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to update course.";
      })
      .addCase(deleteCourse.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(deleteCourse.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.filter((item) => item.id !== action.payload);
      })
      .addCase(deleteCourse.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to delete course.";
      });
  },
});

export const { clearCoursesError } = coursesSlice.actions;

export const selectCourses = (state) => state.courses.items;
export const selectCoursesStatus = (state) => state.courses.status;
export const selectCoursesSaving = (state) => state.courses.saving;
export const selectCoursesError = (state) => state.courses.error;

export default coursesSlice.reducer;
