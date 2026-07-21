import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import toast from "react-hot-toast";
import * as projectApi from "../../services/api/projectApi";
import { extractErrorMessage } from "../../utils/errorMessage";

export const fetchMyProjectsThunk = createAsyncThunk(
  "projects/fetchMine",
  async (_, { getState, rejectWithValue }) => {
    // Captured before the request goes out so the reducer can detect whether a
    // create/update/delete landed locally while this fetch was in flight — if so,
    // this response is stale and must not clobber the more recent local state
    // (see fetchMyProjectsThunk.fulfilled below).
    const versionAtStart = getState().projects.listVersion;
    try {
      const res = await projectApi.listMyProjectsRequest();
      return { projects: res.data.projects, versionAtStart };
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error));
    }
  }
);

export const createProjectThunk = createAsyncThunk(
  "projects/create",
  async (data, { rejectWithValue }) => {
    try {
      const res = await projectApi.createProjectRequest(data);
      return res.data.project;
    } catch (error) {
      const message = extractErrorMessage(error);
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const fetchProjectThunk = createAsyncThunk(
  "projects/fetchOne",
  async (projectId, { rejectWithValue }) => {
    try {
      const res = await projectApi.getProjectRequest(projectId);
      return res.data;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error));
    }
  }
);

export const updateProjectThunk = createAsyncThunk(
  "projects/update",
  async ({ projectId, data }, { rejectWithValue }) => {
    try {
      const res = await projectApi.updateProjectRequest(projectId, data);
      toast.success("Project updated");
      return res.data.project;
    } catch (error) {
      const message = extractErrorMessage(error);
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const deleteProjectThunk = createAsyncThunk(
  "projects/delete",
  async (projectId, { rejectWithValue }) => {
    try {
      await projectApi.deleteProjectRequest(projectId);
      return projectId;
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
  current: null, // { ...project, myRole }
  currentStatus: "idle",
  listVersion: 0, // bumped by any create/update/delete — guards against stale fetch overwrites
};

const projectsSlice = createSlice({
  name: "projects",
  initialState,
  reducers: {
    clearCurrentProject: (state) => {
      state.current = null;
      state.currentStatus = "idle";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyProjectsThunk.pending, (state) => {
        state.status = "loading";
      })
      .addCase(fetchMyProjectsThunk.fulfilled, (state, action) => {
        state.status = "succeeded";
        // Discard a stale response — a create/update/delete already changed the
        // list locally after this fetch was dispatched, so the local state is
        // more current than what this (slower) request returned.
        if (action.payload.versionAtStart === state.listVersion) {
          state.items = action.payload.projects;
        }
      })
      .addCase(fetchMyProjectsThunk.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      })
      .addCase(createProjectThunk.fulfilled, (state, action) => {
        state.listVersion += 1;
        state.items.unshift({ ...action.payload, myRole: "admin" });
      })
      .addCase(fetchProjectThunk.pending, (state) => {
        state.currentStatus = "loading";
      })
      .addCase(fetchProjectThunk.fulfilled, (state, action) => {
        state.currentStatus = "succeeded";
        state.current = { ...action.payload.project, myRole: action.payload.myRole };
      })
      .addCase(fetchProjectThunk.rejected, (state, action) => {
        state.currentStatus = "failed";
        state.error = action.payload;
      })
      .addCase(updateProjectThunk.fulfilled, (state, action) => {
        state.listVersion += 1;
        if (state.current) {
          state.current = { ...state.current, ...action.payload };
        }
        const index = state.items.findIndex((p) => p._id === action.payload._id);
        if (index !== -1) state.items[index] = { ...state.items[index], ...action.payload };
      })
      .addCase(deleteProjectThunk.fulfilled, (state, action) => {
        state.listVersion += 1;
        state.items = state.items.filter((p) => p._id !== action.payload);
        if (state.current?._id === action.payload) state.current = null;
      });
  },
});

export const { clearCurrentProject } = projectsSlice.actions;
export default projectsSlice.reducer;
