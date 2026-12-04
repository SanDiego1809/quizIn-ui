const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const localesDir = path.join(__dirname, "..", "lib", "locales");

function flatten(obj, prefix = "") {
  const out = {};
  if (Array.isArray(obj)) {
    obj.forEach((value, index) => {
      Object.assign(out, flatten(value, `${prefix}[${index}]`));
    });
    return out;
  }
  if (obj && typeof obj === "object") {
    for (const key of Object.keys(obj)) {
      const next = prefix ? `${prefix}.${key}` : key;
      Object.assign(out, flatten(obj[key], next));
    }
    return out;
  }
  out[prefix] = obj;
  return out;
}

function loadLocale(lang) {
  return JSON.parse(
    fs.readFileSync(path.join(localesDir, `${lang}.json`), "utf8")
  );
}

describe("locale key sync", () => {
  const en = flatten(loadLocale("en"));
  const fr = flatten(loadLocale("fr"));
  const es = flatten(loadLocale("es"));
  const enKeys = Object.keys(en);

  it("FR has every EN key", () => {
    const missing = enKeys.filter((key) => !(key in fr));
    assert.deepEqual(missing, []);
  });

  it("ES has every EN key", () => {
    const missing = enKeys.filter((key) => !(key in es));
    assert.deepEqual(missing, []);
  });

  it("does not include Picture mode chrome keys", () => {
    assert.equal("modes.picture.name" in en, false);
    assert.equal("play.pictureLabel" in en, false);
  });
});
