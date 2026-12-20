const { clearRoomTimer } = require("./timers");
const { buildRoomPayload, getMode } = require("../modes");

const RECONNECT_GRACE_MS = 45_000;

function createRoomEmitter(io, rooms) {
  function emitRoom(roomCode) {
    const room = rooms.get(roomCode);
    if (!room) return;
    for (const player of room.players) {
      if (!player.socketId) continue;
      io.to(player.socketId).emit(
        "quiz:room_state",
        buildRoomPayload(room, player.id)
      );
    }
  }
  return emitRoom;
}

function getPlayerIdForSocket(room, socket) {
  const code = String(room.code || "").toUpperCase();
  const dataRoom = String(socket.data?.quizRoomCode || "").toUpperCase();
  const dataPid = socket.data?.quizPlayerId;

  if (dataPid && dataRoom === code) {
    const byData = room.players.find(
      (x) => x.id === dataPid && x.socketId === socket.id
    );
    if (byData) return byData.id;
  }

  const player = room.players.find((x) => x.socketId === socket.id);
  return player ? player.id : null;
}

function isHostSocket(room, socket) {
  const host = room.players.find((p) => p.id === room.hostId);
  if (!host) return false;
  if (host.socketId === socket.id) return true;

  if (
    socket.data?.quizPlayerId === room.hostId &&
    String(socket.data?.quizRoomCode || "").toUpperCase() ===
      String(room.code || "").toUpperCase()
  ) {
    host.socketId = socket.id;
    return true;
  }
  return false;
}

function bindSocketToPlayer(socket, roomCode, playerId) {
  socket.data = socket.data || {};
  socket.data.quizPlayerId = playerId;
  socket.data.quizRoomCode = roomCode;
}

function cleanupRoom(rooms, roomCode) {
  const room = rooms.get(roomCode);
  if (!room) return;
  if (room.players.length === 0) {
    clearRoomTimer(room);
    rooms.delete(roomCode);
  }
}

function resetRoomToLobby(room) {
  getMode(room.mode).reset(room);
}

function transferHostIfNeeded(room) {
  if (room.players.some((player) => player.id === room.hostId && player.socketId)) {
    return;
  }
  const nextHost = room.players.find((player) => player.socketId) || room.players[0];
  if (!nextHost || nextHost.id === room.hostId) return;
  for (const player of room.players) player.isHost = player.id === nextHost.id;
  room.hostId = nextHost.id;
  if (room.phase === "lobby") {
    try {
      const { applyRoomConfig } = require("../modes");
      applyRoomConfig(room, { settings: room.settings });
    } catch (err) {
      console.error("[roomLifecycle] re-sanitize after host transfer", err);
    }
  }
}

function dropPlayer(room, playerIdx, rooms, roomCode, emitRoom) {
  const ctx = { rooms, emitRoom };
  const [removed] = room.players.splice(playerIdx, 1);
  if (removed?.disconnectTimer) clearTimeout(removed.disconnectTimer);
  if (removed?.id === room.hostId) transferHostIfNeeded(room);

  if (room.phase !== "lobby" && room.players.length === 0) {
    clearRoomTimer(room);
    rooms.delete(roomCode);
    return;
  }

  try {
    getMode(room.mode).onPlayerLeft?.(room, removed, ctx);
  } catch (err) {
    console.error("[roomLifecycle] onPlayerLeft", err);
  }

  emitRoom(roomCode);
  cleanupRoom(rooms, roomCode);
}

function removeSocketFromAllRooms(socket, { rooms, emitRoom, leaveSocketRooms = true }) {
  const socketId = socket.id;

  for (const [roomCode, room] of [...rooms.entries()]) {
    const playerIdx = room.players.findIndex((p) => p.socketId === socketId);
    if (playerIdx === -1) continue;

    if (leaveSocketRooms) {
      socket.leave(roomCode);
      dropPlayer(room, playerIdx, rooms, roomCode, emitRoom);
      continue;
    }

    const player = room.players[playerIdx];
    player.socketId = null;
    player.disconnectedAt = Date.now();
    if (player.disconnectTimer) clearTimeout(player.disconnectTimer);
    player.disconnectTimer = setTimeout(() => {
      const current = rooms.get(roomCode);
      if (!current) return;
      const idx = current.players.findIndex((entry) => entry.id === player.id);
      if (idx === -1 || current.players[idx].socketId) return;
      dropPlayer(current, idx, rooms, roomCode, emitRoom);
    }, RECONNECT_GRACE_MS);
    emitRoom(roomCode);
  }
}

function rejoinPlayer(socket, { rooms, roomCode, playerId, reconnectToken }) {
  const room = rooms.get(roomCode);
  if (!room) return { ok: false, code: "ROOM_NOT_FOUND" };
  const player = room.players.find((entry) => entry.id === playerId);
  if (!player || !player.reconnectToken || player.reconnectToken !== reconnectToken) {
    return { ok: false, code: "SESSION_NOT_IN_ROOM" };
  }
  if (player.disconnectTimer) {
    clearTimeout(player.disconnectTimer);
    player.disconnectTimer = null;
  }
  player.socketId = socket.id;
  player.disconnectedAt = null;
  socket.join(roomCode);
  bindSocketToPlayer(socket, roomCode, player.id);
  return { ok: true, room };
}

module.exports = {
  createRoomEmitter,
  getPlayerIdForSocket,
  isHostSocket,
  bindSocketToPlayer,
  cleanupRoom,
  removeSocketFromAllRooms,
  rejoinPlayer,
  resetRoomToLobby,
  RECONNECT_GRACE_MS,
};
