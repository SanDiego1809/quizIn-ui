const {
  uniqueRoomCode,
  randomPlayerId,
  randomReconnectToken,
  sanitizeName,
  normalizeRoomCode,
} = require("../lib/utils");
const { DEFAULT_MODE_ID, getMode, applyRoomConfig } = require("../modes");
const { createEmptyRoom, setRoom } = require("../lib/roomStore");
const { sanitizeTeamKey, isTeamsSettings } = require("../lib/teams");
const {
  bindSocketToPlayer,
  removeSocketFromAllRooms,
  rejoinPlayer,
  isHostSocket,
  getPlayerIdForSocket,
} = require("../lib/roomLifecycle");
const {
  sanitizeVictoryAnimationChoice,
  sanitizeSkinChoice,
  DEFAULT_SKIN,
} = require("../lib/cosmetics");
const { DEFAULT_ANIMATION } = require("../lib/animations");
const { canAcceptPlayer, buildSeatInfo } = require("../lib/premiumSeats");
const { hydrateSocketAccess, socketAccess } = require("../lib/playerAccess");
const { CODES, emitQuizError } = require("../lib/quizErrors");

async function ensureSocketAccess(socket) {
  if (socket.data?.accessHydrated) return socketAccess(socket);
  await hydrateSocketAccess(socket);
  socket.data.accessHydrated = true;
  return socketAccess(socket);
}

function cosmeticsFromAccess(access) {
  if (!access.signedIn) {
    return {
      animation: DEFAULT_ANIMATION,
      victoryAnimation: DEFAULT_ANIMATION,
      skinKey: DEFAULT_SKIN,
    };
  }
  return {
    animation: DEFAULT_ANIMATION,
    victoryAnimation: sanitizeVictoryAnimationChoice(
      access.victoryAnimation,
      access
    ),
    skinKey: sanitizeSkinChoice(access.skinKey, access),
  };
}

