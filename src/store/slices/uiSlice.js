import { createSlice } from "@reduxjs/toolkit";

const getInitialTheme = () => {
  if (typeof window === "undefined") return "light";
  const saved = window.localStorage.getItem("theme");
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
};

const initialState = {
  theme: getInitialTheme(),
  sidebarOpen: false,
  searchQuery: "",
  lastUpdated: new Date().toISOString(),
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setTheme(state, action) {
      state.theme = action.payload === "dark" ? "dark" : "light";
    },
    toggleTheme(state) {
      state.theme = state.theme === "dark" ? "light" : "dark";
    },
    openSidebar(state) {
      state.sidebarOpen = true;
    },
    closeSidebar(state) {
      state.sidebarOpen = false;
    },
    toggleSidebar(state) {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setSearchQuery(state, action) {
      state.searchQuery = action.payload;
    },
    clearSearchQuery(state) {
      state.searchQuery = "";
    },
  },
  extraReducers: (builder) => {
    builder.addMatcher(
      (action) =>
        !action.type.startsWith("ui/") &&
        !action.type.startsWith("@@") &&
        action.type.endsWith("/fulfilled"),
      (state) => {
        state.lastUpdated = new Date().toISOString();
      }
    );
  },
});

export const {
  setTheme,
  toggleTheme,
  openSidebar,
  closeSidebar,
  toggleSidebar,
  setSearchQuery,
  clearSearchQuery,
} = uiSlice.actions;

export const selectTheme = (state) => state.ui.theme;
export const selectSidebarOpen = (state) => state.ui.sidebarOpen;
export const selectSearchQuery = (state) => state.ui.searchQuery;
export const selectLastUpdated = (state) => state.ui.lastUpdated;

export default uiSlice.reducer;
