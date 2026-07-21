const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Cookie-parser doesn't run on the Socket.io handshake, so the raw "token=..."
// cookie is parsed by hand here — same httpOnly cookie the REST API uses, no
// separate socket auth token needed.
const parseCookie = (header, name) => {
  if (!header) return null;
  const match = header.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
};

// Socket.io middleware — runs once per connection attempt, before any event
// handlers are registered. Rejecting here (via next(error)) refuses the connection
// outright, so every handler downstream can assume socket.userId is valid.
const socketAuthenticate = async (socket, next) => {
  try {
    const token = parseCookie(socket.handshake.headers.cookie, "token");
    if (!token) return next(new Error("Not authorised"));

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");
    if (!user) return next(new Error("Not authorised"));

    socket.userId = String(user._id);
    socket.user = user;
    next();
  } catch (error) {
    next(new Error("Not authorised"));
  }
};

module.exports = socketAuthenticate;