function registerRoomHandlers(socket, ctx) {
  const { rooms, emitRoom } = ctx;

  socket.on("quiz:room_create", async ({ name, mode = DEFAULT_MODE_ID }) => {
    const safeName = sanitizeName(name);
    if (!safeName) {
      emitQuizError(socket, CODES.NAME_REQUIRED);
      return;
    }

    removeSocketFromAllRooms(socket, ctx);

    try {
      getMode(mode);
    } catch {
      emitQuizError(socket, CODES.UNKNOWN_MODE);
      return;
    }

    const access = await ensureSocketAccess(socket);
    const cosmetics = cosmeticsFromAccess(access);
    const roomCode = uniqueRoomCode(rooms);
    const playerId = randomPlayerId();
    const room = createEmptyRoom({
      code: roomCode,
      hostId: playerId,
      hostName: safeName,
      hostSocketId: socket.id,
      hostAnimation: cosmetics.animation,
      mode,
    });
    room.players[0].userId = socket.data?.userId || null;
    room.players[0].plan = access.plan;
    room.players[0].unlockedCosmetics = access.unlockedCosmetics;
    room.players[0].skinKey = cosmetics.skinKey;
    room.players[0].victoryAnimation = cosmetics.victoryAnimation;
    room.players[0].teamKey = null;
    room.players[0].reconnectToken = randomReconnectToken();
    room.settings = getMode(mode).sanitizeSettings(room.settings, {
      premium: access.plan === "premium",
    });

    setRoom(roomCode, room);
    socket.join(roomCode);
    bindSocketToPlayer(socket, roomCode, playerId);
    emitRoom(roomCode);
  });

  socket.on("quiz:room_leave", () => {
    removeSocketFromAllRooms(socket, ctx);
  });

  socket.on("quiz:room_rejoin", ({ roomCode, playerId, reconnectToken }) => {
    const code = normalizeRoomCode(roomCode);
    const result = rejoinPlayer(socket, {
      rooms,
      roomCode: code,
      playerId,
      reconnectToken,
    });
    if (!result.ok) {
      emitQuizError(socket, result.code);
      return;
    }
    emitRoom(code);
  });

  socket.on("quiz:room_join", async ({ roomCode, name }) => {
    const code = normalizeRoomCode(roomCode);
    const safeName = sanitizeName(name);
    const room = rooms.get(code);

    if (!room) {
      emitQuizError(socket, CODES.ROOM_NOT_FOUND);
      return;
    }
    if (room.phase !== "lobby") {
      emitQuizError(socket, CODES.GAME_ALREADY_STARTED);
      return;
    }
    if (!safeName) {
      emitQuizError(socket, CODES.NAME_REQUIRED);
      return;
    }
    if (room.players.some((p) => p.socketId === socket.id)) {
      emitQuizError(socket, CODES.ALREADY_IN_ROOM);
      return;
    }

    const access = await ensureSocketAccess(socket);
    if (!canAcceptPlayer(room.players, access.plan)) {
      const seats = buildSeatInfo(room.players);
      emitQuizError(
        socket,
        CODES.ROOM_SEAT_LIMIT,
        seats.count >= seats.hardCap
          ? "This room is full (8 players max)."
          : "Need another Premium player for a larger room. Upgrade on your profile — each Premium unlocks +1 seat (free rooms hold 4)."
      );
      return;
    }

    removeSocketFromAllRooms(socket, ctx);

    const cosmetics = cosmeticsFromAccess(access);
    const playerId = randomPlayerId();
    room.players.push({
      id: playerId,
      name: safeName,
      animation: cosmetics.animation,
      victoryAnimation: cosmetics.victoryAnimation,
      skinKey: cosmetics.skinKey,
      socketId: socket.id,
      isHost: false,
      userId: socket.data?.userId || null,
      plan: access.plan,
      unlockedCosmetics: access.unlockedCosmetics,
      teamKey: null,
      reconnectToken: randomReconnectToken(),
    });

    socket.join(code);
    bindSocketToPlayer(socket, code, playerId);
    emitRoom(code);
  });

  socket.on("quiz:player_team", ({ roomCode, team }) => {
    const code = normalizeRoomCode(roomCode);
    const room = rooms.get(code);

    if (!room) {
      emitQuizError(socket, CODES.ROOM_NOT_FOUND);
      return;
    }
    if (room.phase !== "lobby") {
      socket.emit("quiz:error", {
        message: "Teams can only be chosen before the game starts.",
      });
      return;
    }
    if (!isTeamsSettings(room.settings)) {
      socket.emit("quiz:error", {
        message: "Team pick is only available in Teams mode.",
      });
      return;
    }

    const playerId = getPlayerIdForSocket(room, socket);
    if (!playerId) {
      emitQuizError(socket, CODES.SESSION_NOT_IN_ROOM);
      return;
    }

    const teamKey = sanitizeTeamKey(team);
    if (!teamKey) {
      emitQuizError(socket, CODES.PICK_TEAM);
      return;
    }

    const player = room.players.find((entry) => entry.id === playerId);
    if (!player) return;

    player.teamKey = teamKey;
    emitRoom(code);
  });

  socket.on("quiz:room_config", ({ roomCode, mode, settings }) => {
    const code = normalizeRoomCode(roomCode);
    const room = rooms.get(code);

    if (!room) {
      emitQuizError(socket, CODES.ROOM_NOT_FOUND);
      return;
    }
    if (room.phase !== "lobby") {
      socket.emit("quiz:error", {
        message: "Settings can only be changed before the game starts.",
      });
      return;
    }
    if (!isHostSocket(room, socket)) {
      socket.emit("quiz:error", {
        message: "Only the host can change room settings.",
      });
      return;
    }

    // Mode is chosen when the room is created (home → play?mode=…).
    // Lobby only adjusts settings for the locked mode.
    if (mode && mode !== room.mode) {
      socket.emit("quiz:error", {
        message: "Mode is fixed for this room. Create a new room to switch.",
      });
      return;
    }

    applyRoomConfig(room, { settings });
    emitRoom(code);
  });

  // Kept for compatibility; in-game animation picking is disabled (Idle only).
  socket.on("quiz:player_animation", async ({ roomCode }) => {
    const code = normalizeRoomCode(roomCode);
    const room = rooms.get(code);
    if (!room) return;

    const playerId = getPlayerIdForSocket(room, socket);
    if (!playerId) return;

    const player = room.players.find((entry) => entry.id === playerId);
    if (!player) return;

    player.animation = DEFAULT_ANIMATION;
    emitRoom(code);
  });
}

module.exports = { registerRoomHandlers };
