const CODES = {
  ROOM_NOT_FOUND: "ROOM_NOT_FOUND",
  ROOM_NOT_FOUND_SERVER: "ROOM_NOT_FOUND_SERVER",
  SESSION_NOT_IN_ROOM: "SESSION_NOT_IN_ROOM",
  GAME_ALREADY_STARTED: "GAME_ALREADY_STARTED",
  ONLY_HOST_START: "ONLY_HOST_START",
  ONLY_HOST_RESET: "ONLY_HOST_RESET",
  ONLY_HOST_REMATCH: "ONLY_HOST_REMATCH",
  NEED_ONE_PLAYER: "NEED_ONE_PLAYER",
  ROOM_SEAT_LIMIT: "ROOM_SEAT_LIMIT",
  NAME_REQUIRED: "NAME_REQUIRED",
  UNKNOWN_MODE: "UNKNOWN_MODE",
  ALREADY_IN_ROOM: "ALREADY_IN_ROOM",
  PICK_TEAM: "PICK_TEAM",
  CANNOT_START: "CANNOT_START",
};

const EN_MESSAGES = {
  ROOM_NOT_FOUND: "Room not found.",
  ROOM_NOT_FOUND_SERVER:
    "Room not found on this server. Check that everyone uses the same socket URL.",
  SESSION_NOT_IN_ROOM:
    "Your session is not in this room. Rejoin with the room code.",
  GAME_ALREADY_STARTED: "The game has already started.",
  ONLY_HOST_START: "Only the host can start the game.",
  ONLY_HOST_RESET: "Only the host can reset the room.",
  ONLY_HOST_REMATCH: "Only the host can start a rematch.",
  NEED_ONE_PLAYER: "Need at least one player.",
  ROOM_SEAT_LIMIT:
    "Too many players for current Premium seats. Need another Premium player, or someone must leave.",
  NAME_REQUIRED: "Name is required.",
  UNKNOWN_MODE: "Unknown game mode.",
  ALREADY_IN_ROOM: "You are already in this room.",
  PICK_TEAM: "Pick Blue or Red.",
  CANNOT_START: "Cannot start this game yet.",
};

function quizError(code, message) {
  return {
    code,
    message: message || EN_MESSAGES[code] || "Something went wrong.",
  };
}

function emitQuizError(socket, code, message) {
  socket.emit("quiz:error", quizError(code, message));
}

module.exports = {
  CODES,
  EN_MESSAGES,
  quizError,
  emitQuizError,
};
