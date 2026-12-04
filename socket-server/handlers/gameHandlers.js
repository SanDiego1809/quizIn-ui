const { normalizeRoomCode } = require("../lib/utils");
const { getMode } = require("../modes");
const {
  getPlayerIdForSocket,
  isHostSocket,
  resetRoomToLobby,
} = require("../lib/roomLifecycle");
const { buildSeatInfo } = require("../lib/premiumSeats");
const { hostIsPremium } = require("../lib/hostLimits");
const { submitQuestionFeedback } = require("../lib/questionFeedback");
const { CODES, emitQuizError } = require("../lib/quizErrors");

function dispatchGameAction(socket, { roomCode, action }, ctx) {
  const code = normalizeRoomCode(roomCode);
  const room = ctx.rooms.get(code);

  if (!room) {
    emitQuizError(socket, CODES.ROOM_NOT_FOUND);
    return;
  }

  const playerId = getPlayerIdForSocket(room, socket);
  if (!playerId) {
    emitQuizError(socket, CODES.SESSION_NOT_IN_ROOM);
    return;
  }

  const result = getMode(room.mode).handleAction(
    room,
    { ...action, playerId },
    ctx
  );
  if (!result.ok) {
    socket.emit("quiz:error", { message: result.message });
    return;
  }

  ctx.emitRoom(code);
}

function registerGameHandlers(socket, ctx) {
  socket.on("quiz:game_start", ({ roomCode, settings }) => {
    const code = normalizeRoomCode(roomCode);
    const room = ctx.rooms.get(code);

    if (!room) {
      emitQuizError(socket, CODES.ROOM_NOT_FOUND_SERVER);
      return;
    }
    if (room.phase !== "lobby") {
      emitQuizError(socket, CODES.GAME_ALREADY_STARTED);
      return;
    }
    if (!isHostSocket(room, socket)) {
      emitQuizError(socket, CODES.ONLY_HOST_START);
      return;
    }
    if (room.players.length < 1) {
      emitQuizError(socket, CODES.NEED_ONE_PLAYER);
      return;
    }

    const seats = buildSeatInfo(room.players);
    if (seats.overCapacity) {
      emitQuizError(socket, CODES.ROOM_SEAT_LIMIT);
      return;
    }

    const mode = getMode(room.mode);
    room.settings = mode.sanitizeSettings(settings ?? room.settings, {
      premium: hostIsPremium(room),
    });

    if (typeof mode.validateStart === "function") {
      const check = mode.validateStart(room);
      if (!check?.ok) {
        emitQuizError(socket, CODES.CANNOT_START, check?.message);
        return;
      }
    }

    mode.start(room, ctx);
    ctx.emitRoom(code);
  });

  socket.on("quiz:game_action", (payload) => {
    dispatchGameAction(socket, payload, ctx);
  });

  socket.on("quiz:answer_submit", ({ roomCode, optionIndex }) => {
    dispatchGameAction(
      socket,
      { roomCode, action: { type: "submit_answer", optionIndex } },
      ctx
    );
  });

  socket.on("quiz:game_reset", ({ roomCode }) => {
    const code = normalizeRoomCode(roomCode);
    const room = ctx.rooms.get(code);
    if (!room) return;

    if (!isHostSocket(room, socket)) {
      emitQuizError(socket, CODES.ONLY_HOST_RESET);
      return;
    }

    resetRoomToLobby(room);
    ctx.emitRoom(code);
  });

  socket.on("quiz:question_feedback", async (payload = {}) => {
    const code = normalizeRoomCode(payload.roomCode);
    const room = ctx.rooms.get(code);
    if (!room) {
      socket.emit("quiz:question_feedback_result", {
        ok: false,
        message: "Room not found.",
      });
      return;
    }

    const playerId = getPlayerIdForSocket(room, socket);
    if (!playerId) {
      socket.emit("quiz:question_feedback_result", {
        ok: false,
        message: "Rejoin the room to rate questions.",
      });
      return;
    }

    if (room.phase !== "playing" && room.phase !== "reveal") {
      socket.emit("quiz:question_feedback_result", {
        ok: false,
        message: "You can only rate the active question.",
      });
      return;
    }

    const questionId = String(payload.questionId || "");
    const mode = room.mode || "classic";
    let questionText = null;
    let options = null;
    let correctIndex = null;
    let questionLang = null;

    if (mode === "undercover") {
      const pairId = room.state?.wordPairId;
      if (!pairId || pairId !== questionId) {
        socket.emit("quiz:question_feedback_result", {
          ok: false,
          message: "That word pair is not active.",
        });
        return;
      }
      const common = room.state?.commonWord || "";
      const undercover = room.state?.undercoverWord || "";
      questionText = `${common} / ${undercover}`.trim();
      questionLang = room.settings?.wordLang || null;
    } else {
      const current = room.state?.questions?.[room.state.currentQuestionIndex];
      if (!current || current.id !== questionId) {
        socket.emit("quiz:question_feedback_result", {
          ok: false,
          message: "That question is not active.",
        });
        return;
      }
      questionText = current.text;
      options = current.options;
      correctIndex = current.correctIndex;
      questionLang = room.settings?.questionLang || null;
    }

    try {
      const result = await submitQuestionFeedback({
        questionId,
        playerKey: playerId,
        kind: payload.kind,
        mode,
        questionLang,
        questionText,
        options,
        correctIndex,
        note: payload.note,
      });
      socket.emit("quiz:question_feedback_result", result);
    } catch (err) {
      console.error("[quiz:question_feedback]", err);
      socket.emit("quiz:question_feedback_result", {
        ok: false,
        message: "Could not save feedback.",
      });
    }
  });

  /** Restart immediately with current settings (final results → new match). */
  socket.on("quiz:game_rematch", ({ roomCode, settings }) => {
    const code = normalizeRoomCode(roomCode);
    const room = ctx.rooms.get(code);
    if (!room) return;

    if (!isHostSocket(room, socket)) {
      emitQuizError(socket, CODES.ONLY_HOST_REMATCH);
      return;
    }

    if (room.phase !== "final_results") {
      socket.emit("quiz:error", {
        message: "Rematch is only available after the match ends.",
      });
      return;
    }

    const seats = buildSeatInfo(room.players);
    if (seats.overCapacity) {
      emitQuizError(socket, CODES.ROOM_SEAT_LIMIT);
      return;
    }

    const mode = getMode(room.mode);
    room.settings = mode.sanitizeSettings(settings ?? room.settings, {
      premium: hostIsPremium(room),
    });

    if (typeof mode.validateStart === "function") {
      const check = mode.validateStart(room);
      if (!check?.ok) {
        emitQuizError(socket, CODES.CANNOT_START, check?.message);
        return;
      }
    }

    // Clear timers/state from the finished match, then start with same settings.
    resetRoomToLobby(room);
    mode.start(room, ctx);
    ctx.emitRoom(code);
  });
}

module.exports = { registerGameHandlers };
