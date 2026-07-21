import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import toast from "react-hot-toast";
import * as authApi from "../../services/api/authApi";
import * as userApi from "../../services/api/userApi";
import { extractErrorMessage } from "../../utils/errorMessage";

export const registerThunk = createAsyncThunk(
  "auth/register",
  async (data, { rejectWithValue }) => {
    try {
      const res = await authApi.registerRequest(data);
      return { user: res.data.user, joinedProjectIds: res.data.joinedProjectIds || [] };
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error));
    }
  }
);

export const loginThunk = createAsyncThunk(
  "auth/login",
  async (data, { rejectWithValue }) => {
    try {
      const res = await authApi.loginRequest(data);
      return { user: res.data.user, joinedProjectIds: res.data.joinedProjectIds || [] };
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error));
    }
  }
);

export const logoutThunk = createAsyncThunk("auth/logout", async () => {
  try {
    await authApi.logoutRequest();
  } catch {
    // Even if the network call fails, we still clear local session state below.
  }
});

// Called once on app load to hydrate the session from the httpOnly cookie, if any.
export const fetchMeThunk = createAsyncThunk("auth/fetchMe", async (_, { rejectWithValue }) => {
  try {
    const res = await authApi.getMeRequest();
    return res.data.user;
  } catch (error) {
    return rejectWithValue(extractErrorMessage(error));
  }
});

export const updateProfileThunk = createAsyncThunk(
  "auth/updateProfile",
  async (data, { rejectWithValue }) => {
    try {
      const res = await userApi.updateProfileRequest(data);
      toast.success("Profile updated");
      return res.data.user;
    } catch (error) {
      const message = extractErrorMessage(error);
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const uploadAvatarThunk = createAsyncThunk(
  "auth/uploadAvatar",
  async (file, { rejectWithValue }) => {
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await userApi.uploadAvatarRequest(formData);
      toast.success("Avatar updated");
      return res.data.user;
    } catch (error) {
      const message = extractErrorMessage(error);
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

const initialState = {
  user: null,
  status: "idle", // idle | loading | succeeded | failed
  initialized: false,
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    // Dispatched by the axios 401 interceptor (store/index.js) — session is gone,
    // so client state is reset without another round-trip to /auth/logout.
    forceLogout: (state) => {
      state.user = null;
      state.status = "idle";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(registerThunk.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(registerThunk.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.user = action.payload.user;
      })
      .addCase(registerThunk.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
        toast.error(action.payload);
      })
      .addCase(loginThunk.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(loginThunk.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.user = action.payload.user;
      })
      .addCase(loginThunk.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
        toast.error(action.payload);
      })
      .addCase(logoutThunk.fulfilled, (state) => {
        state.user = null;
        state.status = "idle";
      })
      .addCase(fetchMeThunk.pending, (state) => {
        state.status = "loading";
      })
      .addCase(fetchMeThunk.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.user = action.payload;
        state.initialized = true;
      })
      .addCase(fetchMeThunk.rejected, (state) => {
        state.status = "idle";
        state.user = null;
        state.initialized = true;
      })
      .addCase(updateProfileThunk.fulfilled, (state, action) => {
        state.user = action.payload;
      })
      .addCase(uploadAvatarThunk.fulfilled, (state, action) => {
        state.user = action.payload;
      });
  },
});

export const { forceLogout } = authSlice.actions;
export default authSlice.reducer;
