import { io } from "socket.io-client";

const SOCKET_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000/api").replace(/\/api\/?$/, "");

let socket = null;

// One socket for the whole app lifetime, created once the user is authenticated
// and torn down on logout — everything (chat, task comment live-updates,
// notifications) shares this single connection via room subscriptions rather than
// opening a socket per feature.
export const connectSocket = () => {
  // Reuse any existing instance, even mid-handshake — socket.io-client queues
  // emits until the connection is up. Checking `.connected` here (instead of just
  // existence) was the actual bug: React StrictMode's dev-only double-effect-invoke
  // runs before the first socket finishes connecting, so the old guard would create
  // a second, real, orphaned connection for the same tab — which is how a single
  // sent message could render twice (delivered once per live connection).
  if (socket) return socket;
  socket = io(SOCKET_URL, {
    withCredentials: true,
    transports: ["websocket", "polling"],
  });
  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  socket?.disconnect();
  socket = null;
};
