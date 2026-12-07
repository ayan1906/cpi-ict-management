import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { logAuditEvent } from "../../lib/auditLogger";
import { requireSupabase } from "../../lib/supabaseClient";

const TABLE = "club_settings";
const DEFAULT_ID = "default";

const defaultSettings = {
  clubName: "CPI ICT Club",
  tagline: "Club Management",
  session: "2025-2026",
  email: "",
  campus: "Chattogram Polytechnic Institute",
};

const mapRow = (row) => ({
  clubName: row?.club_name || defaultSettings.clubName,
  tagline: row?.tagline || defaultSettings.tagline,
  session: row?.session ?? defaultSettings.session,
  email: row?.email ?? "",
  campus: row?.campus ?? defaultSettings.campus,
});

export const fetchSettings = createAsyncThunk(
  "settings/fetchSettings",
  async (_, { rejectWithValue }) => {
    try {
      const client = requireSupabase();
      const { data, error } = await client
        .from(TABLE)
        .select("*")
        .eq("id", DEFAULT_ID)
        .maybeSingle();

      if (error) throw new Error(error.message);
      return data ? mapRow(data) : defaultSettings;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const saveSettingsInDb = createAsyncThunk(
  "settings/saveSettingsInDb",
  async (values, { rejectWithValue }) => {
    try {
      const client = requireSupabase();
      const { data: prevData } = await client
        .from(TABLE)
        .select("*")
        .eq("id", DEFAULT_ID)
        .maybeSingle();

      const payload = {
        id: DEFAULT_ID,
        club_name: String(values.clubName || defaultSettings.clubName).trim(),
        tagline: String(values.tagline || defaultSettings.tagline).trim(),
        session: String(values.session || "").trim(),
        email: String(values.email || "").trim(),
        campus: String(values.campus || "").trim(),
        updated_at: new Date().toISOString(),
      };
      const { data, error } = await client
        .from(TABLE)
        .upsert(payload, { onConflict: "id" })
        .select()
        .single();

      if (error) throw new Error(error.message);

      await logAuditEvent({
        action: "settings_update",
        entityType: TABLE,
        entityId: DEFAULT_ID,
        oldData: prevData || null,
        newData: data,
      });

      return mapRow(data);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const settingsSlice = createSlice({
  name: "settings",
  initialState: {
    data: defaultSettings,
    status: "idle",
    saving: false,
    error: null,
  },
  reducers: {
    clearSettingsError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSettings.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchSettings.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.data = action.payload;
      })
      .addCase(fetchSettings.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || "Failed to load settings.";
      })
      .addCase(saveSettingsInDb.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(saveSettingsInDb.fulfilled, (state, action) => {
        state.saving = false;
        state.data = action.payload;
      })
      .addCase(saveSettingsInDb.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to save settings.";
      });
  },
});

export const { clearSettingsError } = settingsSlice.actions;

export const selectClubSettings = (state) => state.settings.data;
export const selectSettingsStatus = (state) => state.settings.status;
export const selectSettingsSaving = (state) => state.settings.saving;
export const selectSettingsError = (state) => state.settings.error;

export default settingsSlice.reducer;
