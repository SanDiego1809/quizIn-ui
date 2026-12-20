const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { questionForClient } = require("../socket-server/modes/geography/payload");

const france = {
  id: "fr",
  countryCode: "fr",
  countryName: "France",
  capitalName: "Paris",
};

describe("geography payload", () => {
  it("hides the country code while a countries round is in play", () => {
    const question = questionForClient(france, { variant: "countries" });
    assert.equal(question.countryName, "France");
    assert.equal(question.countryCode, undefined);
    assert.equal(question.id, undefined);
  });

  it("reveals the country after the round", () => {
    const question = questionForClient(france, {
      variant: "countries",
      revealAnswer: true,
    });
    assert.equal(question.countryCode, "fr");
    assert.equal(question.countryName, "France");
  });
});
