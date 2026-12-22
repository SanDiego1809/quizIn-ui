const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  resolveQuestionFeedbackTarget,
} = require("../socket-server/lib/questionFeedbackTarget");

describe("question feedback target", () => {
  it("accepts the active classic question", () => {
    const result = resolveQuestionFeedbackTarget(
      {
        mode: "classic",
        settings: { questionLang: "fr" },
        state: {
          currentQuestionIndex: 0,
          questions: [
            {
              id: "q1",
              text: "Capital of France?",
              options: ["Paris", "Lyon"],
              correctIndex: 0,
            },
          ],
        },
      },
      "q1"
    );
    assert.equal(result.ok, true);
    assert.equal(result.questionId, "q1");
    assert.equal(result.questionLang, "fr");
    assert.equal(result.correctIndex, 0);
  });

  it("rejects a classic question that is not active", () => {
    const result = resolveQuestionFeedbackTarget(
      {
        mode: "classic",
        state: {
          currentQuestionIndex: 0,
          questions: [{ id: "q1", text: "One" }],
        },
      },
      "q2"
    );
    assert.equal(result.ok, false);
  });

  it("accepts the active undercover word pair", () => {
    const result = resolveQuestionFeedbackTarget(
      {
        mode: "undercover",
        settings: { wordLang: "es" },
        state: {
          wordPairId: "pair-9",
          commonWord: "playa",
          undercoverWord: "isla",
        },
      },
      "pair-9"
    );
    assert.equal(result.ok, true);
    assert.equal(result.questionId, "pair-9");
    assert.equal(result.questionText, "playa / isla");
    assert.equal(result.questionLang, "es");
  });

  it("accepts geography bank ids and client aliases", () => {
    const room = {
      mode: "geography",
      state: {
        currentQuestionIndex: 0,
        countries: [
          {
            id: "geo-af",
            countryCode: "af",
            countryName: "Afghanistan",
            capitalName: "Kabul",
          },
        ],
      },
    };
    const byAlias = resolveQuestionFeedbackTarget(room, "geo:af");
    const byBank = resolveQuestionFeedbackTarget(room, "geo-af");
    assert.equal(byAlias.ok, true);
    assert.equal(byAlias.questionId, "geo-af");
    assert.equal(byAlias.questionText, "Afghanistan — Kabul");
    assert.equal(byBank.ok, true);
    assert.equal(byBank.questionId, "geo-af");
  });

  it("rejects a geography country that is not active", () => {
    const result = resolveQuestionFeedbackTarget(
      {
        mode: "geography",
        state: {
          currentQuestionIndex: 0,
          countries: [{ id: "geo-af", countryCode: "af", countryName: "Afghanistan" }],
        },
      },
      "geo:al"
    );
    assert.equal(result.ok, false);
  });
});
