import { createSlice } from "@reduxjs/toolkit";

const MAX_TOASTS = 4;
const MAX_FEED_ITEMS = 30;

const initialState = {
  toasts: [],
  feed: [],
};

const notificationsSlice = createSlice({
  name: "notifications",
  initialState,
  reducers: {
    pushClubNotification(state, action) {
      const payload = action.payload || {};
      const dedupeKey = payload.dedupeKey || payload.id;
      if (!dedupeKey) return;

      const existingFeed = state.feed.find(
        (item) => item.dedupeKey === dedupeKey
      );
      if (existingFeed) {
        if (payload.actorName && !existingFeed.actorName) {
          existingFeed.actorName = payload.actorName;
        }
        const existingToast = state.toasts.find(
          (item) => item.dedupeKey === dedupeKey
        );
        if (existingToast && payload.actorName && !existingToast.actorName) {
          existingToast.actorName = payload.actorName;
        }
        return;
      }

      const item = {
        id: payload.id || dedupeKey,
        dedupeKey,
        kind: payload.kind || "task", // "task" | "money"
        badge: payload.badge || (payload.kind === "money" ? "Taka Added" : "New Task"),
        title: payload.title || "New Update",
        subtitle: payload.subtitle || "",
        meta: payload.meta || "",
        amount: typeof payload.amount === "number" ? payload.amount : null,
        priority: payload.priority || "",
        actorName: payload.actorName || "",
        linkTo: payload.linkTo || "/dashboard",
        createdAt: payload.createdAt || new Date().toISOString(),
        read: false,
      };

      state.feed.unshift(item);
      if (state.feed.length > MAX_FEED_ITEMS) {
        state.feed.length = MAX_FEED_ITEMS;
      }

      state.toasts.unshift(item);
      if (state.toasts.length > MAX_TOASTS) {
        state.toasts.length = MAX_TOASTS;
      }
    },
    dismissToast(state, action) {
      const id = action.payload;
      state.toasts = state.toasts.filter(
        (t) => t.id !== id && t.dedupeKey !== id
      );
    },
    markNotificationRead(state, action) {
      const id = action.payload;
      const target = state.feed.find(
        (item) => item.id === id || item.dedupeKey === id
      );
      if (target) {
        target.read = true;
      }
    },
    markAllNotificationsRead(state) {
      for (const item of state.feed) {
        item.read = true;
      }
    },
    clearNotificationFeed(state) {
      state.feed = [];
    },
  },
});

export const {
  pushClubNotification,
  dismissToast,
  markNotificationRead,
  markAllNotificationsRead,
  clearNotificationFeed,
} = notificationsSlice.actions;

export const selectNotificationToasts = (state) => state.notifications.toasts;
export const selectNotificationFeed = (state) => state.notifications.feed;
export const selectUnreadNotificationCount = (state) =>
  state.notifications.feed.filter((item) => !item.read).length;

export default notificationsSlice.reducer;
