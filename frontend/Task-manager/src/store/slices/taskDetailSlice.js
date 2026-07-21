import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import * as taskApi from "../../services/api/taskApi";
import { extractErrorMessage } from "../../utils/errorMessage";

// Comments + activity for whichever single task the Task Details page currently
// shows. Kept separate from tasksSlice (which holds the task list/board data)
// since this state is meaningless outside that one page and is cleared on unmount.

export const fetchActivityThunk = createAsyncThunk(
  "taskDetail/fetchActivity",
  async (taskId, { rejectWithValue }) => {
    try {
      const res = await taskApi.getActivityRequest(taskId);
      return res.data.activity;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error));
    }
  }
);

export const fetchCommentsThunk = createAsyncThunk(
  "taskDetail/fetchComments",
  async (taskId, { rejectWithValue }) => {
    try {
      const res = await taskApi.listCommentsRequest(taskId);
      return res.data.comments;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error));
    }
  }
);

export const createCommentThunk = createAsyncThunk(
  "taskDetail/createComment",
  async ({ taskId, content, parentComment, mentions }, { dispatch, rejectWithValue }) => {
    try {
      await taskApi.createCommentRequest(taskId, { content, parentComment, mentions });
      // Re-fetch rather than splice the response in by hand — replies need to nest
      // under their parent, which buildThread on the server already solves once.
      await dispatch(fetchCommentsThunk(taskId));
      await dispatch(fetchActivityThunk(taskId));
    } catch (error) {
      const message = extractErrorMessage(error);
      return rejectWithValue(message);
    }
  }
);

export const updateCommentThunk = createAsyncThunk(
  "taskDetail/updateComment",
  async ({ taskId, commentId, content }, { dispatch, rejectWithValue }) => {
    try {
      await taskApi.updateCommentRequest(taskId, commentId, content);
      await dispatch(fetchCommentsThunk(taskId));
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error));
    }
  }
);

export const deleteCommentThunk = createAsyncThunk(
  "taskDetail/deleteComment",
  async ({ taskId, commentId }, { dispatch, rejectWithValue }) => {
    try {
      await taskApi.deleteCommentRequest(taskId, commentId);
      await dispatch(fetchCommentsThunk(taskId));
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error));
    }
  }
);

const initialState = {
  comments: [],
  commentsStatus: "idle",
  activity: [],
  activityStatus: "idle",
};

const taskDetailSlice = createSlice({
  name: "taskDetail",
  initialState,
  reducers: {
    clearTaskDetail: (state) => {
      state.comments = [];
      state.commentsStatus = "idle";
      state.activity = [];
      state.activityStatus = "idle";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCommentsThunk.pending, (state) => {
        state.commentsStatus = "loading";
      })
      .addCase(fetchCommentsThunk.fulfilled, (state, action) => {
        state.commentsStatus = "succeeded";
        state.comments = action.payload;
      })
      .addCase(fetchCommentsThunk.rejected, (state) => {
        state.commentsStatus = "failed";
      })
      .addCase(fetchActivityThunk.pending, (state) => {
        state.activityStatus = "loading";
      })
      .addCase(fetchActivityThunk.fulfilled, (state, action) => {
        state.activityStatus = "succeeded";
        state.activity = action.payload;
      })
      .addCase(fetchActivityThunk.rejected, (state) => {
        state.activityStatus = "failed";
      });
  },
});

export const { clearTaskDetail } = taskDetailSlice.actions;
export default taskDetailSlice.reducer;
