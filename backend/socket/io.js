// Tiny singleton so any service can emit a socket event without importing
// server.js directly (which would create a circular require). `init` is called
// once from server.js after the HTTP server is created; `getIO` is safe to call
// before that (returns undefined, callers no-op) so services don't need to care
// about boot order.
let io;

const init = (server) => {
  io = server;
  return io;
};

const getIO = () => io;

module.exports = { init, getIO };
