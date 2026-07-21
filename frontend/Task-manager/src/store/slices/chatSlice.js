import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import * as chatApi from "../../services/api/chatApi";
import { extractErrorMessage } from "../../utils/errorMessage";

export const fetchConversationsThunk = createAsyncThunk(
  "chat/fetchConversations",
  async (_, { rejectWithValue }) => {
    try {
      const res = await chatApi.listConversationsRequest();
      return res.data.conversations;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error));
    }
  }
);

export const fetchMessagesThunk = createAsyncThunk(
  "chat/fetchMessages",
  async (conversationId, { rejectWithValue }) => {
    try {
      const res = await chatApi.listMessagesRequest(conversationId);
      return { conversationId, messages: res.data.messages };
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error));
    }
  }
);

export const startDmThunk = createAsyncThunk(
  "chat/startDm",
  async (userId, { rejectWithValue }) => {
    try {
      const res = await chatApi.startDmRequest(userId);
      return res.data.conversationId;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error));
    }
  }
);

export const createGroupThunk = createAsyncThunk(
  "chat/createGroup",
  async ({ projectId, name, memberIds }, { rejectWithValue }) => {
    try {
      const res = await chatApi.createGroupRequest(projectId, { name, memberIds });
      return res.data.conversation;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error));
    }
  }
);

const initialState = {
  conversations: [],
  conversationsStatus: "idle",
  activeConversationId: null,
  messages: [],
  messagesStatus: "idle",
  typingUsers: [], // [{userId, name}] — for the currently active conversation only
  onlineUserIds: [],
};

const chatSlice = createSlice({
  name: "chat",
  initialState,
  reducers: {
    setActiveConversation: (state, action) => {
      state.activeConversationId = action.payload;
      state.messages = [];
      state.messagesStatus = "idle";
      state.typingUsers = [];
    },
    // Fired by the socket "message:receive" listener (App.jsx) for every message,
    // whether it belongs to the open conversation or not. Guarded by _id so a
    // duplicate delivery (e.g. a StrictMode double-effect briefly holding two live
    // socket connections during dev, or a reconnect replaying an ack) never shows
    // the same message twice — real-time delivery should be treated as at-least-once,
    // not exactly-once.
    receiveMessage: (state, action) => {
      const message = action.payload;
      if (
        message.conversationId === state.activeConversationId &&
        !state.messages.some((m) => m._id === message._id)
      ) {
        state.messages.push(message);
      }
      const conversation = state.conversations.find((c) => c._id === message.conversationId);
      if (conversation) {
        conversation.lastMessage = {
          content: message.content || (message.attachments?.length ? "📎 Attachment" : ""),
          sender: message.sender._id,
          createdAt: message.createdAt,
        };
        if (message.conversationId !== state.activeConversationId) {
          conversation.unreadCount = (conversation.unreadCount || 0) + 1;
        }
        // Bump to top, matching the backend's "most recent activity first" sort.
        state.conversations = [
          conversation,
          ...state.conversations.filter((c) => c._id !== conversation._id),
        ];
      }
    },
    clearUnread: (state, action) => {
      const conversation = state.conversations.find((c) => c._id === action.payload);
      if (conversation) conversation.unreadCount = 0;
    },
    setTyping: (state, action) => {
      const { conversationId, userId, name } = action.payload;
      if (conversationId !== state.activeConversationId) return;
      if (!state.typingUsers.some((u) => u.userId === userId)) {
        state.typingUsers.push({ userId, name });
      }
    },
    clearTyping: (state, action) => {
      const { conversationId, userId } = action.payload;
      if (conversationId !== state.activeConversationId) return;
      state.typingUsers = state.typingUsers.filter((u) => u.userId !== userId);
    },
    setUserOnline: (state, action) => {
      if (!state.onlineUserIds.includes(action.payload)) state.onlineUserIds.push(action.payload);
    },
    setUserOffline: (state, action) => {
      state.onlineUserIds = state.onlineUserIds.filter((id) => id !== action.payload);
    },
    markSeenLocally: (state, action) => {
      // Optimistic: reflects the recipient's own read locally without waiting on a
      // round trip, since markRead's whole point is instant unread-badge feedback.
      const conversation = state.conversations.find((c) => c._id === action.payload);
      if (conversation) conversation.unreadCount = 0;
    },
    resetChat: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchConversationsThunk.pending, (state) => {
        state.conversationsStatus = "loading";
      })
      .addCase(fetchConversationsThunk.fulfilled, (state, action) => {
        state.conversationsStatus = "succeeded";
        state.conversations = action.payload;
        // Seed presence from the REST snapshot (computed live server-side) rather
        // than waiting for a "user:online" push that may never arrive for this
        // pairing — see chat.service.listConversationsForUser.
        action.payload.forEach((conversation) => {
          if (conversation.type === "dm" && conversation.otherUser?.isOnline) {
            if (!state.onlineUserIds.includes(conversation.otherUser._id)) {
              state.onlineUserIds.push(conversation.otherUser._id);
            }
          }
        });
      })
      .addCase(fetchConversationsThunk.rejected, (state) => {
        state.conversationsStatus = "failed";
      })
      .addCase(fetchMessagesThunk.pending, (state) => {
        state.messagesStatus = "loading";
      })
      .addCase(fetchMessagesThunk.fulfilled, (state, action) => {
        if (action.payload.conversationId !== state.activeConversationId) return;
        state.messagesStatus = "succeeded";
        state.messages = action.payload.messages;
      })
      .addCase(createGroupThunk.fulfilled, (state, action) => {
        const conversation = action.payload;
        state.conversations.unshift({
          _id: conversation._id,
          type: "group",
          projectId: conversation.projectId,
          name: conversation.name,
          memberCount: conversation.participants.length,
          lastMessage: null,
          unreadCount: 0,
        });
      });
  },
});

export const {
  setActiveConversation,
  receiveMessage,
  clearUnread,
  setTyping,
  clearTyping,
  setUserOnline,
  setUserOffline,
  markSeenLocally,
  resetChat,
} = chatSlice.actions;
export default chatSlice.reducer;
