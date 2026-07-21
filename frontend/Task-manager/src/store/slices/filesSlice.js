import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import toast from "react-hot-toast";
import * as projectApi from "../../services/api/projectApi";
import { extractErrorMessage } from "../../utils/errorMessage";

export const fetchFilesThunk = createAsyncThunk(
  "files/fetchAll",
  async (projectId, { rejectWithValue }) => {
    try {
      const res = await projectApi.listProjectFilesRequest(projectId);
      return res.data.files;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error));
    }
  }
);

export const uploadFileThunk = createAsyncThunk(
  "files/upload",
  async ({ projectId, file }, { rejectWithValue }) => {
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await projectApi.uploadProjectFileRequest(projectId, formData);
      toast.success("File uploaded");
      return res.data.file;
    } catch (error) {
      const message = extractErrorMessage(error);
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const deleteFileThunk = createAsyncThunk(
  "files/delete",
  async ({ projectId, fileId }, { rejectWithValue }) => {
    try {
      await projectApi.deleteProjectFileRequest(projectId, fileId);
      return fileId;
    } catch (error) {
      const message = extractErrorMessage(error);
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

const initialState = {
  items: [],
  status: "idle",
  error: null,
};

const filesSlice = createSlice({
  name: "files",
  initialState,
  reducers: {
    clearFiles: (state) => {
      state.items = [];
      state.status = "idle";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFilesThunk.pending, (state) => {
        state.status = "loading";
      })
      .addCase(fetchFilesThunk.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchFilesThunk.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      })
      .addCase(uploadFileThunk.fulfilled, (state, action) => {
        state.items.unshift(action.payload);
      })
      .addCase(deleteFileThunk.fulfilled, (state, action) => {
        state.items = state.items.filter((f) => f._id !== action.payload);
      });
  },
});

export const { clearFiles } = filesSlice.actions;
export default filesSlice.reducer;
