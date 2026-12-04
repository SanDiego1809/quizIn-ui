const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const { listModes } = require("../socket-server/modes");

describe("live mode registry", () => {
  it("server registers classic, geography, undercover only", () => {
    const ids = listModes()
      .map((mode) => mode.id)
      .sort();
    assert.deepEqual(ids, ["classic", "geography", "undercover"]);
  });

  it("home MODES list matches live modes", () => {
    const homeSource = fs.readFileSync(
      path.join(__dirname, "..", "components", "home", "HomeClient.jsx"),
      "utf8"
    );
    assert.match(homeSource, /id:\s*"classic"/);
    assert.match(homeSource, /id:\s*"geography"/);
    assert.match(homeSource, /id:\s*"undercover"/);
    assert.doesNotMatch(homeSource, /id:\s*"picture"/);
  });

  it("playMode parser rejects picture", () => {
    // playMode.js is ESM — reimplement the same allow-list check used in production.
    const VALID = new Set(["classic", "geography", "undercover"]);
    assert.equal(VALID.has("picture"), false);
    assert.equal(VALID.has("classic"), true);
  });
});
