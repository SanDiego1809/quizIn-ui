import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { localizedPath, stripLocalePrefix } from "../lib/site/localePath.js";

describe("locale paths", () => {
  it("prefixes French and Spanish paths and keeps English bare", () => {
    assert.equal(localizedPath("/", "en"), "/");
    assert.equal(localizedPath("/play", "fr"), "/fr/play");
    assert.equal(localizedPath("/play?mode=undercover", "es"), "/es/play?mode=undercover");
    assert.equal(stripLocalePrefix("/fr/classic-quiz"), "/classic-quiz");
  });
});
