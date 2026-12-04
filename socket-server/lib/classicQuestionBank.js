const QUESTION_BANK_EN = require("../data/questions.json");
const QUESTION_BANK_FR = require("../data/questions-fr.json");
const QUESTION_BANK_ES = require("../data/questions-es.json");

const BANKS = {
  en: QUESTION_BANK_EN,
  fr: QUESTION_BANK_FR,
  es: QUESTION_BANK_ES,
};

function normalizeQuestionLang(lang) {
  const value = String(lang || "en")
    .trim()
    .toLowerCase()
    .slice(0, 2);
  if (value === "fr" || value === "es") return value;
  return "en";
}

/**
 * Locale banks from socket-server/data/questions{,-fr,-es}.json
 * (built via npm run import:trivia from data/trivia/{en,fr,es}).
 */
function getClassicQuestionBank(lang = "en") {
  const key = normalizeQuestionLang(lang);
  const bank = BANKS[key];
  if (Array.isArray(bank) && bank.length > 0) return bank;
  return QUESTION_BANK_EN;
}

module.exports = {
  normalizeQuestionLang,
  getClassicQuestionBank,
};
