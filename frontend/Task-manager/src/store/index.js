import { configureStore } from "@reduxjs/toolkit";
import authReducer, { forceLogout } from "./slices/authSlice";
import projectsReducer from "./slices/projectsSlice";
import membersReducer from "./slices/membersSlice";
import tasksReducer from "./slices/tasksSlice";
import taskDetailReducer from "./slices/taskDetailSlice";
import filesReducer from "./slices/filesSlice";
import chatReducer from "./slices/chatSlice";
import notificationsReducer from "./slices/notificationsSlice";
import { attachUnauthorizedHandler } from "../services/api/axiosClient";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    projects: projectsReducer,
    members: membersReducer,
    tasks: tasksReducer,
    taskDetail: taskDetailReducer,
    files: filesReducer,
    chat: chatReducer,
    notifications: notificationsReducer,
  },
});

// A 401 from any API call (expired/missing cookie) means the session is gone —
// force the client-side auth state back to logged-out so ProtectedRoute redirects.
attachUnauthorizedHandler(() => {
  store.dispatch(forceLogout());
});
