import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  buildTaskNotification,
  dispatchAndBroadcastNotification,
  resolveActorNameFromState,
} from "../../lib/clubNotifications";
import {
  deleteTableRow,
  fetchTableRows,
  insertTableRow,
  updateTableRow,
} from "../../lib/supabaseTable";

const TABLE = "tasks";

const mapRow = (row) => ({
  id: row.id,
  title: row.title ?? "",
  assignedTo: row.assigned_to ?? "",
  taskDate: row.task_date ?? null,
  dueDate: row.due_date ?? null,
  priority: row.priority ?? "Medium",
  status: row.status ?? "open",
  description: row.description ?? "",
  createdAt: row.created_at ?? new Date().toISOString(),
});

const toDbPayload = (task) => ({
  title: String(task.title || "").trim(),
  assigned_to: String(task.assignedTo || "").trim(),
  task_date: task.taskDate || null,
  due_date: task.dueDate || null,
  priority: task.priority || "Medium",
  status: task.status || "open",
  description: String(task.description || "").trim(),
});

export const fetchTasks = createAsyncThunk(
  "tasks/fetchTasks",
  async (_, { rejectWithValue }) => {
    try {
      const rows = await fetchTableRows(TABLE);
      return rows.map(mapRow);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const createTask = createAsyncThunk(
  "tasks/createTask",
  async (task, { dispatch, getState, rejectWithValue }) => {
    try {
      const row = await insertTableRow(TABLE, toDbPayload(task));
      const mapped = mapRow(row);
      const actorName = resolveActorNameFromState(getState());
      dispatchAndBroadcastNotification(
        dispatch,
        buildTaskNotification(mapped, actorName)
      );
      return mapped;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const editTask = createAsyncThunk(
  "tasks/editTask",
  async ({ id, ...task }, { rejectWithValue }) => {
    try {
      const row = await updateTableRow(TABLE, id, toDbPayload(task));
      return mapRow(row);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const deleteTask = createAsyncThunk(
  "tasks/deleteTask",
  async (id, { rejectWithValue }) => {
    try {
      await deleteTableRow(TABLE, id);
      return id;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const tasksSlice = createSlice({
  name: "tasks",
  initialState: {
    items: [],
    status: "idle",
    saving: false,
    error: null,
  },
  reducers: {
    clearTasksError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTasks.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchTasks.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchTasks.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || "Failed to load tasks.";
      })
      .addCase(createTask.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createTask.fulfilled, (state, action) => {
        state.saving = false;
        if (!state.items.some((item) => item.id === action.payload.id)) {
          state.items.unshift(action.payload);
        }
      })
      .addCase(createTask.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to add task.";
      })
      .addCase(editTask.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(editTask.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.items.findIndex(
          (item) => item.id === action.payload.id
        );
        if (idx !== -1) state.items[idx] = action.payload;
      })
      .addCase(editTask.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to update task.";
      })
      .addCase(deleteTask.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(deleteTask.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.filter((item) => item.id !== action.payload);
      })
      .addCase(deleteTask.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to delete task.";
      });
  },
});

export const { clearTasksError } = tasksSlice.actions;

export const selectTasks = (state) => state.tasks.items;
export const selectTasksStatus = (state) => state.tasks.status;
export const selectTasksSaving = (state) => state.tasks.saving;
export const selectTasksError = (state) => state.tasks.error;

export default tasksSlice.reducer;
