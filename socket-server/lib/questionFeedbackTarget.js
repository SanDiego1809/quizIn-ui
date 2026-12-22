/**
 * Resolve the active question/word-pair/country for in-game feedback.
 * Geography accepts the bank id (`geo-af`) and the client alias (`geo:af`).
 */
function resolveQuestionFeedbackTarget(room, questionId) {
  const requested = String(questionId || "").trim();
  const mode = room?.mode || "classic";

  if (mode === "undercover") {
    const pairId = room.state?.wordPairId;
    if (!pairId || pairId !== requested) {
      return { ok: false, message: "That word pair is not active." };
    }
    const common = room.state?.commonWord || "";
    const undercover = room.state?.undercoverWord || "";
    return {
      ok: true,
      questionId: pairId,
      questionText: `${common} / ${undercover}`.trim(),
      options: null,
      correctIndex: null,
      questionLang: room.settings?.wordLang || null,
    };
  }

  if (mode === "geography") {
    const country = room.state?.countries?.[room.state.currentQuestionIndex];
    if (!country) {
      return { ok: false, message: "That question is not active." };
    }
    const code = String(country.countryCode || "")
      .trim()
      .toLowerCase();
    const bankId = String(country.id || (code ? `geo-${code}` : "")).trim();
    const accepted = new Set(
      [bankId, code ? `geo:${code}` : "", code ? `geo-${code}` : ""].filter(
        Boolean
      )
    );
    if (!accepted.has(requested) && !accepted.has(requested.toLowerCase())) {
      return { ok: false, message: "That question is not active." };
    }
    const parts = [country.countryName, country.capitalName].filter(Boolean);
    return {
      ok: true,
      questionId: bankId,
      questionText: parts.join(" — ") || code.toUpperCase(),
      options: null,
      correctIndex: null,
      questionLang: room.settings?.questionLang || null,
    };
  }

  const current = room.state?.questions?.[room.state.currentQuestionIndex];
  if (!current || current.id !== requested) {
    return { ok: false, message: "That question is not active." };
  }
  return {
    ok: true,
    questionId: current.id,
    questionText: current.text ?? null,
    options: current.options ?? null,
    correctIndex: current.correctIndex ?? null,
    questionLang: room.settings?.questionLang || null,
  };
}

module.exports = { resolveQuestionFeedbackTarget };
