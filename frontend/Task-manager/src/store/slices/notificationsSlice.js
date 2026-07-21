import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import * as notificationApi from "../../services/api/notificationApi";
import { extractErrorMessage } from "../../utils/errorMessage";

export const fetchNotificationsThunk = createAsyncThunk(
  "notifications/fetchAll",
  async (_, { rejectWithValue }) => {
    try {
      const res = await notificationApi.listNotificationsRequest();
      return res.data.notifications;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error));
    }
  }
);

export const fetchUnreadCountThunk = createAsyncThunk("notifications/fetchUnreadCount", async () => {
  const res = await notificationApi.getUnreadCountRequest();
  return res.data.count;
});

export const markNotificationReadThunk = createAsyncThunk(
  "notifications/markRead",
  async (notificationId) => {
    await notificationApi.markNotificationReadRequest(notificationId);
    return notificationId;
  }
);

export const markAllNotificationsReadThunk = createAsyncThunk("notifications/markAllRead", async () => {
  await notificationApi.markAllNotificationsReadRequest();
});

const initialState = {
  items: [],
  status: "idle",
  unreadCount: 0,
};

const notificationsSlice = createSlice({
  name: "notifications",
  initialState,
  reducers: {
    // Fired by the socket "notification:new" listener (App.jsx).
    receiveNotification: (state, action) => {
      state.items.unshift(action.payload);
      state.unreadCount += 1;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotificationsThunk.pending, (state) => {
        state.status = "loading";
      })
      .addCase(fetchNotificationsThunk.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchUnreadCountThunk.fulfilled, (state, action) => {
        state.unreadCount = action.payload;
      })
      .addCase(markNotificationReadThunk.fulfilled, (state, action) => {
        const item = state.items.find((n) => n._id === action.payload);
        if (item && !item.read) {
          item.read = true;
          state.unreadCount = Math.max(0, state.unreadCount - 1);
        }
      })
      .addCase(markAllNotificationsReadThunk.fulfilled, (state) => {
        state.items.forEach((n) => (n.read = true));
        state.unreadCount = 0;
      });
  },
});

export const { receiveNotification } = notificationsSlice.actions;
export default notificationsSlice.reducer;
