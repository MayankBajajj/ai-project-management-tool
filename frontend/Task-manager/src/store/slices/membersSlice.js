import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import toast from "react-hot-toast";
import * as memberApi from "../../services/api/memberApi";
import { extractErrorMessage } from "../../utils/errorMessage";

export const fetchMembersThunk = createAsyncThunk(
  "members/fetchAll",
  async (projectId, { rejectWithValue }) => {
    try {
      const res = await memberApi.listMembersRequest(projectId);
      return res.data.members;
    } catch (error) {
      return rejectWithValue(extractErrorMessage(error));
    }
  }
);

export const addMemberThunk = createAsyncThunk(
  "members/add",
  async ({ projectId, userId, role }, { rejectWithValue }) => {
    try {
      await memberApi.addMemberRequest(projectId, { userId, role });
      toast.success("Member added");
      // Re-fetch so the response is populated with user details for display.
      const res = await memberApi.listMembersRequest(projectId);
      return res.data.members;
    } catch (error) {
      const message = extractErrorMessage(error);
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const changeRoleThunk = createAsyncThunk(
  "members/changeRole",
  async ({ projectId, memberId, role }, { rejectWithValue }) => {
    try {
      await memberApi.changeRoleRequest(projectId, memberId, role);
      toast.success("Role updated");
      return { memberId, role };
    } catch (error) {
      const message = extractErrorMessage(error);
      toast.error(message);
      return rejectWithValue(message);
    }
  }
);

export const removeMemberThunk = createAsyncThunk(
  "members/remove",
  async ({ projectId, memberId }, { rejectWithValue }) => {
    try {
      await memberApi.removeMemberRequest(projectId, memberId);
      toast.success("Member removed");
      return memberId;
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

const membersSlice = createSlice({
  name: "members",
  initialState,
  reducers: {
    clearMembers: (state) => {
      state.items = [];
      state.status = "idle";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMembersThunk.pending, (state) => {
        state.status = "loading";
      })
      .addCase(fetchMembersThunk.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchMembersThunk.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload;
      })
      .addCase(addMemberThunk.fulfilled, (state, action) => {
        state.items = action.payload;
      })
      .addCase(changeRoleThunk.fulfilled, (state, action) => {
        const member = state.items.find((m) => m._id === action.payload.memberId);
        if (member) member.role = action.payload.role;
      })
      .addCase(removeMemberThunk.fulfilled, (state, action) => {
        state.items = state.items.filter((m) => m._id !== action.payload);
      });
  },
});

export const { clearMembers } = membersSlice.actions;
export default membersSlice.reducer;
