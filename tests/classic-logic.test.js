const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const classic = require("../socket-server/modes/classic");
const classicLogic = require("../socket-server/modes/classic/logic");
const {
  getClassicQuestionBank,
  normalizeQuestionLang,
} = require("../socket-server/lib/classicQuestionBank");
const { validateTeamsReady } = require("../socket-server/lib/teams");

const TINY_BANK = [
  {
    id: "t1",
    category: "general",
    text: "2+2?",
    options: ["3", "4", "5", "6"],
    correctIndex: 1,
  },
  {
    id: "t2",
    category: "general",
    text: "Capital of France?",
    options: ["Berlin", "Madrid", "Paris", "Rome"],
    correctIndex: 2,
  },
  {
    id: "t3",
    category: "animals",
    text: "How many legs does a spider have?",
    options: ["6", "8", "4", "10"],
    correctIndex: 1,
  },
];

describe("classic mode logic", () => {
  it("keeps a valid difficulty filter from the host", () => {
    const settings = classic.sanitizeSettings(
      { difficulty: "easy", questionsPerGame: 4 },
      { premium: true }
    );
    assert.equal(settings.difficulty, "easy");
  });

  it("stores questionLang from settings", () => {
    const settings = classic.sanitizeSettings(
      { questionLang: "fr" },
      { premium: false }
    );
    assert.equal(settings.questionLang, "fr");
    assert.equal(normalizeQuestionLang("ES"), "es");
    assert.equal(normalizeQuestionLang("de"), "en");
  });

  it("picks from an in-memory bank without loading the full EN file", () => {
    const picked = classicLogic.pickQuestions(2, [], "all", TINY_BANK);
    assert.equal(picked.length, 2);
    assert.ok(picked.every((q) => TINY_BANK.some((item) => item.id === q.id)));
  });

  it("uses locale-specific banks for FR/ES", () => {
    const fr = getClassicQuestionBank("fr");
    const es = getClassicQuestionBank("es");
    const en = getClassicQuestionBank("en");
    assert.ok(fr.length >= 1000);
    assert.ok(es.length >= 1000);
    assert.ok(Math.abs(en.length - fr.length) < 50);
    assert.ok(fr[0].text && !/^[A-Z][a-z]+ of these/.test(fr[0].text));
  });

  it("hides difficulty from lobby settings until questions are rated", () => {
    const keys = classic.settingsFields.map((field) => field.key);
    assert.equal(keys.includes("difficulty"), false);
  });

  it("validateStart requires both teams when variant is teams", () => {
    const room = {
      settings: { variant: "teams" },
      players: [
        { id: "a", teamKey: "blue" },
        { id: "b", teamKey: null },
      ],
    };
    const result = classic.validateStart(room);
    assert.equal(result.ok, false);

    room.players[1].teamKey = "red";
    assert.equal(validateTeamsReady(room.players).ok, true);
    assert.equal(classic.validateStart(room).ok, true);
  });

  it("starts a short game from a tiny bank and scores a correct answer", () => {
    const room = {
      code: "TEST01",
      mode: "classic",
      phase: "lobby",
      hostId: "p1",
      players: [
        { id: "p1", name: "Host", isHost: true },
        { id: "p2", name: "Guest", isHost: false },
      ],
      settings: classic.sanitizeSettings(
        {
          questionsPerGame: 1,
          questionTimeSeconds: 0,
          scoringMode: "flat",
          questionLang: "en",
        },
        { premium: true }
      ),
      state: classic.createInitialState(),
      phaseTimeoutId: null,
      phaseDeadline: null,
    };

    const rooms = new Map([[room.code, room]]);
    const ctx = {
      rooms,
      emitRoom() {},
    };

    classic.start(room, ctx, { questionBank: TINY_BANK });
    assert.equal(room.phase, "playing");
    assert.equal(room.state.questions.length, 1);

    const question = room.state.questions[0];
    const result = classic.handleAction(
      room,
      {
        type: "submit_answer",
        playerId: "p1",
        optionIndex: question.correctIndex,
      },
      ctx
    );
    assert.equal(result.ok, true);
  });
});
