import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  buildCourseFeeNotification,
  dispatchAndBroadcastNotification,
  resolveActorNameFromState,
} from "../../lib/clubNotifications";
import {
  deleteTableRow,
  fetchTableRows,
  insertTableRow,
  updateTableRow,
} from "../../lib/supabaseTable";

const TABLE = "course_fees";

const computePaymentStatus = (fee, paid, explicitStatus) => {
  if (explicitStatus) return explicitStatus;
  if (fee > 0 && paid >= fee) return "Paid";
  if (paid > 0) return "Partial";
  return "Pending";
};

const mapRow = (row) => {
  const fee = Math.max(0, Number(row.fee) || 0);
  const amountPaid = Math.max(0, Number(row.amount_paid) || 0);
  return {
    id: row.id,
    studentName: row.student_name ?? "",
    courseName: row.course_name ?? "",
    fee,
    amountPaid,
    paymentStatus: row.payment_status || computePaymentStatus(fee, amountPaid),
    paymentDate: row.payment_date ?? null,
    createdAt: row.created_at ?? new Date().toISOString(),
  };
};

const toDbPayload = (entry) => {
  const fee = Math.max(0, Number(entry.fee) || 0);
  const amountPaid = Math.max(0, Number(entry.amountPaid) || 0);
  return {
    student_name: String(entry.studentName || "").trim(),
    course_name: String(entry.courseName || "").trim(),
    fee,
    amount_paid: amountPaid,
    payment_status: computePaymentStatus(fee, amountPaid, entry.paymentStatus),
    payment_date: entry.paymentDate || null,
  };
};

export const fetchCourseFees = createAsyncThunk(
  "courseFees/fetchCourseFees",
  async (_, { rejectWithValue }) => {
    try {
      const rows = await fetchTableRows(TABLE);
      return rows.map(mapRow);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const createCourseFee = createAsyncThunk(
  "courseFees/createCourseFee",
  async (entry, { dispatch, getState, rejectWithValue }) => {
    try {
      const row = await insertTableRow(TABLE, toDbPayload(entry));
      const mapped = mapRow(row);
      if (mapped.amountPaid > 0) {
        const actorName = resolveActorNameFromState(getState());
        dispatchAndBroadcastNotification(
          dispatch,
          buildCourseFeeNotification(mapped, actorName, mapped.amountPaid)
        );
      }
      return mapped;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const editCourseFee = createAsyncThunk(
  "courseFees/editCourseFee",
  async ({ id, ...entry }, { dispatch, getState, rejectWithValue }) => {
    try {
      const prevItem = getState()?.courseFees?.items?.find((i) => i.id === id);
      const prevPaid = Number(prevItem?.amountPaid) || 0;
      const row = await updateTableRow(TABLE, id, toDbPayload(entry));
      const mapped = mapRow(row);
      const delta = mapped.amountPaid - prevPaid;
      if (delta > 0) {
        const actorName = resolveActorNameFromState(getState());
        dispatchAndBroadcastNotification(
          dispatch,
          buildCourseFeeNotification(mapped, actorName, delta)
        );
      }
      return mapped;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const deleteCourseFee = createAsyncThunk(
  "courseFees/deleteCourseFee",
  async (id, { rejectWithValue }) => {
    try {
      await deleteTableRow(TABLE, id);
      return id;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const courseFeesSlice = createSlice({
  name: "courseFees",
  initialState: {
    items: [],
    status: "idle",
    saving: false,
    error: null,
  },
  reducers: {
    clearCourseFeesError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCourseFees.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchCourseFees.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchCourseFees.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || "Failed to load course fees.";
      })
      .addCase(createCourseFee.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createCourseFee.fulfilled, (state, action) => {
        state.saving = false;
        if (!state.items.some((item) => item.id === action.payload.id)) {
          state.items.unshift(action.payload);
        }
      })
      .addCase(createCourseFee.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to add course fee.";
      })
      .addCase(editCourseFee.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(editCourseFee.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.items.findIndex(
          (item) => item.id === action.payload.id
        );
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(editCourseFee.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to update course fee.";
      })
      .addCase(deleteCourseFee.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(deleteCourseFee.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.filter((item) => item.id !== action.payload);
      })
      .addCase(deleteCourseFee.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to delete course fee.";
      });
  },
});

export const { clearCourseFeesError } = courseFeesSlice.actions;

export const selectCourseFees = (state) => state.courseFees.items;
export const selectCourseFeesStatus = (state) => state.courseFees.status;
export const selectCourseFeesSaving = (state) => state.courseFees.saving;
export const selectCourseFeesError = (state) => state.courseFees.error;

export default courseFeesSlice.reducer;
