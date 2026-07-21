import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Toaster, toast } from "react-hot-toast";

import { fetchMeThunk } from "./store/slices/authSlice";
import {
  receiveMessage,
  setTyping,
  clearTyping,
  setUserOnline,
  setUserOffline,
  fetchConversationsThunk,
} from "./store/slices/chatSlice";
import { receiveNotification, fetchUnreadCountThunk } from "./store/slices/notificationsSlice";
import { connectSocket, disconnectSocket } from "./services/socket";
import useAuth from "./hooks/useAuth";

import AuthLayout from "./layouts/AuthLayout/AuthLayout";
import AppLayout from "./layouts/AppLayout/AppLayout";
import ProtectedRoute from "./routes/ProtectedRoute";

import Login from "./pages/Auth/Login/Login";
import SignUp from "./pages/Auth/SignUp/SignUp";
import AcceptInvite from "./pages/Invite/AcceptInvite";
import Dashboard from "./pages/Dashboard/Dashboard";
import ProjectLayout from "./pages/Project/ProjectLayout/ProjectLayout";
import Board from "./pages/Project/Board/Board";
import TaskDetails from "./pages/Project/TaskDetails/TaskDetails";
import Members from "./pages/Project/Members/Members";
import Files from "./pages/Project/Files/Files";
import ProjectSettings from "./pages/Project/Settings/Settings";
import Chat from "./pages/Chat/Chat";
import Profile from "./pages/Profile/Profile";
import AccountSettings from "./pages/Settings/AccountSettings";
import Priorities from "./pages/Priorities/Priorities";

const App = () => {
  const dispatch = useDispatch();
  const { isAuthenticated, initialized } = useAuth();

  useEffect(() => {
    dispatch(fetchMeThunk());
  }, [dispatch]);

  // One socket connection for the whole app, opened once the session is confirmed
  // and closed on logout — chat, task comment/activity live-updates, and
  // notifications all share it via room subscriptions rather than each feature
  // managing its own connection.
  useEffect(() => {
    if (!initialized) return;

    if (!isAuthenticated) {
      disconnectSocket();
      return;
    }

    dispatch(fetchConversationsThunk());
    dispatch(fetchUnreadCountThunk());

    const socket = connectSocket();

    socket.on("message:receive", (message) => dispatch(receiveMessage(message)));
    socket.on("typing:start", (payload) => dispatch(setTyping(payload)));
    socket.on("typing:stop", (payload) => dispatch(clearTyping(payload)));
    socket.on("user:online", ({ userId }) => dispatch(setUserOnline(userId)));
    socket.on("user:offline", ({ userId }) => dispatch(setUserOffline(userId)));
    socket.on("notification:new", (notification) => {
      dispatch(receiveNotification(notification));
      toast(notification.message, { icon: "🔔" });
    });

    return () => {
      socket.off("message:receive");
      socket.off("typing:start");
      socket.off("typing:stop");
      socket.off("user:online");
      socket.off("user:offline");
      socket.off("notification:new");
    };
  }, [isAuthenticated, initialized, dispatch]);

  return (
    <BrowserRouter>
      <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
      <Routes>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/invite/:token" element={<AcceptInvite />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />

            <Route path="/projects/:projectId" element={<ProjectLayout />}>
              <Route index element={<Navigate to="board" replace />} />
              <Route path="board" element={<Board />} />
              <Route path="tasks/:taskId" element={<TaskDetails />} />
              <Route path="files" element={<Files />} />
              <Route path="members" element={<Members />} />
              <Route path="chat" element={<Chat />} />
              <Route path="chat/:conversationId" element={<Chat />} />
              <Route path="settings" element={<ProjectSettings />} />
            </Route>

            <Route path="/priorities" element={<Priorities />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/settings" element={<AccountSettings />} />
          </Route>
        </Route>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
