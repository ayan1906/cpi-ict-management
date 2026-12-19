import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  buildDonorNotification,
  dispatchAndBroadcastNotification,
  resolveActorNameFromState,
} from "../../lib/clubNotifications";
import {
  deleteTableRow,
  fetchTableRows,
  insertTableRow,
  updateTableRow,
} from "../../lib/supabaseTable";

const TABLE = "donors";

const getCurrentMonthKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

const mapDonorRow = (row) => ({
  id: row.id,
  name: row.name ?? "",
  amount: Math.max(0, Number(row.amount) || 0),
  month: row.month || getCurrentMonthKey(),
  note: row.note ?? "",
  createdAt: row.created_at ?? new Date().toISOString(),
});

export const fetchDonors = createAsyncThunk(
  "donations/fetchDonors",
  async (_, { rejectWithValue }) => {
    try {
      const rows = await fetchTableRows(TABLE);
      return rows.map(mapDonorRow);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const createDonorInDb = createAsyncThunk(
  "donations/createDonorInDb",
  async (donor, { dispatch, getState, rejectWithValue }) => {
    try {
      const row = await insertTableRow(TABLE, {
        name: String(donor.name || "").trim(),
        amount: Math.max(0, Number(donor.amount) || 0),
        month: donor.month || getCurrentMonthKey(),
        note: String(donor.note || "").trim(),
      });
      const mapped = mapDonorRow(row);
      if (mapped.amount > 0) {
        const actorName = resolveActorNameFromState(getState());
        dispatchAndBroadcastNotification(
          dispatch,
          buildDonorNotification(mapped, actorName)
        );
      }
      return mapped;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const updateDonorInDb = createAsyncThunk(
  "donations/updateDonorInDb",
  async ({ id, name, amount, month, note }, { rejectWithValue }) => {
    try {
      const row = await updateTableRow(TABLE, id, {
        name: String(name || "").trim(),
        amount: Math.max(0, Number(amount) || 0),
        month: month || getCurrentMonthKey(),
        note: String(note || "").trim(),
      });
      return mapDonorRow(row);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const deleteDonorInDb = createAsyncThunk(
  "donations/deleteDonorInDb",
  async (id, { rejectWithValue }) => {
    try {
      await deleteTableRow(TABLE, id);
      return id;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const initialState = {
  items: [],
  status: "idle",
  saving: false,
  error: null,
};

const donationsSlice = createSlice({
  name: "donations",
  initialState,
  reducers: {
    clearDonationError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDonors.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchDonors.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchDonors.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || "Failed to load donors.";
      })
      .addCase(createDonorInDb.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createDonorInDb.fulfilled, (state, action) => {
        state.saving = false;
        if (!state.items.some((item) => item.id === action.payload.id)) {
          state.items.unshift(action.payload);
        }
      })
      .addCase(createDonorInDb.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to add donor.";
      })
      .addCase(updateDonorInDb.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateDonorInDb.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.items.findIndex(
          (item) => item.id === action.payload.id
        );
        if (idx !== -1) {
          state.items[idx] = action.payload;
        }
      })
      .addCase(updateDonorInDb.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to update donor.";
      })
      .addCase(deleteDonorInDb.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(deleteDonorInDb.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.filter((item) => item.id !== action.payload);
      })
      .addCase(deleteDonorInDb.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to delete donor.";
      });
  },
});

export const { clearDonationError } = donationsSlice.actions;

export const selectDonors = (state) => state.donations.items;
export const selectDonationsStatus = (state) => state.donations.status;
export const selectDonationsSaving = (state) => state.donations.saving;
export const selectDonationsError = (state) => state.donations.error;

export default donationsSlice.reducer;
