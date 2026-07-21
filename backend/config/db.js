const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {});
    console.log("mongo connected");
  } catch (err) {
    console.log("error connecting mongo", err);
    process.exit(1);
  }

  // The initial connect() above only guards the *first* connection attempt.
  // A transient network blip afterwards (Atlas recycling a connection, a dropped
  // TLS socket, etc.) fires an 'error' event on this connection — with no listener
  // for it, that becomes an uncaught exception that kills the entire Node process.
  // This happened during testing (a real ECONNRESET took the whole server down).
  mongoose.connection.on("error", (err) => {
    console.error("mongo connection error:", err.message);
  });
  mongoose.connection.on("disconnected", () => {
    console.warn("mongo disconnected — mongoose will attempt to reconnect automatically");
  });
};

module.exports = connectDB;
