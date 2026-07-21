import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import toast from "react-hot-toast";
import * as taskApi from "../../services/api/taskApi";
import { extractErrorMessage } from "../../utils/errorMessage";

export const fetchTasksThunk = createAsyncThunk(
  "tasks/fetchAll",
  async (projectId, { rejectWithValue }) => {
    try {
      const res = await taskApi.listTasksRequest(projectId);
      return res.data.tasks;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error));
    }
  }
);

// Fetches a single task fresh from the server (the Task Details page's source of
// truth) and upserts it into the same `items` array the Kanban board reads from, so
// both views always agree on one copy of a given task.
export const fetchTaskThunk = createAsyncThunk(
  "tasks/fetchOne",
  async (taskId, { rejectWithValue }) => {
    try {
      const res = await taskApi.getTaskRequest(taskId);
      return res.data.task;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error));
    }
  }
);

export const createTaskThunk = createAsyncThunk(
  "tasks/create",
  async ({ projectId, data }, { rejectWithValue }) => {
    try {
      const res = await taskApi.createTaskRequest(projectId, data);
      return res.data.task;
    } catch (error) {
      const message = extractErrorMessage(error);
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const updateTaskThunk = createAsyncThunk(
  "tasks/update",
  async ({ taskId, data }, { rejectWithValue }) => {
    try {
      const res = await taskApi.updateTaskRequest(taskId, data);
      toast.success("Task updated");
      return res.data.task;
    } catch (error) {
      const message = extractErrorMessage(error);
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

// Optimistically moves the card immediately (see the reducer below); on failure the
// board is re-synced from the server response/refetch so it never sticks in a wrong state.
export const updateTaskStatusThunk = createAsyncThunk(
  "tasks/updateStatus",
  async ({ taskId, status, order, projectId }, { rejectWithValue }) => {
    try {
      const res = await taskApi.updateTaskStatusRequest(taskId, status, order);
      return res.data.task;
    } catch (error) {
      toast.error(extractErrorMessage(error));
      return rejectWithValue({ projectId });
    }
  }
);

export const deleteTaskThunk = createAsyncThunk(
  "tasks/delete",
  async (taskId, { rejectWithValue }) => {
    try {
      await taskApi.deleteTaskRequest(taskId);
      return taskId;
    } catch (error) {
      const message = extractErrorMessage(error);
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const uploadAttachmentThunk = createAsyncThunk(
  "tasks/uploadAttachment",
  async ({ taskId, file }, { rejectWithValue }) => {
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await taskApi.uploadTaskAttachmentRequest(taskId, formData);
      toast.success("File uploaded");
      return res.data.task;
    } catch (error) {
      const message = extractErrorMessage(error);
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const deleteAttachmentThunk = createAsyncThunk(
  "tasks/deleteAttachment",
  async ({ taskId, attachmentId }, { rejectWithValue }) => {
    try {
      const res = await taskApi.deleteTaskAttachmentRequest(taskId, attachmentId);
      return res.data.task;
    } catch (error) {
      const message = extractErrorMessage(error);
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const addSubtaskThunk = createAsyncThunk(
  "tasks/addSubtask",
  async ({ taskId, title }, { rejectWithValue }) => {
    try {
      const res = await taskApi.addSubtaskRequest(taskId, title);
      return res.data.task;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error));
    }
  }
);

export const toggleSubtaskThunk = createAsyncThunk(
  "tasks/toggleSubtask",
  async ({ taskId, subtaskId }, { rejectWithValue }) => {
    try {
      const res = await taskApi.toggleSubtaskRequest(taskId, subtaskId);
      return res.data.task;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error));
    }
  }
);

const initialState = {
  items: [],
  status: "idle",
  error: null,
};

const replaceTask = (state, task) => {
  const index = state.items.findIndex((t) => t._id === task._id);
  if (index !== -1) state.items[index] = task;
};

const tasksSlice = createSlice({
  name: "tasks",
  initialState,
  reducers: {
    clearTasks: (state) => {
      state.items = [];
      state.status = "idle";
    },
    // Fired by the Kanban board immediately on drop, before the API call resolves.
    moveTaskOptimistic: (state, action) => {
      const { taskId, status, order } = action.payload;
      const task = state.items.find((t) => t._id === taskId);
      if (task) {
        task.status = status;
        task.order = order;
      }
    },
    // Socket-driven ("task:created"/"task:updated") — upserts so any project member
    // sees another member's change (status drag, field edit, subtask toggle) live,
    // without a manual refresh. Guards against clobbering an in-flight optimistic
    // drag with an older broadcast by comparing updatedAt.
    taskUpsertedFromSocket: (state, action) => {
      const task = action.payload;
      const index = state.items.findIndex((t) => t._id === task._id);
      if (index === -1) {
        state.items.push(task);
        return;
      }
      const existing = state.items[index];
      if (new Date(task.updatedAt) >= new Date(existing.updatedAt || 0)) {
        state.items[index] = task;
      }
    },
    // Socket-driven ("task:deleted").
    taskRemovedFromSocket: (state, action) => {
      state.items = state.items.filter((t) => t._id !== action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTasksThunk.pending, (state) => {
        state.status = "loading";
      })
      .addCase(fetchTasksThunk.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchTasksThunk.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      })
      .addCase(fetchTaskThunk.fulfilled, (state, action) => {
        const index = state.items.findIndex((t) => t._id === action.payload._id);
        if (index !== -1) state.items[index] = action.payload;
        else state.items.push(action.payload);
      })
      .addCase(createTaskThunk.fulfilled, (state, action) => {
        // Upsert, not a bare push: the server's "task:created" socket broadcast
        // (see Board.jsx) can reach this same client and be processed by
        // taskUpsertedFromSocket *before* this REST response's own .fulfilled
        // action is dispatched — a real race, not just a theoretical one. Without
        // this check, that race produced a visible duplicate card on the board.
        const index = state.items.findIndex((t) => t._id === action.payload._id);
        if (index !== -1) state.items[index] = action.payload;
        else state.items.push(action.payload);
      })
      .addCase(updateTaskThunk.fulfilled, (state, action) => {
        replaceTask(state, action.payload);
      })
      .addCase(uploadAttachmentThunk.fulfilled, (state, action) => {
        replaceTask(state, action.payload);
      })
      .addCase(deleteAttachmentThunk.fulfilled, (state, action) => {
        replaceTask(state, action.payload);
      })
      .addCase(updateTaskStatusThunk.fulfilled, (state, action) => {
        replaceTask(state, action.payload);
      })
      .addCase(deleteTaskThunk.fulfilled, (state, action) => {
        state.items = state.items.filter((t) => t._id !== action.payload);
      })
      .addCase(addSubtaskThunk.fulfilled, (state, action) => {
        replaceTask(state, action.payload);
      })
      .addCase(toggleSubtaskThunk.fulfilled, (state, action) => {
        replaceTask(state, action.payload);
      });
  },
});

export const { clearTasks, moveTaskOptimistic, taskUpsertedFromSocket, taskRemovedFromSocket } =
  tasksSlice.actions;
export default tasksSlice.reducer;
