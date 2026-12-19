import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  deleteTableRow,
  fetchTableRows,
  insertTableRow,
  updateTableRow,
} from "../../lib/supabaseTable";

const TABLE = "assets";

const formatTableError = (err) => {
  const msg = err?.message || "Failed to sync assets.";
  if (/does not exist|could not find the table/i.test(msg)) {
    return "Assets table not found in Supabase. Run the updated supabase/schema.sql in Supabase SQL Editor.";
  }
  return msg;
};

const mapRow = (row) => ({
  id: row.id,
  name: row.name ?? "",
  assetCode: row.asset_code ?? "",
  category: row.category ?? "Hardware",
  quantity: Math.max(0, Number(row.quantity) || 0),
  unitValue: Math.max(0, Number(row.unit_value) || 0),
  condition: row.condition ?? "Good",
  status: row.status ?? "Available",
  assignedTo: row.assigned_to ?? "",
  location: row.location ?? "",
  purchaseDate: row.purchase_date ?? null,
  notes: row.notes ?? "",
  createdAt: row.created_at ?? new Date().toISOString(),
});

const toDbPayload = (asset) => ({
  name: String(asset.name || "").trim(),
  asset_code: String(asset.assetCode || "").trim(),
  category: String(asset.category || "Hardware").trim(),
  quantity: Math.max(0, Math.round(Number(asset.quantity) || 0)),
  unit_value: Math.max(0, Number(asset.unitValue) || 0),
  condition: asset.condition || "Good",
  status: asset.status || "Available",
  assigned_to: String(asset.assignedTo || "").trim(),
  location: String(asset.location || "").trim(),
  purchase_date: asset.purchaseDate || null,
  notes: String(asset.notes || "").trim(),
});

export const fetchAssets = createAsyncThunk(
  "assets/fetchAssets",
  async (_, { rejectWithValue }) => {
    try {
      const rows = await fetchTableRows(TABLE);
      return rows.map(mapRow);
    } catch (err) {
      return rejectWithValue(formatTableError(err));
    }
  }
);

export const createAsset = createAsyncThunk(
  "assets/createAsset",
  async (asset, { rejectWithValue }) => {
    try {
      const row = await insertTableRow(TABLE, toDbPayload(asset));
      return mapRow(row);
    } catch (err) {
      return rejectWithValue(formatTableError(err));
    }
  }
);

export const editAsset = createAsyncThunk(
  "assets/editAsset",
  async ({ id, ...asset }, { rejectWithValue }) => {
    try {
      const row = await updateTableRow(TABLE, id, toDbPayload(asset));
      return mapRow(row);
    } catch (err) {
      return rejectWithValue(formatTableError(err));
    }
  }
);

export const deleteAsset = createAsyncThunk(
  "assets/deleteAsset",
  async (id, { rejectWithValue }) => {
    try {
      await deleteTableRow(TABLE, id);
      return id;
    } catch (err) {
      return rejectWithValue(formatTableError(err));
    }
  }
);

const assetsSlice = createSlice({
  name: "assets",
  initialState: {
    items: [],
    status: "idle",
    saving: false,
    error: null,
  },
  reducers: {
    clearAssetsError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAssets.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchAssets.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchAssets.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || "Failed to load assets.";
      })
      .addCase(createAsset.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createAsset.fulfilled, (state, action) => {
        state.saving = false;
        if (!state.items.some((item) => item.id === action.payload.id)) {
          state.items.unshift(action.payload);
        }
      })
      .addCase(createAsset.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to add asset.";
      })
      .addCase(editAsset.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(editAsset.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.items.findIndex(
          (item) => item.id === action.payload.id
        );
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(editAsset.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to update asset.";
      })
      .addCase(deleteAsset.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(deleteAsset.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.filter((item) => item.id !== action.payload);
      })
      .addCase(deleteAsset.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to delete asset.";
      });
  },
});

export const { clearAssetsError } = assetsSlice.actions;

export const selectAssets = (state) => state.assets.items;
export const selectAssetsStatus = (state) => state.assets.status;
export const selectAssetsSaving = (state) => state.assets.saving;
export const selectAssetsError = (state) => state.assets.error;

export default assetsSlice.reducer;
