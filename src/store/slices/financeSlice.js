import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  buildIncomeNotification,
  dispatchAndBroadcastNotification,
  resolveActorNameFromState,
} from "../../lib/clubNotifications";
import {
  deleteTableRow,
  fetchTableRows,
  insertTableRow,
  updateTableRow,
} from "../../lib/supabaseTable";

const INCOME_TABLE = "finance_incomes";
const EXPENSE_TABLE = "finance_expenses";

const inferIncomeSource = (category, explicitSource) => {
  if (explicitSource) return explicitSource;
  const normalized = String(category || "").trim().toLowerCase();
  if (normalized.includes("donation")) return "donation";
  if (normalized.includes("club fee") || normalized.includes("course fee")) {
    return "club_fee";
  }
  return "other";
};

const mapIncomeRow = (row) => ({
  id: row.id,
  source: row.source ?? "other",
  category:
    row.category ||
    (row.source === "club_fee"
      ? "Club Fee"
      : row.source === "donation"
        ? "Donation"
        : "Other Income"),
  description: row.title ?? "",
  amount: Math.max(0, Number(row.amount) || 0),
  party: row.party ?? "",
  date: row.entry_date ?? (row.created_at ? row.created_at.slice(0, 10) : ""),
  createdAt: row.created_at ?? new Date().toISOString(),
});

const mapExpenseRow = (row) => ({
  id: row.id,
  category: row.category ?? "General",
  description: row.title ?? "",
  amount: Math.max(0, Number(row.amount) || 0),
  party: row.party ?? "",
  date: row.entry_date ?? (row.created_at ? row.created_at.slice(0, 10) : ""),
  createdAt: row.created_at ?? new Date().toISOString(),
});

const toIncomePayload = (entry) => ({
  source: inferIncomeSource(entry.category, entry.source),
  category: String(entry.category || "Other Income").trim(),
  title: String(entry.description || entry.title || "").trim(),
  amount: Math.max(0, Number(entry.amount) || 0),
  party: String(entry.party || "").trim(),
  entry_date: entry.date || new Date().toISOString().slice(0, 10),
});

const toExpensePayload = (entry) => ({
  category: String(entry.category || "General").trim(),
  title: String(entry.description || entry.title || "").trim(),
  amount: Math.max(0, Number(entry.amount) || 0),
  party: String(entry.party || "").trim(),
  entry_date: entry.date || new Date().toISOString().slice(0, 10),
});

export const fetchFinance = createAsyncThunk(
  "finance/fetchFinance",
  async (_, { rejectWithValue }) => {
    try {
      const [incomeRows, expenseRows] = await Promise.all([
        fetchTableRows(INCOME_TABLE),
        fetchTableRows(EXPENSE_TABLE),
      ]);
      return {
        incomes: incomeRows.map(mapIncomeRow),
        expenses: expenseRows.map(mapExpenseRow),
      };
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const createIncomeInDb = createAsyncThunk(
  "finance/createIncomeInDb",
  async (entry, { dispatch, getState, rejectWithValue }) => {
    try {
      const row = await insertTableRow(INCOME_TABLE, toIncomePayload(entry));
      const mapped = mapIncomeRow(row);
      if (mapped.amount > 0) {
        const actorName = resolveActorNameFromState(getState());
        dispatchAndBroadcastNotification(
          dispatch,
          buildIncomeNotification(mapped, actorName)
        );
      }
      return mapped;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const editIncomeInDb = createAsyncThunk(
  "finance/editIncomeInDb",
  async ({ id, ...entry }, { rejectWithValue }) => {
    try {
      const row = await updateTableRow(
        INCOME_TABLE,
        id,
        toIncomePayload(entry)
      );
      return mapIncomeRow(row);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const deleteIncomeInDb = createAsyncThunk(
  "finance/deleteIncomeInDb",
  async (id, { rejectWithValue }) => {
    try {
      await deleteTableRow(INCOME_TABLE, id);
      return id;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const createExpenseInDb = createAsyncThunk(
  "finance/createExpenseInDb",
  async (entry, { rejectWithValue }) => {
    try {
      const row = await insertTableRow(EXPENSE_TABLE, toExpensePayload(entry));
      return mapExpenseRow(row);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const editExpenseInDb = createAsyncThunk(
  "finance/editExpenseInDb",
  async ({ id, ...entry }, { rejectWithValue }) => {
    try {
      const row = await updateTableRow(
        EXPENSE_TABLE,
        id,
        toExpensePayload(entry)
      );
      return mapExpenseRow(row);
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const deleteExpenseInDb = createAsyncThunk(
  "finance/deleteExpenseInDb",
  async (id, { rejectWithValue }) => {
    try {
      await deleteTableRow(EXPENSE_TABLE, id);
      return id;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

const financeSlice = createSlice({
  name: "finance",
  initialState: {
    incomes: [],
    expenses: [],
    status: "idle",
    saving: false,
    error: null,
  },
  reducers: {
    clearFinanceError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFinance.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchFinance.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.incomes = action.payload.incomes;
        state.expenses = action.payload.expenses;
      })
      .addCase(fetchFinance.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload || "Failed to load finance records.";
      })
      .addCase(createIncomeInDb.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createIncomeInDb.fulfilled, (state, action) => {
        state.saving = false;
        if (!state.incomes.some((item) => item.id === action.payload.id)) {
          state.incomes.unshift(action.payload);
        }
      })
      .addCase(createIncomeInDb.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to add income.";
      })
      .addCase(editIncomeInDb.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(editIncomeInDb.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.incomes.findIndex(
          (item) => item.id === action.payload.id
        );
        if (idx !== -1) state.incomes[idx] = action.payload;
      })
      .addCase(editIncomeInDb.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to update income.";
      })
      .addCase(deleteIncomeInDb.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(deleteIncomeInDb.fulfilled, (state, action) => {
        state.saving = false;
        state.incomes = state.incomes.filter(
          (item) => item.id !== action.payload
        );
      })
      .addCase(deleteIncomeInDb.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to delete income.";
      })
      .addCase(createExpenseInDb.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createExpenseInDb.fulfilled, (state, action) => {
        state.saving = false;
        if (!state.expenses.some((item) => item.id === action.payload.id)) {
          state.expenses.unshift(action.payload);
        }
      })
      .addCase(createExpenseInDb.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to add expense.";
      })
      .addCase(editExpenseInDb.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(editExpenseInDb.fulfilled, (state, action) => {
        state.saving = false;
        const idx = state.expenses.findIndex(
          (item) => item.id === action.payload.id
        );
        if (idx !== -1) state.expenses[idx] = action.payload;
      })
      .addCase(editExpenseInDb.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to update expense.";
      })
      .addCase(deleteExpenseInDb.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(deleteExpenseInDb.fulfilled, (state, action) => {
        state.saving = false;
        state.expenses = state.expenses.filter(
          (item) => item.id !== action.payload
        );
      })
      .addCase(deleteExpenseInDb.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload || "Failed to delete expense.";
      });
  },
});

export const { clearFinanceError } = financeSlice.actions;

export const selectIncomes = (state) => state.finance.incomes;
export const selectExpenses = (state) => state.finance.expenses;
export const selectFinanceStatus = (state) => state.finance.status;
export const selectFinanceSaving = (state) => state.finance.saving;
export const selectFinanceError = (state) => state.finance.error;

export default financeSlice.reducer;
