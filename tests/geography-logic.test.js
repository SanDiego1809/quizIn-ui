const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const geography = require("../socket-server/modes/geography");
const geographyLogic = require("../socket-server/modes/geography/logic");

describe("geography mode logic", () => {
  it("sanitizes free settings without premium continent filters", () => {
    const settings = geography.sanitizeSettings(
      {
        variant: "flags",
        continents: ["europe", "asia"],
        harderPool: true,
        questionsPerGame: 3,
      },
      { premium: false }
    );
    assert.equal(settings.variant, "flags");
    assert.deepEqual(settings.continents, []);
    assert.equal(settings.harderPool, false);
    assert.ok(settings.questionsPerGame <= 10);
  });

  it("allows premium continent filters and streak variant", () => {
    const settings = geography.sanitizeSettings(
      {
        variant: "streak",
        continents: ["europe", "not-a-continent"],
        harderPool: true,
        questionsPerGame: 12,
      },
      { premium: true }
    );
    assert.equal(settings.variant, "streak");
    assert.deepEqual(settings.continents, ["europe"]);
    assert.equal(settings.harderPool, true);
  });

  it("finds countries by code", () => {
    const france = geographyLogic.findCountryByCode("fr");
    assert.ok(france);
    assert.equal(String(france.countryCode).toLowerCase(), "fr");
  });

  it("starts a short game and accepts a correct map answer", () => {
    const room = {
      code: "GEO001",
      mode: "geography",
      phase: "lobby",
      hostId: "p1",
      players: [{ id: "p1", name: "Host", isHost: true }],
      settings: geography.sanitizeSettings(
        {
          variant: "countries",
          questionsPerGame: 1,
          questionTimeSeconds: 0,
        },
        { premium: false }
      ),
      state: geography.createInitialState(),
      phaseTimeoutId: null,
      phaseDeadline: null,
    };
    const rooms = new Map([[room.code, room]]);
    const ctx = { rooms, emitRoom() {} };

    geography.start(room, ctx);
    assert.equal(room.phase, "playing");
    assert.ok(room.state.countries?.[0]?.countryCode);

    const code = room.state.countries[0].countryCode;
    const result = geography.handleAction(
      room,
      { type: "submit_country", playerId: "p1", countryCode: code },
      ctx
    );
    assert.equal(result.ok, true);
  });
});
