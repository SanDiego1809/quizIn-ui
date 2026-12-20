const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const undercover = require("../socket-server/modes/undercover");
const undercoverLogic = require("../socket-server/modes/undercover/logic");
const { clearRoomTimer } = require("../socket-server/lib/timers");

describe("undercover mode logic", () => {
  it("sanitizes wordLang to en/fr/es", () => {
    assert.equal(
      undercover.sanitizeSettings({ wordLang: "fr" }, { premium: false })
        .wordLang,
      "fr"
    );
    assert.equal(
      undercover.sanitizeSettings({ wordLang: "pt" }, { premium: false })
        .wordLang,
      "en"
    );
  });

  it("word pairs include localized fr and es entries", () => {
    const pairs = undercoverLogic.WORD_BANK.pairs || [];
    assert.ok(pairs.length >= 50);
    const sample = undercoverLogic.pickWordPair({});
    assert.ok(sample?.common?.en);
    assert.ok(sample?.common?.fr);
    assert.ok(sample?.common?.es);
    assert.ok(sample?.undercover?.fr);
    assert.ok(sample?.undercover?.es);
  });

  it("validateStart needs enough players for role counts", () => {
    const room = {
      settings: undercover.sanitizeSettings(
        { undercoverCount: 1, mrWhiteCount: 0 },
        { premium: false }
      ),
      players: [{ id: "p1" }],
    };
    const tooFew = undercover.validateStart(room);
    assert.equal(tooFew.ok, false);

    room.players = [
      { id: "p1" },
      { id: "p2" },
      { id: "p3" },
    ];
    const ok = undercover.validateStart(room);
    assert.equal(ok.ok, true);
  });

  it("starts a round and assigns localized words", () => {
    const room = {
      code: "UC0001",
      mode: "undercover",
      phase: "lobby",
      hostId: "p1",
      players: [
        { id: "p1", name: "A", isHost: true },
        { id: "p2", name: "B", isHost: false },
        { id: "p3", name: "C", isHost: false },
      ],
      settings: undercover.sanitizeSettings(
        {
          undercoverCount: 1,
          mrWhiteCount: 0,
          totalRounds: 1,
          wordLang: "fr",
          clueTimeSeconds: 0,
          voteTimeSeconds: 0,
        },
        { premium: false }
      ),
      state: undercover.createInitialState(),
      phaseTimeoutId: null,
      phaseDeadline: null,
    };
    const rooms = new Map([[room.code, room]]);
    const ctx = { rooms, emitRoom() {} };

    undercover.start(room, ctx);
    assert.ok(["reveal", "clue"].includes(room.state.subPhase) || room.phase === "playing");
    assert.ok(room.state.commonWord);
    assert.ok(room.state.undercoverWord);
    assert.notEqual(room.state.commonWord, room.state.undercoverWord);
    clearRoomTimer(room);
  });
});
