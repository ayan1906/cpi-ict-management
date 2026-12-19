import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  deleteTableRow,
  fetchTableRows,
  insertTableRow,
  updateTableRow,
} from "../../lib/supabaseTable";

const TABLE = "trainers";

const formatTableError = (err) => {
  const msg = err?.message || "Failed to sync trainers.";
  if (/does not exist|could not find the table/i.test(msg)) {
    return "Trainers table not found in Supabase. Run the updated supabase/schema.sql in Supabase SQL Editor.";
  }
  return msg;
};

const mapRow = (row) => ({
  id: row.id,
  name: row.name ?? "",
  specialty: row.specialty ?? "",
  trainerType: row.trainer_type ?? "Internal",
  organization: row.organization ?? "",
  email: row.email ?? "",
  phone: row.phone ?? "",
  status: row.status ?? "Active",
  avatarUrl: row.avatar_url ?? "",
  bio: row.bio ?? "",
  createdAt: row.created_at ?? new Date().toISOString(),
});

const toDbPayload = (trainer) => ({
  name: String(trainer.name || "").trim(),
  specialty: String(trainer.specialty || "").trim(),
  trainer_type: trainer.trainerType || "Internal",
  organization: String(trainer.organization || "").trim(),
  email: String(trainer.email || "").trim(),
  phone: String(trainer.phone || "").trim(),
  status: trainer.status || "Active",
  avatar_url: String(trainer.avatarUrl || "").trim(),
  bio: String(trainer.bio || "").trim(),
});

export const fetchTrainers = createAsyncThunk(
  "trainers/fetchTrainers",
  async (_, { rejectWithValue }) => {
    try {
      const rows = await fetchTableRows(TABLE);
      return rows.map(mapRow);
    } catch (err) {
      return rejectWithValue(formatTableError(err));
    }
  }
);

export const createTrainer = createAsyncThunk(
  "trainers/createTrainer",
  async (trainer, { rejectWithValue }) => {
    try {
      const row = await insertTableRow(TABLE, toDbPayload(trainer));
      return mapRow(row);
    } catch (err) {
      return rejectWithValue(formatTableError(err));
    }
  }
);

export const editTrainer = createAsyncThunk(
  "trainers/editTrainer",
  async ({ id, ...trainer }, { rejectWithValue }) => {
    try {
      const row = await updateTableRow(TABLE, id, toDbPayload(trainer));
      return mapRow(row);
    } catch (err) {
      return rejectWithValue(formatTableError(err));
    }
  }
);

export const deleteTrainer = createAsyncThunk(
  "trainers/deleteTrainer",
  async (id, { rejectWithValue }) => {
    try {
      await deleteTableRow(TABLE, id);
      return id;
    } catch (err) {
      return rejectWithValue(formatTableError(err));
    }
  }
);

const trainersSlice = createSlice({
  name: "trainers",
  initialState: {
    items: [],
    status: "idle",
    saving: false,
    error: null,
  },
  reducers: {
    clearTrainersError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTrainers.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchTrainers.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchTrainers.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || "Failed to load trainers.";
      })
      .addCase(createTrainer.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createTrainer.fulfilled, (state, action) => {
        state.saving = false;
        if (!state.items.some((item) => item.id === action.payload.id)) {
          state.items.unshift(action.payload);
        }
      })
      .addCase(createTrainer.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to add trainer.";
      })
      .addCase(editTrainer.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(editTrainer.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.items.findIndex(
          (item) => item.id === action.payload.id
        );
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(editTrainer.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to update trainer.";
      })
      .addCase(deleteTrainer.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(deleteTrainer.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.filter((item) => item.id !== action.payload);
      })
      .addCase(deleteTrainer.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to delete trainer.";
      });
  },
});

export const { clearTrainersError } = trainersSlice.actions;

export const selectTrainers = (state) => state.trainers.items;
export const selectTrainersStatus = (state) => state.trainers.status;
export const selectTrainersSaving = (state) => state.trainers.saving;
export const selectTrainersError = (state) => state.trainers.error;

export default trainersSlice.reducer;
