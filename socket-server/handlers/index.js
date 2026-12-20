const { touchSocketActivity } = require("../lib/utils");
const { removeSocketFromAllRooms } = require("../lib/roomLifecycle");
const { allowSocketEvent } = require("../lib/rateLimit");
const { registerRoomHandlers } = require("./roomHandlers");
const { registerGameHandlers } = require("./gameHandlers");

function registerSocketHandlers(io, ctx) {
  io.on("connection", (socket) => {
    socket.data = socket.data || {};
    touchSocketActivity(socket);
    socket.onAny(() => touchSocketActivity(socket));
    socket.use((_event, next) => {
      if (!allowSocketEvent(socket)) {
        socket.emit("quiz:error", { message: "Too many actions. Wait a moment and try again." });
        next(new Error("rate_limited"));
        return;
      }
      next();
    });

    registerRoomHandlers(socket, ctx);
    registerGameHandlers(socket, ctx);

    socket.on("disconnect", () => {
      removeSocketFromAllRooms(socket, { ...ctx, leaveSocketRooms: false });
    });
  });
}

module.exports = { registerSocketHandlers };
